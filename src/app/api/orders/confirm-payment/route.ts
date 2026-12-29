import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma, withTimeout } from "@/lib/prisma";
import { readLocalOrders, updateLocalOrderStatus } from "@/lib/jsonOrderDb";
import { emailNotificationService } from "@/lib/email-notification-service";
import { recordOrderAuditLog } from "@/modules/orders/server/orderAudit";
import { isAnyEfaturaAutoIssueEnabled, issueActiveLegalInvoiceForOrder } from "@/lib/efatura/efaturaDispatcher";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if (!auth.authorized) {
      return auth.response;
    }
    const session = auth.session;

    const body = await request.json();
    const {
      orderId,
      nextStatus = "Ödeme Onaylandı",
      bankId = "",
      note = "",
    } = body || {};

    if (!orderId) {
      return NextResponse.json({ success: false, error: "Sipariş ID zorunludur." }, { status: 400 });
    }

    const rawId = String(orderId);
    const dashless = rawId.replace(/[^a-zA-Z0-9]/g, "");
    const operatorName = session?.user?.name || session?.user?.email || "Yönetici";

    let updatedOrder: any = null;
    let collectionRecorded = false;

    try {
      let existingOrder = await withTimeout(
        prisma.order.findUnique({
          where: { id: rawId },
          include: { currentAccount: true },
        }),
        2000,
        null
      );

      if (!existingOrder && dashless && dashless !== rawId) {
        existingOrder = await withTimeout(
          prisma.order.findUnique({
            where: { id: dashless },
            include: { currentAccount: true },
          }),
          2000,
          null
        );
      }

      if (existingOrder) {
        if (/iptal|iade/i.test(String(existingOrder.status || ""))) {
          return NextResponse.json(
            {
              success: false,
              error: `Sipariş (${existingOrder.id}) "${existingOrder.status}" durumunda olduğu için tahsilat onaylanamaz.`,
            },
            { status: 400 }
          );
        }

        const dbId = existingOrder.id;
        const orderTotal = Number(existingOrder.total || 0);

        updatedOrder = await withTimeout(
          prisma.$transaction(async (tx) => {
            const order = await tx.order.update({
              where: { id: dbId },
              data: { status: nextStatus },
              include: { currentAccount: true },
            });

            // Prevent duplicate TAHSILAT transaction for the same order
            const existingTx = await tx.transaction.findFirst({
              where: {
                type: "TAHSILAT",
                OR: [
                  { description: { contains: dbId } },
                  ...(rawId !== dbId ? [{ description: { contains: rawId } }] : []),
                ],
              },
            });

            if (!existingTx && orderTotal > 0 && existingOrder!.currentAccountId) {
              await tx.transaction.create({
                data: {
                  currentAccountId: existingOrder!.currentAccountId,
                  type: "TAHSILAT",
                  amount: orderTotal,
                  description: `Banka Havalesi Tahsilatı (#${dbId})${note ? ` - ${note}` : ""} [Onay: ${operatorName}]`,
                  paymentMethod: "Banka Havalesi / EFT",
                  date: new Date(),
                },
              });

              await tx.currentAccount.update({
                where: { id: existingOrder!.currentAccountId },
                data: { balance: { decrement: orderTotal } },
              });

              collectionRecorded = true;
            }

            if (bankId && !existingTx && orderTotal > 0) {
              await tx.bank
                .update({
                  where: { id: bankId },
                  data: { balance: { increment: orderTotal } },
                })
                .catch(() => null);
            }

            await tx.invoice
              .updateMany({
                where: { orderId: dbId, isDeleted: false },
                data: { status: "ODENDI" },
              })
              .catch(() => null);

            return order;
          }),
          4000,
          null
        );

        if (!updatedOrder) {
          updatedOrder = await withTimeout(
            prisma.order.update({
              where: { id: dbId },
              data: { status: nextStatus },
              include: { currentAccount: true },
            }),
            2000,
            null
          );
        }
      }
    } catch (dbErr) {
      console.warn("[API CONFIRM PAYMENT DB WARN]:", dbErr);
    }

    // Update local JSON order store
    const localOrders = readLocalOrders();
    const normTarget = dashless.toUpperCase();
    const matchedLocal = localOrders.find(
      (o) =>
        o.id === rawId ||
        o.orderNumber === rawId ||
        String(o.id || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === normTarget
    );

    const localUpdated = updateLocalOrderStatus(rawId, {
      status: nextStatus,
      method: matchedLocal?.method?.includes("Onaylandı")
        ? matchedLocal.method
        : `${matchedLocal?.method || "Banka Havalesi"} (Ödeme Onaylandı)`,
    });

    const customerEmail = updatedOrder?.currentAccount?.email || localUpdated?.email;
    if (customerEmail && customerEmail !== "guest@nexab2b.com") {
      const siteUrl = emailNotificationService.getSiteUrl();
      emailNotificationService
        .queueEmail(customerEmail, "payment_received", {
          kullanici_adi: updatedOrder?.currentAccount?.name || localUpdated?.client || "Değerli Müşterimiz",
          siparis_no: rawId,
          siparis_durumu: nextStatus,
          siparis_tutari: Number(updatedOrder?.total || localUpdated?.amount || 0).toLocaleString("tr-TR", {
            minimumFractionDigits: 2,
          }),
          odeme_yontemi: matchedLocal?.method || updatedOrder?.method || "Banka Havalesi / EFT",
          tarih: new Date().toLocaleDateString("tr-TR"),
          detay_linki: `${siteUrl}/hesap`,
        })
        .catch(() => {});
    }

    await recordOrderAuditLog({
      orderId: updatedOrder?.id || rawId,
      action: "PAYMENT_CONFIRMED",
      newData: {
        status: nextStatus,
        bankId: bankId || null,
        collectionRecorded,
      },
      userId: session?.user?.id || null,
      actorName: operatorName,
      actorEmail: session?.user?.email || null,
      note: note || `Havale / ödeme tahsilatı onaylandı (${nextStatus}).`,
    });

    // Yasal Otomatik Fatura: Aktif e-Belge entegratörü (İzibiz veya NES) otomatik kesim açıksa düzenle
    let autoInvoice: any = null;
    if (isAnyEfaturaAutoIssueEnabled()) {
      autoInvoice = await issueActiveLegalInvoiceForOrder({
        orderId: updatedOrder?.id || rawId,
        source: "HAVALE_PAYMENT_CONFIRMED",
      }).catch((e) => ({ success: false, error: e?.message }));
    }

    return NextResponse.json({
      success: true,
      status: nextStatus,
      collectionRecorded,
      order: updatedOrder || localUpdated,
      autoInvoice,
    });
  } catch (error: any) {
    console.error("[API CONFIRM PAYMENT ERROR]:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Ödeme onayı ve tahsilat işlenemedi." },
      { status: 500 }
    );
  }
}
