import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (!auth.authorized && process.env.NODE_ENV === "production") {
      const { getServerSession } = await import("next-auth");
      const { authOptions } = await import("@/lib/auth");
      const session = await getServerSession(authOptions);
      if (!session?.user) {
        return auth.response;
      }
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "ALL";
    const type = searchParams.get("type") || "ALL";

    // Auto-mark overdue invoices before returning list
    await prisma.invoice.updateMany({
      where: {
        status: { notIn: ["ODENDI", "IPTAL", "VADESI_GECTI"] },
        dueDate: { lt: new Date() },
      },
      data: { status: "VADESI_GECTI" },
    }).catch(() => null);

    const invoices = await prisma.invoice.findMany({
      where: {
        AND: [
          status !== "ALL" ? { status } : {},
          type !== "ALL" ? { type } : {},
        ]
      },
      include: {
        currentAccount: true,
        invoiceItems: true,
      },
      orderBy: { date: "desc" }
    }).catch(() => []);

    return NextResponse.json(invoices);
  } catch (error) {
    console.error("Invoices GET error:", error);
    return NextResponse.json([]);
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const data = await request.json();
    
    // Create Invoice and InvoiceItems inside a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Safe mapping for incoming item fields to prevent Prisma crashes
      const rawItems = Array.isArray(data.items) ? data.items : (data.items?.lines ?? []);
      const itemsPayload = rawItems.map((item: any) => {
        const name = item.name || item.description || "Ürün/Hizmet";
        const quantity = Number(item.quantity ?? 1);
        const unitPrice = Number(item.unitPrice ?? item.unitPriceNet ?? 0);
        const defaultRate = /kargo|sevkiyat|teslimat/i.test(name) ? 20 : 1;
        const vatRate = Number(item.taxRate ?? item.vatRate ?? defaultRate);
        const totalAmount = Number(item.totalAmount ?? (quantity * unitPrice));
        return {
          productId: item.productId || undefined,
          tip: item.tip || "S",
          sku: item.sku || "",
          barcode: item.barcode || "",
          unit: item.unit || "Adet",
          discountRate: Number(item.discountRate ?? 0),
          name,
          quantity,
          unitPrice,
          vatRate,
          totalAmount,
        };
      });

      const inv = await tx.invoice.create({
        data: {
          currentAccount: { connect: { id: data.currentAccountId } },
          date: new Date(data.date),
          dueDate: new Date(data.dueDate || data.date),
          totalAmount: data.totalAmount,
          taxAmount: data.taxAmount ?? 0,
          status: data.status || "TASLAK",
          type: data.type || "SATIS",
          externalLink: data.externalLink || data.belgeNo || undefined,
          notes: data.notes || "",
          stockMovement: Boolean(data.updateStock),
          items: data.documentMeta ? { lines: itemsPayload, meta: data.documentMeta } : itemsPayload,
          invoiceItems: {
            create: itemsPayload.map((item: any) => ({
              name: item.name,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              vatRate: item.vatRate,
              totalAmount: item.totalAmount,
            }))
          }
        }
      });

      // Update CurrentAccount balance if approved/sent/paid & affectBalance !== false
      const invStatusUp = String(inv.status || "").toUpperCase();
      const invTypeUp = String(inv.type || "").toUpperCase();
      const isDraftOrCancelled = ["TASLAK", "DRAFT", "IPTAL", "İPTAL", "VOID", "IZIBIZ_TASLAK"].includes(invStatusUp);
      const isWaybill = invTypeUp.includes("IRSALIYE") || invTypeUp.includes("İRSALİYE");
      const isApproved = !isDraftOrCancelled && !isWaybill && data.affectBalance !== false;
      if (isApproved) {
        const isCreditInv = invTypeUp.includes("ALIS") || invTypeUp.includes("ALIŞ") || invTypeUp.includes("IADE") || invTypeUp.includes("İADE");
        const balanceChange = isCreditInv ? -Number(inv.totalAmount) : Number(inv.totalAmount);
        await tx.currentAccount.update({
          where: { id: data.currentAccountId },
          data: {
            balance: {
              increment: balanceChange,
            }
          }
        });
      }

      if (data.updateStock) {
        const mult = inv.type === "ALIS" ? 1 : -1;
        for (const it of itemsPayload) {
          if (it.productId && it.tip === "S" && it.quantity > 0) {
            await tx.product
              .update({
                where: { id: it.productId },
                data: { stock: { increment: it.quantity * mult } },
              })
              .catch(() => null);
          }
        }
      }

      return inv;
    }, { maxWait: 15000, timeout: 45000 });
    
    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to create invoice:", error);
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
  }
}
