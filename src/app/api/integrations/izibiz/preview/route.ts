import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { requireERPRole } from "@/lib/auth-helpers";
import { resolveCompanySupplierProfile } from "@/lib/nes/nesService";
import { buildUblTrInvoiceXml, loadPekefeXsltBase64 } from "@/lib/nes/ublTrBuilder";
import { createIzibizClient } from "@/lib/izibiz/izibizClient";
import { getIzibizSettings, isIzibizConfigured, IZIBIZ_TEST_VKN } from "@/lib/izibiz/izibizConfig";
import { escapeHtml } from "@/lib/sanitize-html";

const UNIT_MAP: Record<string, string> = {
  Adet: "C62",
  Kg: "KGM",
  Gr: "GRM",
  Paket: "PK",
  Kutu: "BX",
  Lt: "LTR",
  Mt: "MTR",
  Takım: "SET",
};

function normalizeGibPreviewNo(series: string, docNo?: string): string {
  if (docNo && /^[A-Z0-9]{3}20\d{2}\d{9}$/i.test(docNo.trim())) {
    return docNo.trim().toUpperCase();
  }
  const prefix = (series || "PEF").replace(/[^A-Z0-9]/gi, "").toUpperCase().padEnd(3, "X").slice(0, 3);
  const year = new Date().getFullYear();
  return `${prefix}${year}000000001`;
}

function buildLocalFallbackPreviewHtml(params: {
  docNo: string;
  uuid: string;
  issueDate: string;
  documentKind: "EFATURA" | "EARSIV";
  profileId: string;
  invoiceTypeCode: string;
  currency: string;
  supplier: { name: string; taxId: string; taxOffice: string; address: string; city: string; district?: string };
  customer: { name: string; taxId: string; taxOffice: string; address: string; city: string; district?: string };
  items: Array<{ name: string; quantity: number; unit: string; unitPriceNet: number; vatRate: number; discountRate: number }>;
  notes: string[];
}) {
  const esc = escapeHtml;
  let subTotal = 0;
  let totalDiscount = 0;
  let taxTotal = 0;

  const rowsHtml = params.items
    .map((it, idx) => {
      const qty = Math.max(0, Number(it.quantity || 1));
      const unitNet = Math.max(0, Number(it.unitPriceNet || 0));
      const gross = qty * unitNet;
      const disc = gross * (Math.max(0, Number(it.discountRate || 0)) / 100);
      const net = gross - disc;
      const vat = net * (Math.max(0, Number(it.vatRate || 0)) / 100);
      subTotal += gross;
      totalDiscount += disc;
      taxTotal += vat;
      return `<tr>
        <td style="text-align:center">${idx + 1}</td>
        <td><b>${esc(it.name)}</b></td>
        <td style="text-align:right">${qty} ${esc(it.unit)}</td>
        <td style="text-align:right">${unitNet.toFixed(2)} ${esc(params.currency)}</td>
        <td style="text-align:center">%${Number(it.vatRate || 0)}</td>
        <td style="text-align:right">${vat.toFixed(2)} ${esc(params.currency)}</td>
        <td style="text-align:right"><b>${net.toFixed(2)} ${esc(params.currency)}</b></td>
      </tr>`;
    })
    .join("");

  const netMatrah = subTotal - totalDiscount;
  const grandTotal = netMatrah + taxTotal;

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(params.docNo)} Önizleme</title>
  <style>
    body{font-family:Arial,sans-serif;color:#2c1e1a;margin:0;padding:18px;background:#fff;font-size:11px}
    .watermark{text-align:center;color:#b91c1c;font-weight:bold;background:#fef2f2;border:1px dashed #fca5a5;padding:6px;margin-bottom:12px;font-size:11px}
    .sheet{max-width:790px;margin:0 auto;border:1.5px solid #d9cbb8;padding:18px}
    .top{display:flex;justify-content:space-between;background:#faf6ef;border:1px solid #e4d8c8;padding:14px;margin-bottom:12px}
    .badge{display:inline-block;background:#6b1d2f;color:#faf6ef;padding:5px 12px;font-weight:bold;font-size:12px;border-bottom:2px solid #c5a059}
    .ettn{background:#fdfaf5;border:1px solid #e4d8c8;border-left:4px solid #c5a059;padding:6px 10px;font-family:monospace;margin-bottom:12px}
    .card{border:1px solid #d9cbb8;padding:10px;margin-bottom:12px}
    table{width:100%;border-collapse:collapse}
    th{background:#6b1d2f;color:#faf6ef;padding:7px 6px;text-align:left;border-bottom:2px solid #c5a059;font-size:10px}
    td{padding:6px;border-bottom:1px solid #eadfd0}
    .tot{width:320px;margin-left:auto;margin-top:12px;border:1px solid #d9cbb8}
    .tot td{padding:5px 8px}
    .grand td{background:#6b1d2f;color:#fff;font-weight:bold;font-size:12px}
  </style></head><body>
  <div class="sheet">
    <div class="watermark">TASLAK ÖNİZLEME — HENÜZ GİB / İZİBİZ SİSTEMİNE GÖNDERİLMEDİ</div>
    <div class="top">
      <div>
        <div style="font-size:15px;font-weight:bold;color:#6b1d2f;margin-bottom:4px">PEKEFE · ${esc(params.supplier.name)}</div>
        <div>${esc(params.supplier.address)}</div>
        <div>${esc(params.supplier.district || "")} / ${esc(params.supplier.city)}</div>
        <div><b>Vergi Dairesi:</b> ${esc(params.supplier.taxOffice)} · <b>VKN/TCKN:</b> ${esc(params.supplier.taxId)}</div>
      </div>
      <div style="text-align:right">
        <div class="badge">${params.documentKind === "EFATURA" ? "E-FATURA" : "E-ARŞİV FATURA"}</div>
        <div style="margin-top:8px"><b>Senaryo:</b> ${esc(params.profileId)}</div>
        <div><b>Tip:</b> ${esc(params.invoiceTypeCode)}</div>
        <div><b>No:</b> ${esc(params.docNo)}</div>
        <div><b>Tarih:</b> ${esc(params.issueDate)}</div>
      </div>
    </div>
    <div class="ettn"><b>ETTN:</b> ${esc(params.uuid)}</div>
    <div class="card">
      <div style="font-weight:bold;color:#6b1d2f;margin-bottom:4px">SAYIN / ALICI</div>
      <div><b>${esc(params.customer.name)}</b></div>
      <div>${esc(params.customer.address)} (${esc(params.customer.district || "")} / ${esc(params.customer.city)})</div>
      <div><b>Vergi Dairesi:</b> ${esc(params.customer.taxOffice)} · <b>VKN/TCKN:</b> ${esc(params.customer.taxId)}</div>
    </div>
    <table>
      <thead><tr><th>#</th><th>Mal / Hizmet</th><th style="text-align:right">Miktar</th><th style="text-align:right">Birim Fiyat</th><th style="text-align:center">KDV</th><th style="text-align:right">KDV Tutarı</th><th style="text-align:right">Net Tutar</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <table class="tot">
      <tr><td>Mal Hizmet Toplam</td><td style="text-align:right">${subTotal.toFixed(2)} ${esc(params.currency)}</td></tr>
      ${totalDiscount > 0 ? `<tr><td>Toplam İskonto</td><td style="text-align:right">-${totalDiscount.toFixed(2)} ${esc(params.currency)}</td></tr>` : ""}
      <tr><td>Net Matrah</td><td style="text-align:right">${netMatrah.toFixed(2)} ${esc(params.currency)}</td></tr>
      <tr><td>Toplam KDV</td><td style="text-align:right">${taxTotal.toFixed(2)} ${esc(params.currency)}</td></tr>
      <tr class="grand"><td>Ödenecek Tutar</td><td style="text-align:right">${grandTotal.toFixed(2)} ${esc(params.currency)}</td></tr>
    </table>
  </div></body></html>`;
}

export async function POST(request: Request) {
  const auth = await requireERPRole(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const format: "html" | "pdf" | "xml" =
      body.format === "pdf" ? "pdf" : body.format === "xml" ? "xml" : "html";

    const rawItems: any[] = Array.isArray(body.items) ? body.items : [];
    const validItems = rawItems.filter((it) => String(it.name || "").trim().length > 0 && Number(it.quantity) > 0);
    if (validItems.length === 0) {
      return NextResponse.json({ error: "Önizleme için en az 1 ürün/hizmet satırı ekleyin." }, { status: 400 });
    }

    const supplier = await resolveCompanySupplierProfile();
    const izSettings = getIzibizSettings();
    const effectiveVkn =
      izSettings.vkn || (izSettings.environment === "test" ? IZIBIZ_TEST_VKN : supplier.taxId);

    const eInvoice = body.eInvoice || {};
    const scenarioRaw = String(eInvoice.scenario || "EARSIVFATURA").toUpperCase();
    const isDespatchPreview =
      scenarioRaw.includes("IRSALIYE") || String(body.belgeTipi || "").toLowerCase().includes("irsaliye");
    const documentKind: "EFATURA" | "EARSIV" =
      scenarioRaw.includes("EARSIV") || scenarioRaw.includes("ARŞİV") ? "EARSIV" : "EFATURA";
    const profileId: "TEMELFATURA" | "TICARIFATURA" | "EARSIVFATURA" =
      documentKind === "EARSIV"
        ? "EARSIVFATURA"
        : scenarioRaw === "TICARIFATURA"
        ? "TICARIFATURA"
        : "TEMELFATURA";

    const allowedTypes = new Set(["SATIS", "IADE", "ISTISNA", "TEVKIFAT", "OZELMATRAH"]);
    const invoiceTypeCode = (
      allowedTypes.has(String(eInvoice.invoiceType || "").toUpperCase())
        ? String(eInvoice.invoiceType).toUpperCase()
        : "SATIS"
    ) as "SATIS" | "IADE" | "ISTISNA" | "TEVKIFAT" | "OZELMATRAH";

    const seriesPrefix =
      String(eInvoice.seriesPrefix || "").trim().toUpperCase() ||
      (isDespatchPreview
        ? izSettings.edespatchPrefix || "IRS"
        : documentKind === "EFATURA"
        ? izSettings.efaturaPrefix || "PEF"
        : izSettings.earsivInternetPrefix || "PEA");

    const gibNo = normalizeGibPreviewNo(seriesPrefix, eInvoice.invoiceNo || body.docNo);
    const uuid = uuidv4();
    const issueDate = String(body.issueDate || new Date().toISOString().slice(0, 10));
    const issueTime = new Date().toTimeString().split(" ")[0];
    const currency = String(body.currency || "TRY");

    const acct = body.account || {};
    const addr = body.billingAddr || {};
    const custTaxId = String(addr.taxNo || acct.taxNo || acct.tckn || acct.taxId || "11111111111").replace(/\D/g, "");
    const custName = String(addr.title || acct.name || "Müşteri");
    const custCity = String(addr.city || "İstanbul");
    const custDistrict = String(addr.district || custCity);
    const custAddress = String(addr.address || acct.address || "Türkiye");

    if (isDespatchPreview) {
      const html = buildLocalFallbackPreviewHtml({
        docNo: gibNo,
        uuid,
        issueDate,
        documentKind: "EFATURA",
        profileId: "TEMELIRSALIYE",
        invoiceTypeCode: "SEVK",
        currency,
        supplier: {
          name: supplier.name,
          taxId: effectiveVkn,
          taxOffice: supplier.taxOffice || "İspir Vergi Dairesi",
          address: supplier.address,
          city: supplier.city,
          district: supplier.district,
        },
        customer: {
          name: custName,
          taxId: custTaxId || "11111111111",
          taxOffice: String(addr.taxOffice || acct.taxOffice || "Bireysel"),
          address: custAddress,
          city: custCity,
          district: custDistrict,
        },
        items: validItems.map((it) => ({
          name: String(it.name),
          quantity: Number(it.quantity || 1) * Number(it.multiplier || 1),
          unit: String(it.unit || "Adet"),
          unitPriceNet: Number(it.unitPriceNet || 0),
          vatRate: Number(it.vatRate ?? 1),
          discountRate: Number(it.discountRate || 0),
        })),
        notes: body.invoiceDescription ? [String(body.invoiceDescription)] : [],
      }).replace(">E-FATURA<", ">E-İRSALİYE ÖNİZLEME<");

      return NextResponse.json({
        success: true,
        source: "local",
        documentKind: "EFATURA",
        docNo: gibNo,
        uuid,
        html,
      });
    }

    const usePekefeXslt = String(izSettings.xsltName || "PEKEFE").trim().toUpperCase() !== "DEFAULT";
    const embeddedXslt = loadPekefeXsltBase64(documentKind);

    const isInternetSale = Boolean(eInvoice.website || eInvoice.paymentAgent || documentKind === "EARSIV");
    const orderRef = Array.isArray(body.orderRefs) && body.orderRefs[0]?.no ? body.orderRefs[0] : null;
    const despatchRefs = Array.isArray(body.despatchRefs)
      ? body.despatchRefs.filter((d: any) => d?.no).map((d: any) => ({ id: String(d.no), issueDate: d.date }))
      : [];

    const notes: string[] = [];
    if (body.invoiceDescription) notes.push(String(body.invoiceDescription));

    const xml = buildUblTrInvoiceXml({
      id: gibNo,
      uuid,
      issueDate,
      issueTime,
      documentKind,
      profileId,
      invoiceTypeCode,
      currencyCode: currency,
      orderNumber: orderRef?.no,
      orderDate: orderRef?.date,
      despatchReferences: despatchRefs,
      notes,
      supplier: {
        ...supplier,
        taxId: effectiveVkn,
      },
      customer: {
        name: custName,
        firstName: addr.firstName || acct.ad || undefined,
        familyName: addr.lastName || acct.soyad || undefined,
        taxId: custTaxId || "11111111111",
        taxOffice: String(addr.taxOffice || acct.taxOffice || (custTaxId.length === 10 ? "Vergi Dairesi" : "Bireysel")),
        address: custAddress,
        city: custCity,
        district: custDistrict,
        phone: String(addr.mobile || addr.phone || acct.phone || ""),
        email: String(addr.email || acct.email || ""),
      },
      items: validItems.map((it) => ({
        name: String(it.name),
        quantity: Number(it.quantity || 1) * Number(it.multiplier || 1),
        unitCode: UNIT_MAP[String(it.unit || "Adet")] || "C62",
        unitPriceNet: Number(it.unitPriceNet || 0),
        vatRate: Number(it.vatRate ?? 1),
        discountRate: Number(it.discountRate || 0),
      })),
      integrator: "izibiz",
      embeddedXslt: usePekefeXslt ? embeddedXslt : undefined,
      sendType: eInvoice.sendType === "KAGIT" ? "KAGIT" : "ELEKTRONIK",
      isInternetSale,
      internetWebsite: String(eInvoice.website || "https://www.pekefe.com"),
      internetPaymentMethod: (eInvoice.paymentMethod === "ODEMEARACISI" ||
        eInvoice.paymentMethod === "EFT/HAVALE" ||
        eInvoice.paymentMethod === "KAPIDAODEME" ||
        eInvoice.paymentMethod === "KREDIKARTI/BANKAKARTI"
        ? eInvoice.paymentMethod
        : "KREDIKARTI/BANKAKARTI") as any,
      internetPaymentDate: String(eInvoice.paymentDate || issueDate),
      internetPaymentAgentName: eInvoice.paymentAgent ? String(eInvoice.paymentAgent) : undefined,
      carrierName: eInvoice.carrierName ? String(eInvoice.carrierName) : undefined,
      carrierVkn: eInvoice.carrierVkn ? String(eInvoice.carrierVkn) : undefined,
    });

    if (format === "xml") {
      return NextResponse.json({
        success: true,
        source: "ubl",
        filename: `${gibNo}.xml`,
        documentKind,
        docNo: gibNo,
        uuid,
        xml,
      });
    }

    // İzibiz canlı / test önizleme ucu (GİB'e göndermez, seri tüketmez!)
    if (isIzibizConfigured()) {
      try {
        const client = createIzibizClient();
        const xsltArg = usePekefeXslt && embeddedXslt ? undefined : izSettings.xsltName || "DEFAULT";
        const previewRes = await client.previewUnsavedEInvoiceUbl(format, xml, xsltArg);
        const buf = Buffer.from(previewRes.buffer);

        if (format === "pdf") {
          return NextResponse.json({
            success: true,
            source: "izibiz",
            documentKind,
            docNo: gibNo,
            uuid,
            pdfBase64: buf.toString("base64"),
            xml,
          });
        }

        const htmlText = buf.toString("utf-8");
        if (htmlText.length > 100) {
          return NextResponse.json({
            success: true,
            source: "izibiz",
            documentKind,
            docNo: gibNo,
            uuid,
            html: htmlText,
            xml,
          });
        }
      } catch (izErr: any) {
        console.warn("[IZIBIZ_PRE_SEND_PREVIEW_FALLBACK]:", izErr?.message || izErr);
      }
    }

    // Fallback: Yerel GİB taslak HTML önizleme
    const html = buildLocalFallbackPreviewHtml({
      docNo: gibNo,
      uuid,
      issueDate,
      documentKind,
      profileId,
      invoiceTypeCode,
      currency,
      supplier: {
        name: supplier.name,
        taxId: effectiveVkn,
        taxOffice: supplier.taxOffice || "İspir Vergi Dairesi",
        address: supplier.address,
        city: supplier.city,
        district: supplier.district,
      },
      customer: {
        name: custName,
        taxId: custTaxId || "11111111111",
        taxOffice: String(addr.taxOffice || acct.taxOffice || "Bireysel"),
        address: custAddress,
        city: custCity,
        district: custDistrict,
      },
      items: validItems.map((it) => ({
        name: String(it.name),
        quantity: Number(it.quantity || 1) * Number(it.multiplier || 1),
        unit: String(it.unit || "Adet"),
        unitPriceNet: Number(it.unitPriceNet || 0),
        vatRate: Number(it.vatRate ?? 1),
        discountRate: Number(it.discountRate || 0),
      })),
      notes,
    });

    return NextResponse.json({
      success: true,
      source: "local",
      documentKind,
      docNo: gibNo,
      uuid,
      html,
      xml,
    });
  } catch (error: any) {
    console.error("[IZIBIZ_PREVIEW_ERROR]:", error);
    return NextResponse.json(
      { error: error?.message || "Ön izleme oluşturulurken hata oluştu." },
      { status: 500 }
    );
  }
}
