"use server";

import { prisma, withTimeout } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { isAdminRole } from "@/lib/auth-helpers";
import { emailNotificationService } from "@/lib/email-notification-service";
import { buildCarrierTrackingUrl } from "@/lib/cargo-tracking-url";
import { readLocalOrders, updateLocalOrderStatus } from "@/lib/jsonOrderDb";
import { cancelOrderWithSideEffects } from "@/lib/orderCancellation";
import { recordOrderAuditLog } from "./orderAudit";
import { calculateMixedTaxBreakdown } from "../utils/orderHelpers";
import {
  isAnyEfaturaAutoIssueEnabled,
  issueActiveLegalInvoiceForOrder,
  resolveActiveEfaturaProvider,
} from "@/lib/efatura/efaturaDispatcher";

async function assertAdminAuth() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    throw new Error("Oturum açılmamış. Lütfen giriş yapınız.");
  }

  const role = String((session.user as any).role || "USER");
  if (!isAdminRole(role)) {
    throw new Error("Yetkisiz işlem. Bu alan sadece yönetici (ADMIN) kullanıcılarına açıktır.");
  }

  return session;
}

function getActorMeta(session: any) {
  return {
    userId: (session?.user as any)?.id || null,
    actorName: session?.user?.name || session?.user?.email || "Yönetici",
    actorEmail: session?.user?.email || null,
  };
}

function stripVariantBracket(name: string): string {
  return String(name || "").replace(/\s*\[[^\]]+\]\s*$/, "").trim();
}

function normalizeProductNameKey(name: string): string {
  return stripVariantBracket(name)
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, " ")
    .trim();
}

function isProductNameMatch(a?: string | null, b?: string | null): boolean {
  const na = normalizeProductNameKey(String(a || ""));
  const nb = normalizeProductNameKey(String(b || ""));
  if (!na || !nb) return false;
  if (na === nb) return true;
  // Kısa ortak alt-dize çakışmalarını önlemek için kelime bazlı tam kapsama veya sku/parantezli ad eşleşmesi
  const ta = new Set(na.split(/[\s\-(),/]+/).filter((w) => w.length >= 2));
  const tb = new Set(nb.split(/[\s\-(),/]+/).filter((w) => w.length >= 2));
  if (ta.size === 0 || tb.size === 0) return false;
  const shorter = ta.size <= tb.size ? ta : tb;
  const longer = ta.size <= tb.size ? tb : ta;
  let hits = 0;
  shorter.forEach((w) => {
    if (longer.has(w)) hits++;
  });
  return hits === shorter.size && shorter.size >= Math.max(2, Math.ceil(longer.size * 0.75));
}

/**
 * Updates a single order's status securely on the database.
 */
export async function updateOrderStatusAction(orderId: string, status: string, note?: string) {
  try {
    const session = await assertAdminAuth();
    const actor = getActorMeta(session);

    if (/^(iptal|iade)/i.test(String(status || "").trim()) && !/kısmi\s*iade/i.test(String(status || ""))) {
      return cancelOrderAction(orderId, note || `Durum değişikliği: ${status}`);
    }

    let previousStatus = "";
    let updated: any = null;

    try {
      const prev = await withTimeout(
        prisma.order.findUnique({ where: { id: orderId }, select: { status: true } }),
        2000,
        null
      );
      previousStatus = prev?.status || "";

      updated = await prisma.order.update({
        where: { id: orderId },
        data: { status },
        include: { currentAccount: true }
      });

      // Durum menüsünden "Ödeme Onaylandı" seçilirse de mükerrer korumasız kalmadan TAHSILAT işle
      const orderTotalAmt = Number(updated?.total || 0);
      if (
        /ödeme\s*onayland/i.test(String(status || "")) &&
        updated?.currentAccountId &&
        orderTotalAmt > 0
      ) {
        const existingCollection = await prisma.transaction.findFirst({
          where: {
            currentAccountId: updated.currentAccountId,
            type: "TAHSILAT",
            description: { contains: updated.id },
          },
        });
        if (!existingCollection) {
          const operatorLabel = actor.actorName || actor.actorEmail || "Yönetici";
          await prisma.$transaction([
            prisma.transaction.create({
              data: {
                currentAccountId: updated.currentAccountId,
                type: "TAHSILAT",
                amount: orderTotalAmt,
                description: `Sipariş Ödeme Tahsilatı (#${updated.id}) [Onay: ${operatorLabel}]`,
                paymentMethod: updated.method || "Banka Havalesi / EFT",
                date: new Date(),
              },
            }),
            prisma.currentAccount.update({
              where: { id: updated.currentAccountId },
              data: { balance: { decrement: orderTotalAmt } },
            }),
            prisma.invoice.updateMany({
              where: { orderId: updated.id, isDeleted: false },
              data: { status: "ODENDI" },
            }),
          ]);
        }
      }
    } catch (dbErr) {
      console.warn("Prisma order update fallback to local disk DB:", dbErr);
    }

    const localBefore = readLocalOrders().find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!previousStatus && localBefore?.status) previousStatus = localBefore.status;

    // Also update local JSON DB
    const localUpdated = updateLocalOrderStatus(orderId, { status });
    if (!updated && localUpdated) {
      updated = {
        ...localUpdated,
        total: localUpdated.amount,
        currentAccount: {
          name: localUpdated.client,
          email: localUpdated.email,
          phone: localUpdated.phone,
          address: localUpdated.address
        }
      };
    }

    await recordOrderAuditLog({
      orderId,
      action: "STATUS_CHANGED",
      oldData: { status: previousStatus || "Bilinmiyor" },
      newData: { status },
      ...actor,
      note: note || `Durum "${previousStatus || "-"}" → "${status}" olarak güncellendi.`,
    });

    // Send Status Update Email to Customer
    const recipientEmail = updated?.currentAccount?.email || localUpdated?.email;
    if (recipientEmail && recipientEmail !== "guest@nexab2b.com") {
      try {
        let cargoCompany = localUpdated?.cargoCompany || "Belirtilmedi";
        let trackingNo = String(localUpdated?.trackingNo || "").trim();
        const combinedSummary = String(updated?.summary || localUpdated?.summary || "");
        if (combinedSummary.startsWith("[")) {
          const carrierMatch = combinedSummary.match(/^\[([^\]|]+)(?:\s*\|\s*([^\]]+))?\]/);
          if (carrierMatch) {
            if (carrierMatch[1]?.trim()) cargoCompany = carrierMatch[1].trim();
            if (carrierMatch[2]?.trim()) trackingNo = carrierMatch[2].trim();
          }
        }

        const isShippedStatus = /kargoland|kargoya/i.test(String(status || ""));
        const isDeliveredStatus = /teslim\s*edildi|tamamland/i.test(String(status || ""));
        const hasRealTracking = Boolean(trackingNo && trackingNo !== "—" && trackingNo !== "-");
        const hostUrl = emailNotificationService.getSiteUrl();
        const orderDateStr = updated?.date
          ? new Date(updated.date).toLocaleDateString("tr-TR")
          : new Date().toLocaleDateString("tr-TR");
        const trackingLink = hasRealTracking
          ? buildCarrierTrackingUrl(cargoCompany, trackingNo) || `${hostUrl}/hesap`
          : `${hostUrl}/hesap`;

        const targetTemplate = isDeliveredStatus
          ? "order_delivered"
          : isShippedStatus && hasRealTracking
          ? "cargo_shipped"
          : "order_status_updated";

        await emailNotificationService.queueEmail(
          recipientEmail,
          targetTemplate,
          {
            kullanici_adi: updated?.currentAccount?.name || localUpdated?.client || "Değerli Müşterimiz",
            siparis_no: orderId,
            siparis_durumu: status,
            siparis_tutari: Number(updated?.total || localUpdated?.amount || 0).toLocaleString("tr-TR", {
              minimumFractionDigits: 2,
            }),
            kargo_sirketi: cargoCompany,
            takip_no: hasRealTracking
              ? trackingNo
              : isShippedStatus
              ? "Takip kodu kargo şubesinden tanımlandığında ayrıca iletilecektir"
              : "Henüz atanmadı",
            tarih: isDeliveredStatus ? new Date().toLocaleDateString("tr-TR") : orderDateStr,
            deliveredAt: new Date().toLocaleDateString("tr-TR"),
            detay_linki: trackingLink,
          }
        );
      } catch (mailErr) {
        console.error("Order status notification email failed:", mailErr);
      }
    }

    // Sipariş "Ödeme Onaylandı" / "Faturalandı" durumuna geçtiyse ve aktif entegratör otomatik kesim açıksa yasal belge düzenle
    if (
      /ödeme\s*onayland|faturaland/i.test(String(status || "")) &&
      isAnyEfaturaAutoIssueEnabled()
    ) {
      void issueActiveLegalInvoiceForOrder({
        orderId,
        source: "STATUS_UPDATED_AUTO",
      }).catch((e) => console.warn("[AUTO EFATURA ON STATUS WARN]:", e?.message || e));
    }

    return { success: true as const, order: updated, error: undefined };
  } catch (error: any) {
    console.error("Error in updateOrderStatusAction:", error);
    return { success: false as const, error: error.message || "Sipariş durumu güncellenemedi." };
  }
}

/**
 * Cancels a single order via unified side-effects engine (Stock + Ledger + Loyalty + Invoices + Audit + Notifications).
 */
export async function cancelOrderAction(orderId: string, reason?: string) {
  try {
    const session = await assertAdminAuth();
    const actor = getActorMeta(session);

    const cancelRes = await cancelOrderWithSideEffects({
      rawId: orderId,
      targetStatus: "İptal Edildi",
      reason: reason || "",
      userId: actor.userId,
      userEmail: actor.actorEmail,
    });

    await recordOrderAuditLog({
      orderId: cancelRes.dbId || orderId,
      action: "ORDER_CANCELLED",
      newData: {
        status: "İptal Edildi",
        stockRestoredCount: cancelRes.stockRestoredCount,
        ledgerReversed: cancelRes.ledgerReversed,
        invoicesCancelled: cancelRes.invoicesCancelled,
      },
      ...actor,
      note: reason || "Sipariş yönetici tarafından iptal edildi.",
    });

    return {
      success: cancelRes.success,
      cancellation: cancelRes,
      error: cancelRes.error,
    };
  } catch (error: any) {
    console.error("Error in cancelOrderAction:", error);
    return { success: false, error: error.message || "Sipariş iptal edilirken bir hata oluştu." };
  }
}

/**
 * Bulk updates the status of multiple orders.
 */
export async function bulkUpdateOrderStatusAction(orderIds: string[], status: string) {
  try {
    const session = await assertAdminAuth();
    const actor = getActorMeta(session);

    if (/^(iptal|iade)/i.test(String(status || "").trim()) && !/kısmi\s*iade/i.test(String(status || ""))) {
      return bulkCancelOrdersAction(orderIds, `Toplu işlem: ${status}`);
    }

    try {
      await prisma.order.updateMany({
        where: {
          id: { in: orderIds }
        },
        data: { status }
      });
    } catch (dbErr) {
      console.warn("Prisma bulk update fallback to local disk DB:", dbErr);
    }

    for (const id of orderIds) {
      updateLocalOrderStatus(id, { status });
      await recordOrderAuditLog({
        orderId: id,
        action: "BULK_STATUS_CHANGED",
        newData: { status },
        ...actor,
        note: `Toplu güncelleme ile durum "${status}" yapıldı.`,
      });
    }

    return { success: true };
  } catch (error: any) {
    console.error("Error in bulkUpdateOrderStatusAction:", error);
    return { success: false, error: error.message || "Toplu sipariş durumu güncellenemedi." };
  }
}

/**
 * Bulk cancels multiple orders.
 */
export async function bulkCancelOrdersAction(orderIds: string[], reason?: string) {
  try {
    await assertAdminAuth();
    for (const id of orderIds) {
      await cancelOrderAction(id, reason);
    }
    return { success: true };
  } catch (error: any) {
    console.error("Error in bulkCancelOrdersAction:", error);
    return { success: false, error: error.message || "Toplu sipariş iptal edilemedi." };
  }
}

/**
 * Bulk generates e-Invoices / e-Archive documents for selected orders.
 * B2B orders generate e-Fatura, while B2C orders generate e-Arşiv.
 */
export async function bulkGenerateInvoicesAction(orderIds: string[]) {
  try {
    const session = await assertAdminAuth();
    const actor = getActorMeta(session);
    
    let orders: any[] = [];
    try {
      orders = await withTimeout(
        prisma.order.findMany({
          where: { id: { in: orderIds } },
          include: { currentAccount: true }
        }),
        2500,
        []
      );
    } catch (dbErr) {
      console.warn("[BULK INVOICE WARNING] DB unreachable, fallback to local disk DB:", dbErr);
    }

    if (!orders || orders.length === 0) {
      const localOrders = readLocalOrders();
      orders = localOrders
        .filter(lo => orderIds.includes(lo.id) || (lo.orderNumber && orderIds.includes(lo.orderNumber)))
        .map(lo => ({
          id: lo.id,
          orderNumber: lo.orderNumber || lo.id,
          type: lo.type || "B2C",
          total: { toNumber: () => Number(lo.amount || lo.total || 0) },
          summary: lo.summary || "",
          currentAccountId: null,
          currentAccount: {
            name: lo.client || "Müşteri",
            taxNo: lo.taxId || "",
            taxOffice: lo.taxOffice || "",
            address: lo.address || "",
            email: lo.email || "",
            phone: lo.phone || ""
          }
        }));
    }
    
    let successCount = 0;
    let existingCount = 0;
    const errors: string[] = [];
    
    for (const order of orders) {
      try {
        const docType = order.type === "B2B" ? "e-Fatura" : "e-Arşiv";
        
        // Ensure there is no existing invoice to avoid double billing (safe check)
        let existing = null;
        try {
          existing = await withTimeout(
            prisma.invoice.findFirst({
              where: { orderId: order.id }
            }),
            1500,
            null
          );
        } catch (_) {}
        
        if (existing) {
          existingCount++;
          continue;
        }
        
        // Calculate items subtotal and tax amounts (Temel gıda KDV %1 · Kargo > 0 ise ayrı %20 satırı)
        let totalAmount = typeof order.total?.toNumber === "function" ? order.total.toNumber() : Number(order.total || order.amount || 0);
        const orderShippingFee = Math.max(0, typeof order.shippingFee?.toNumber === "function" ? order.shippingFee.toNumber() : Number(order.shippingFee || 0));
        const parsed = await parseOrderSummaryBackend(order.summary || "", totalAmount, (order as any).items, orderShippingFee);
        let taxAmount = parsed.reduce((sum, item) => sum + (item.price * item.quantity * ((item.taxRate ?? 1) / 100)), 0);
        if (taxAmount <= 0 && totalAmount > 0) {
          taxAmount = Math.round((totalAmount - (totalAmount / 1.01)) * 100) / 100;
        }
        const invItemsData = parsed.map(item => ({
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.price,
          totalAmount: Math.round(item.price * item.quantity * 100) / 100,
          vatRate: item.taxRate ?? 1
        }));

        // Try creating in DB if available
        let createdInvoiceId: string | undefined;
        try {
          const createdInv = await prisma.invoice.create({
            data: {
              orderId: order.id,
              currentAccountId: order.currentAccountId,
              totalAmount: totalAmount,
              taxAmount: taxAmount,
              status: "ODENDI",
              type: docType,
              dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Due in 7 days
              items: order.summary || "Sipariş Detayı",
              notes: "Sipariş üzerinden otomatik fatura oluşturuldu.",
              invoiceItems: {
                create: invItemsData
              }
            }
          });
          createdInvoiceId = createdInv.id;
          
          await prisma.order.update({
            where: { id: order.id },
            data: { status: "Faturalandı" }
          });
        } catch (dbCreateErr) {
          console.warn("[BULK INVOICE] DB invoice create skipped (offline/unreachable):", dbCreateErr);
        }

        if (resolveActiveEfaturaProvider() !== "local") {
          void issueActiveLegalInvoiceForOrder({
            orderId: order.id,
            invoiceId: createdInvoiceId,
            source: "BULK_GENERATE_INVOICES",
          }).catch((e) => console.warn("[BULK EFATURA WARN]:", e?.message || e));
        }

        // Always update local disk DB
        updateLocalOrderStatus(order.id, { status: "Faturalandı" });
        await recordOrderAuditLog({
          orderId: order.id,
          action: "INVOICE_GENERATED",
          newData: { docType, totalAmount, taxAmount },
          ...actor,
          note: `Toplu faturalandırma ile ${docType} kesildi (KDV: ₺${taxAmount.toFixed(2)}).`,
        });
        
        successCount++;
      } catch (err: any) {
        errors.push(`${order.id}: ${err.message}`);
      }
    }
    
    return { success: true, count: successCount, existingCount, errors };
  } catch (error: any) {
    console.error("Error in bulkGenerateInvoicesAction:", error);
    return { success: false, error: error.message || "Toplu faturalandırma sırasında hata." };
  }
}

/**
 * Backend Helper: Parses Order summary into individual item lists
 */
export async function parseOrderSummaryBackend(summaryText: string, orderTotal?: number, rawItems?: any[], shippingFee?: number) {
  const safeShipping = Math.max(0, Number(shippingFee || 0));
  const withShipping = (list: Array<{ name: string; quantity: number; price: number; taxRate: number }>) => {
    if (safeShipping > 0 && !list.some((x) => /kargo|sevkiyat/i.test(x.name))) {
      list.push({
        name: "Kargo / Sevkiyat Bedeli",
        quantity: 1,
        price: Math.round((safeShipping / 1.20) * 100) / 100,
        taxRate: 20,
      });
    }
    return list;
  };

  // Öncelik 1: Gerçek sipariş kalemleri (gerçek birim fiyat, ölçü/varyant ve %1 gıda KDV; kargo ayrı satır)
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    const mapped = rawItems
      .filter((it) => it && (it.name || it.productName))
      .map((it) => {
        const quantity = Math.max(1, Number(it.quantity || 1));
        const baseName = String(it.name || it.productName || "PEKEFE Ürün").trim();
        const vLabel = String(it.variantLabel || it.weight || it.unit || "").trim();
        const hasLabel = vLabel && baseName.toLowerCase().includes(vLabel.toLowerCase());
        const fullName = vLabel && !hasLabel ? `${baseName} [${vLabel}]` : baseName;
        const isCargo = /kargo|sevkiyat|hizmet/i.test(fullName);
        const taxRate = Number(it.vatRate ?? it.taxRate ?? (isCargo ? 20 : 1));
        const grossUnit = Number(it.price ?? it.unitPrice ?? 0);
        const netUnit = grossUnit > 0 ? Math.round((grossUnit / (1 + taxRate / 100)) * 100) / 100 : 0;
        return { name: fullName, quantity, price: netUnit, taxRate };
      });
    if (mapped.length > 0 && mapped.some((m) => m.price > 0)) {
      return withShipping(mapped);
    }
  }

  if (!summaryText) return withShipping([]);

  const cleanSummary = summaryText.replace(/^\[[^\]]+\]\s*/, "");
  let processedSummary = cleanSummary;
  const platformMatch = cleanSummary.match(/^(?:\d+\s*-\s*)(.*)/);
  if (platformMatch) {
    processedSummary = platformMatch[1];
  }

  const parts = processedSummary.split(/,\s*/);
  const items: Array<{ name: string; quantity: number; price: number; taxRate: number }> = [];

  for (const part of parts) {
    const trimmedPart = part.trim();
    if (!trimmedPart) continue;

    let name = trimmedPart;
    let quantity = 1;

    const parentheseMatch = trimmedPart.match(/(.+)\s*\((\d+)\)$/);
    const prefixMatch = trimmedPart.match(/^(\d+)\s*[xX*]\s*(.+)/);
    const suffixMatch = trimmedPart.match(/(.+?)\s*[xX*]\s*(\d+)$/);

    if (parentheseMatch) {
      name = parentheseMatch[1].trim();
      quantity = parseInt(parentheseMatch[2], 10);
    } else if (prefixMatch) {
      quantity = parseInt(prefixMatch[1], 10);
      name = prefixMatch[2].trim();
    } else if (suffixMatch) {
      name = suffixMatch[1].trim();
      quantity = parseInt(suffixMatch[2], 10);
    }

    const isCargo = /kargo|sevkiyat|hizmet/i.test(name);
    items.push({
      name,
      quantity,
      price: 100,
      taxRate: isCargo ? 20 : 1
    });
  }

  const productGrossTotal = Math.max(0, Number(orderTotal || 0) - safeShipping);
  if (productGrossTotal > 0 && items.length > 0) {
    const avgTaxRate = items[0]?.taxRate ?? 1;
    const targetSubtotal = Math.round((productGrossTotal / (1 + avgTaxRate / 100)) * 100) / 100;
    const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

    if (totalQty > 0) {
      let calculatedSubtotal = 0;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (i === items.length - 1) {
          const remainingSubtotal = Math.max(0, targetSubtotal - calculatedSubtotal);
          item.price = Math.round((remainingSubtotal / item.quantity) * 100) / 100;
        } else {
          item.price = Math.round((targetSubtotal / totalQty) * 100) / 100;
          calculatedSubtotal += item.price * item.quantity;
        }
      }
    }
  }

  return withShipping(items);
}

/**
 * Server Action: Fetches all order items and their current waybill/invoice quantities
 */
export async function getFulfillmentDetailsAction(orderId: string) {
  try {
    await assertAdminAuth();

    let order: any = null;
    try {
      order = await withTimeout(
        prisma.order.findUnique({
          where: { id: orderId },
          include: {
            despatchAdvices: {
              include: { lines: { include: { product: true } } }
            },
            invoices: {
              where: { isDeleted: false },
              include: { invoiceItems: true }
            }
          }
        }),
        2500,
        null
      );
    } catch (e) {
      console.warn("[FULFILLMENT WARNING] Prisma query timed out or failed:", e);
    }

    const localOrders = readLocalOrders();
    const localMatch = localOrders.find((o: any) => o.id === orderId || o.orderNumber === orderId);

    if (!order && localMatch) {
      order = {
        id: localMatch.id,
        status: localMatch.status || "Yeni",
        date: new Date(localMatch.date || Date.now()),
        total: { toNumber: () => Number(localMatch.amount || localMatch.total || 0) },
        shippingFee: { toNumber: () => Number(localMatch.shippingFee || 0) },
        items: localMatch.items || [],
        summary: localMatch.summary || "",
        type: localMatch.type || "B2C",
        despatchAdvices: [],
        invoices: []
      };
    }

    if (!order) {
      return { success: false, error: "Sipariş bulunamadı." };
    }

    const totalNum = typeof order.total?.toNumber === "function" ? order.total.toNumber() : Number(order.total || 0);
    const shippingNum = Math.max(
      0,
      typeof order.shippingFee?.toNumber === "function"
        ? order.shippingFee.toNumber()
        : Number(order.shippingFee ?? localMatch?.shippingFee ?? 0)
    );
    const rawItems = (Array.isArray((order as any).items) && (order as any).items.length > 0)
      ? (order as any).items
      : (localMatch?.items || []);

    const parsed = await parseOrderSummaryBackend(order.summary || localMatch?.summary || "", totalNum, rawItems, shippingNum);

    const items = parsed.map((item, idx) => {
      let shippedQty = 0;
      (order.despatchAdvices || []).forEach((da: any) => {
        if (da.status !== "Cancelled") {
          (da.lines || []).forEach((l: any) => {
            if (isProductNameMatch(l.product?.name, item.name)) {
              shippedQty += l.quantity;
            }
          });
        }
      });

      let invoicedQty = 0;
      (order.invoices || []).forEach((inv: any) => {
        if (inv.status !== "Cancelled" && inv.type !== "IADE") {
          (inv.invoiceItems || []).forEach((ii: any) => {
            if (isProductNameMatch(ii.name, item.name)) {
              invoicedQty += ii.quantity;
            }
          });
        }
      });

      const lineKey = `${item.name}::${idx}`;
      return {
        lineKey,
        productName: item.name,
        price: item.price,
        vatRate: item.taxRate ?? 1,
        orderedQty: item.quantity,
        shippedQty: Math.min(item.quantity, shippedQty),
        invoicedQty: Math.min(item.quantity, invoicedQty)
      };
    });

    const orderDate = order.date instanceof Date ? order.date.toISOString() : new Date(order.date || Date.now()).toISOString();

    return { 
      success: true, 
      order: {
        id: order.id,
        status: order.status,
        date: orderDate,
        total: totalNum,
        summary: order.summary,
        type: order.type
      }, 
      items,
      waybills: (order.despatchAdvices || []).map((da: any) => ({ id: da.id, despatchNo: da.despatchNo, status: da.status, date: da.createdAt?.toISOString?.() || new Date().toISOString() })),
      invoices: (order.invoices || []).map((inv: any) => ({ id: inv.id, totalAmount: typeof inv.totalAmount?.toNumber === 'function' ? inv.totalAmount.toNumber() : Number(inv.totalAmount || 0), status: inv.status, type: inv.type, date: inv.date?.toISOString?.() || new Date().toISOString() }))
    };
  } catch (error: any) {
    console.error("Error in getFulfillmentDetailsAction:", error);
    return { success: false, error: error.message || "Sevkiyat detayları alınamadı." };
  }
}

/**
 * Server Action: Creates invoices and/or waybills for selected quantities
 * with accurate %1 food / %20 cargo VAT and Lot/SKT food traceability.
 */
export async function createInvoiceAndWaybillAction(
  orderId: string,
  together: boolean,
  items: Array<{
    productName: string;
    price: number;
    vatRate?: number;
    orderedQty: number;
    shipQty: number;
    invoiceQty: number;
    lotCode?: string;
    expiryDate?: string;
  }>
) {
  try {
    const session = await assertAdminAuth();
    const actor = getActorMeta(session);

    let order: any = null;
    try {
      order = await withTimeout(
        prisma.order.findUnique({
          where: { id: orderId }
        }),
        2500,
        null
      );
    } catch (e) {
      console.warn("[INVOICE/WAYBILL WARNING] Prisma error:", e);
    }

    const localOrders = readLocalOrders();
    const localMatch = localOrders.find((o: any) => o.id === orderId || o.orderNumber === orderId);
    if (!order && localMatch) {
      order = localMatch;
    }

    if (!order) {
      return { success: false, error: "Sipariş bulunamadı." };
    }

    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const randStr = Math.floor(1000 + Math.random() * 9000);
    const despatchNo = `IRS-${dateStr}-${randStr}`;

    // Tüm ürünleri önceden yükle (güvenli ad eşleştirmesi, asla rastgele ilk ürün seçilmez)
    const allProducts = await withTimeout(
      prisma.product.findMany({
        where: { isDeleted: false },
        select: { id: true, name: true, sku: true },
      }),
      2500,
      [] as Array<{ id: string; name: string; sku: string }>
    );

    const matchDbProduct = (prodName: string) => {
      const cleanKey = normalizeProductNameKey(prodName);
      return (
        allProducts.find((p) => normalizeProductNameKey(p.name) === cleanKey) ||
        allProducts.find((p) => isProductNameMatch(p.name, prodName)) ||
        null
      );
    };

    const result = await prisma.$transaction(async (tx) => {
      let createWaybill = false;
      let createInvoice = false;

      const daLinesData: Array<{ productId: string; quantity: number }> = [];
      const lotRecords: Array<{ productId?: string; productName: string; quantity: number; lotCode?: string; expiryDate?: string }> = [];
      const invItemsData: Array<{ name: string; quantity: number; unitPrice: number; vatRate: number; totalAmount: number }> = [];
      const vatCalcInputs: Array<{ unitPrice: number; quantity: number; vatRate: number; isShipping?: boolean; name?: string }> = [];
      let totalInvoiceGross = 0;

      const existingDespatches = together
        ? await tx.despatchAdvice.findMany({
            where: { orderId: order.id, status: { not: "Cancelled" } },
            include: { lines: { include: { product: true } } }
          })
        : [];
      const existingInvoices = together
        ? await tx.invoice.findMany({
            where: { orderId: order.id, isDeleted: false, status: { not: "Cancelled" }, type: { not: "IADE" } },
            include: { invoiceItems: true }
          })
        : [];

      for (const item of items) {
        let shipQty = 0;
        let invoiceQty = 0;

        if (together) {
          let shippedQtySoFar = 0;
          existingDespatches.forEach((da: any) => {
            da.lines.forEach((l: any) => {
              if (isProductNameMatch(l.product?.name, item.productName)) {
                shippedQtySoFar += l.quantity;
              }
            });
          });

          let invoicedQtySoFar = 0;
          existingInvoices.forEach((inv: any) => {
            inv.invoiceItems.forEach((ii: any) => {
              if (isProductNameMatch(ii.name, item.productName)) {
                invoicedQtySoFar += ii.quantity;
              }
            });
          });

          shipQty = Math.max(0, item.orderedQty - shippedQtySoFar);
          invoiceQty = Math.max(0, item.orderedQty - invoicedQtySoFar);
        } else {
          shipQty = Math.max(0, Number(item.shipQty || 0));
          invoiceQty = Math.max(0, Number(item.invoiceQty || 0));
        }

        const isShippingLine = /kargo|sevkiyat|hizmet/i.test(item.productName);
        const itemVatRate = typeof item.vatRate === "number" ? item.vatRate : (isShippingLine ? 20 : 1);

        if (shipQty > 0 && !isShippingLine) {
          createWaybill = true;
          const dbProduct = matchDbProduct(item.productName);
          if (dbProduct) {
            daLinesData.push({
              productId: dbProduct.id,
              quantity: shipQty
            });
          }
          if (item.lotCode || item.expiryDate) {
            lotRecords.push({
              productId: dbProduct?.id,
              productName: item.productName,
              quantity: shipQty,
              lotCode: item.lotCode,
              expiryDate: item.expiryDate,
            });
          }
        }

        if (invoiceQty > 0) {
          createInvoice = true;
          const netUnit = Number(item.price || 0);
          const grossLine = Math.round(netUnit * (1 + itemVatRate / 100) * invoiceQty * 100) / 100;
          invItemsData.push({
            name: item.productName,
            quantity: invoiceQty,
            unitPrice: netUnit,
            vatRate: itemVatRate,
            totalAmount: grossLine
          });
          vatCalcInputs.push({
            unitPrice: netUnit * (1 + itemVatRate / 100),
            quantity: invoiceQty,
            vatRate: itemVatRate,
            isShipping: isShippingLine,
            name: item.productName,
          });
          totalInvoiceGross += grossLine;
        }
      }

      let newDaId: string | null = null;
      let newInvId: string | null = null;

      if (createWaybill && daLinesData.length > 0 && order.currentAccountId) {
        const da = await tx.despatchAdvice.create({
          data: {
            despatchNo,
            customerAccountId: order.currentAccountId,
            orderId: order.id,
            issueDate: new Date(),
            actualDespatchDate: new Date(),
            status: "SEVK_EDILDI",
            lines: {
              create: daLinesData
            }
          }
        });
        newDaId = da.id;
      }

      // Parti/Lot & SKT izlenebilirliğini StockTransaction loguna kaydet
      for (const lr of lotRecords) {
        if (lr.productId) {
          await tx.stockTransaction.create({
            data: {
              productId: lr.productId,
              type: "OUT",
              quantity: lr.quantity,
              description: `Sevkiyat Lot/SKT Çıkışı (${despatchNo} / #${order.id})${lr.lotCode ? ` Lot:${lr.lotCode}` : ""}${lr.expiryDate ? ` SKT:${lr.expiryDate}` : ""}`,
              userId: actor.userId,
              userEmail: actor.actorEmail,
              moduleSource: "FULFILLMENT",
              referenceId: newDaId || order.id,
              metadata: {
                orderId: order.id,
                despatchNo,
                lotCode: lr.lotCode || null,
                expiryDate: lr.expiryDate || null,
              },
            },
          });
        }
      }

      if (createInvoice && invItemsData.length > 0 && order.currentAccountId) {
        const vatBreakdown = calculateMixedTaxBreakdown(vatCalcInputs, totalInvoiceGross);
        const docType = order.type === "B2B" ? "e-Fatura" : "e-Arşiv";
        const lotSummaryNote = lotRecords.length > 0
          ? ` | Lotlar: ${lotRecords.map((l) => `${stripVariantBracket(l.productName)}(${l.lotCode || "-"}${l.expiryDate ? `, SKT:${l.expiryDate}` : ""})`).join("; ")}`
          : "";

        const inv = await tx.invoice.create({
          data: {
            orderId: order.id,
            currentAccountId: order.currentAccountId,
            totalAmount: vatBreakdown.gross,
            taxAmount: vatBreakdown.taxAmount,
            status: "BEKLEMEDE",
            type: docType,
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            items: order.summary || "Sipariş Detayı",
            notes: `Sipariş #${order.id} üzerinden akıllı fatura oluşturuldu.${lotSummaryNote}`,
            invoiceItems: {
              create: invItemsData
            }
          }
        });
        newInvId = inv.id;

        if (newDaId) {
          await tx.despatchAdvice.update({
            where: { id: newDaId },
            data: { invoiceId: inv.id }
          });
        }
      }

      // İrsaliye & Fatura kesilince kargo öncesi doğru statüye çek (erken "Teslim Edildi" işaretleme!)
      const currentStatus = String(order.status || "");
      const alreadyShippedOrDone = /kargoland|kargoya|teslim\s*edildi|tamamland/i.test(currentStatus);
      const nextStatus = alreadyShippedOrDone
        ? currentStatus
        : together
          ? "Faturalandı"
          : "Paketlendi";

      await tx.order.update({
        where: { id: order.id },
        data: { status: nextStatus }
      }).catch(() => {});

      updateLocalOrderStatus(order.id, { status: nextStatus });

      return { success: true as const, waybillId: newDaId, invoiceId: newInvId, nextStatus, lotCount: lotRecords.length, error: undefined };
    });

    await recordOrderAuditLog({
      orderId: order.id,
      action: "FULFILLMENT_DOCS_CREATED",
      newData: {
        waybillId: result.waybillId,
        invoiceId: result.invoiceId,
        together,
        nextStatus: result.nextStatus,
        lotCount: result.lotCount,
      },
      ...actor,
      note: `Sevkiyat belgesi kesildi (${together ? "Fatura + İrsaliye Birlikte" : "Parçalı"}) → Durum: ${result.nextStatus}`,
    });

    return result;
  } catch (error: any) {
    console.error("Error in createInvoiceAndWaybillAction:", error);
    return { success: false, error: error.message || "Belgeler oluşturulurken hata." };
  }
}
