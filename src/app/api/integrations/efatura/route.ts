import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { issueLegalInvoiceForOrder } from "@/lib/nes/nesService";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { invoiceId, orderId, forceDirectSend } = body || {};

    if (!invoiceId && !orderId) {
      return NextResponse.json({ error: "Fatura ID veya Sipariş ID zorunludur." }, { status: 400 });
    }

    const res = await issueLegalInvoiceForOrder({
      invoiceId,
      orderId,
      forceDirectSend,
      source: "API_EFATURA",
    });

    if (!res.success) {
      return NextResponse.json({ error: res.error || "Fatura gönderilemedi." }, { status: 400 });
    }

    let customerName = "";
    let taxNo = "";
    if (res.invoiceId) {
      const inv = await prisma.invoice
        .findUnique({
          where: { id: res.invoiceId },
          include: { currentAccount: true },
        })
        .catch(() => null);
      customerName = inv?.currentAccount?.name || "";
      taxNo = inv?.currentAccount?.taxNo || inv?.currentAccount?.tckn || "";
    }

    const invoiceTypeLabel = res.documentKind === "EFATURA" ? "e-Fatura" : "e-Arşiv";

    return NextResponse.json({
      success: true,
      provider: res.provider,
      message:
        res.provider === "NES"
          ? `NES Bilgi üzerinden ${invoiceTypeLabel} oluşturuldu. Belge No: ${res.documentNumber}`
          : `${invoiceTypeLabel} yerel taslağı oluşturuldu (Canlı gönderim için NES API Anahtarı giriniz).`,
      data: {
        invoiceId: res.invoiceId,
        invoiceNumber: res.documentNumber,
        invoiceType: invoiceTypeLabel,
        uuid: res.nesUuid,
        pdfUrl: res.pdfUrl,
        xmlUrl: `/api/integrations/efatura/pdf?id=${res.invoiceId}&source=nes&format=xml`,
        nesPdfUrl: `/api/integrations/efatura/pdf?id=${res.invoiceId}&source=nes&format=pdf`,
        customer: customerName,
        taxNo,
      },
    });
  } catch (error: any) {
    console.error("e-Fatura gönderim hatası:", error);
    return NextResponse.json({ error: error.message || "Fatura gönderilemedi." }, { status: 500 });
  }
}
