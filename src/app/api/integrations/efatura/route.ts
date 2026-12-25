import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { issueActiveLegalInvoiceForOrder } from "@/lib/efatura/efaturaDispatcher";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { invoiceId, orderId, forceDirectSend } = body || {};

    if (!invoiceId && !orderId) {
      return NextResponse.json({ error: "Fatura ID veya Sipariş ID zorunludur." }, { status: 400 });
    }

    const res = await issueActiveLegalInvoiceForOrder({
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
    const sourceKey = res.provider === "IZIBIZ" ? "izibiz" : "nes";

    return NextResponse.json({
      success: true,
      provider: res.provider,
      documentKind: res.documentKind,
      documentNumber: res.documentNumber,
      message:
        res.provider === "IZIBIZ"
          ? `İzibiz REST API üzerinden ${invoiceTypeLabel} oluşturuldu. Belge No: ${res.documentNumber}`
          : res.provider === "NES"
            ? `NES Bilgi üzerinden ${invoiceTypeLabel} oluşturuldu. Belge No: ${res.documentNumber}`
            : `${invoiceTypeLabel} yerel taslağı oluşturuldu (Canlı gönderim için İzibiz veya NES ayarlarını yapılandırınız).`,
      data: {
        invoiceId: res.invoiceId,
        invoiceNumber: res.documentNumber,
        invoiceType: invoiceTypeLabel,
        uuid: (res as any).izibizUuid || res.nesUuid,
        pdfUrl: res.pdfUrl,
        xmlUrl: `/api/integrations/efatura/pdf?id=${res.invoiceId}&source=${sourceKey}&format=${res.provider === "IZIBIZ" ? "ubl" : "xml"}`,
        nesPdfUrl: `/api/integrations/efatura/pdf?id=${res.invoiceId}&source=nes&format=pdf`,
        izibizPdfUrl: `/api/integrations/efatura/pdf?id=${res.invoiceId}&source=izibiz&format=pdf`,
        customer: customerName,
        taxNo,
      },
    });
  } catch (error: any) {
    console.error("e-Fatura gönderim hatası:", error);
    return NextResponse.json({ error: error.message || "Fatura gönderilemedi." }, { status: 500 });
  }
}
