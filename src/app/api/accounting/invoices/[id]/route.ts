import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const resolvedParams = await params;
    const invoice = await prisma.invoice.findUnique({
      where: { id: resolvedParams.id },
      include: {
        invoiceItems: true,
        currentAccount: true
      }
    });
    return NextResponse.json(invoice);
  } catch (error) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const resolvedParams = await params;
    const data = await request.json();
    
    const invoice = await prisma.invoice.findUnique({ where: { id: resolvedParams.id }});
    if (!invoice) {
      return NextResponse.json({ error: "Fatura bulunamadı" }, { status: 404 });
    }
    if (invoice.status === "ONAYLANDI" && data.status !== "ODENDI" && data.status !== "IPTAL") {
      return NextResponse.json({ error: "Onaylı fatura düzenlenemez" }, { status: 400 });
    }

    // Calculate balance change based on status transitions
    const isInvActive = (st?: string | null) => {
      const u = String(st || "").toUpperCase();
      return !["TASLAK", "DRAFT", "IPTAL", "İPTAL", "VOID", "IZIBIZ_TASLAK"].includes(u);
    };
    const invTypeUp = String(invoice.type || "").toUpperCase();
    const isWaybill = invTypeUp.includes("IRSALIYE") || invTypeUp.includes("İRSALİYE");
    const isCreditInv = invTypeUp.includes("ALIS") || invTypeUp.includes("ALIŞ") || invTypeUp.includes("IADE") || invTypeUp.includes("İADE");
    const wasApproved = !isWaybill && isInvActive(invoice.status);
    const willBeApproved = !isWaybill && isInvActive(data.status);

    let balanceChange = 0;
    if (!wasApproved && willBeApproved) {
      balanceChange = isCreditInv ? -Number(invoice.totalAmount) : Number(invoice.totalAmount);
    } else if (wasApproved && !willBeApproved) {
      balanceChange = isCreditInv ? Number(invoice.totalAmount) : -Number(invoice.totalAmount);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updatedInvoice = await tx.invoice.update({
        where: { id: resolvedParams.id },
        data: {
          status: data.status,
        }
      });

      if (balanceChange !== 0) {
        await tx.currentAccount.update({
          where: { id: invoice.currentAccountId },
          data: {
            balance: {
              increment: balanceChange,
            }
          }
        });
      }

      return updatedInvoice;
    }, { maxWait: 10000, timeout: 30000 });

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const resolvedParams = await params;
    const invoice = await prisma.invoice.findUnique({ where: { id: resolvedParams.id }});
    if (!invoice) {
      return NextResponse.json({ error: "Fatura bulunamadı" }, { status: 404 });
    }
    if (invoice.status === "ONAYLANDI") {
      return NextResponse.json({ error: "Onaylı fatura silinemez" }, { status: 400 });
    }

    const invStatusUp = String(invoice.status || "").toUpperCase();
    const invTypeUp = String(invoice.type || "").toUpperCase();
    const isWaybill = invTypeUp.includes("IRSALIYE") || invTypeUp.includes("İRSALİYE");
    const isCreditInv = invTypeUp.includes("ALIS") || invTypeUp.includes("ALIŞ") || invTypeUp.includes("IADE") || invTypeUp.includes("İADE");
    const wasApproved = !isWaybill && !["TASLAK", "DRAFT", "IPTAL", "İPTAL", "VOID", "IZIBIZ_TASLAK"].includes(invStatusUp);
    const balanceChange = wasApproved
      ? (isCreditInv ? Number(invoice.totalAmount) : -Number(invoice.totalAmount))
      : 0;

    await prisma.$transaction(async (tx) => {
      await tx.invoice.delete({ where: { id: resolvedParams.id } });
      if (balanceChange !== 0) {
        await tx.currentAccount.update({
          where: { id: invoice.currentAccountId },
          data: {
            balance: {
              increment: balanceChange,
            }
          }
        });
      }
    }, { maxWait: 10000, timeout: 30000 });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
