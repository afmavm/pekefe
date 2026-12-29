import fs from "fs";
import path from "path";
import { create } from "xmlbuilder2";

export interface UblTrParty {
  name: string;
  firstName?: string;
  familyName?: string;
  taxId: string;
  taxOffice?: string;
  address: string;
  city: string;
  district?: string;
  country?: string;
  phone?: string;
  email?: string;
  website?: string;
}

export interface UblTrInvoiceLine {
  name: string;
  quantity: number;
  unitCode?: string;
  unitPriceNet: number; // KDV hariç birim fiyat
  vatRate: number; // Örn: 1, 10, 20
  discountRate?: number;
}

export interface UblTrInvoiceInput {
  id: string; // Örn: 16 haneli GİB2026000000001 veya taslak ID
  uuid: string;
  issueDate: string; // YYYY-MM-DD
  issueTime: string; // HH:mm:ss
  documentKind: "EFATURA" | "EARSIV";
  profileId?: "TEMELFATURA" | "TICARIFATURA" | "EARSIVFATURA";
  invoiceTypeCode?: "SATIS" | "IADE" | "ISTISNA" | "TEVKIFAT" | "OZELMATRAH";
  currencyCode?: string;
  orderNumber?: string;
  orderDate?: string; // YYYY-MM-DD
  despatchReferences?: Array<{ id: string; issueDate?: string }>;
  notes?: string[];
  supplier: UblTrParty;
  customer: UblTrParty;
  items: UblTrInvoiceLine[];
  // NES / İzibiz /docs/earchive kuralları için zorunlu & internet satış alanları
  integrator?: "nes" | "izibiz";
  embeddedXslt?: { filename: string; contentBase64: string };
  sendType?: "ELEKTRONIK" | "KAGIT";
  isInternetSale?: boolean;
  internetWebsite?: string;
  internetPaymentMethod?: "KREDIKARTI/BANKAKARTI" | "EFT/HAVALE" | "KAPIDAODEME" | "ODEMEARACISI" | "DIGER";
  internetPaymentDate?: string;
  internetPaymentAgentName?: string;
  carrierName?: string;
  carrierVkn?: string;
}

function cleanIdDigits(val?: string): string {
  const digits = String(val || "").replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) return digits;
  return "11111111111"; // Bireysel nihai tüketici TCKN fallback
}

function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function appendPartyNode(parentEle: any, party: UblTrParty, defaultCity = "Erzurum") {
  const cleanTaxId = cleanIdDigits(party.taxId);
  const schemeID = cleanTaxId.length === 10 ? "VKN" : "TCKN";
  const isPerson = schemeID === "TCKN";

  if (party.website) {
    parentEle.ele("cbc:WebsiteURI").txt(party.website).up();
  }

  parentEle
    .ele("cac:PartyIdentification")
    .ele("cbc:ID", { schemeID })
    .txt(cleanTaxId)
    .up()
    .up();

  parentEle
    .ele("cac:PartyName")
    .ele("cbc:Name")
    .txt(party.name || "Müşteri")
    .up()
    .up();

  const postal = parentEle.ele("cac:PostalAddress");
  postal.ele("cbc:StreetName").txt(party.address || "Türkiye").up();
  postal
    .ele("cbc:CitySubdivisionName")
    .txt((party.district || "").trim() || (party.city || defaultCity || "Merkez").trim())
    .up();
  postal.ele("cbc:CityName").txt(party.city || defaultCity).up();
  postal
    .ele("cac:Country")
    .ele("cbc:Name")
    .txt(party.country || "Türkiye")
    .up()
    .up();
  postal.up();

  parentEle
    .ele("cac:PartyTaxScheme")
    .ele("cac:TaxScheme")
    .ele("cbc:Name")
    .txt(party.taxOffice || (isPerson ? "Bireysel" : "İspir Vergi Dairesi"))
    .up()
    .up()
    .up();

  if (party.phone || party.email) {
    const contact = parentEle.ele("cac:Contact");
    if (party.phone) contact.ele("cbc:Telephone").txt(party.phone).up();
    if (party.email) contact.ele("cbc:ElectronicMail").txt(party.email).up();
    contact.up();
  }

  if (isPerson) {
    const parts = String(party.name || "Müşteri").trim().split(/\s+/);
    const firstName = (party.firstName || "").trim() || parts.slice(0, -1).join(" ") || parts[0] || "Müşteri";
    const familyName = (party.familyName || "").trim() || (parts.length > 1 ? parts[parts.length - 1] : firstName);
    parentEle
      .ele("cac:Person")
      .ele("cbc:FirstName")
      .txt(firstName)
      .up()
      .ele("cbc:FamilyName")
      .txt(familyName)
      .up()
      .up();
  }
}

/**
 * GİB UBL-TR 1.2 & NES Bilgi Schematron uyumlu e-Fatura / e-Arşiv XML üreteci.
 */
export function buildUblTrInvoiceXml(input: UblTrInvoiceInput): string {
  const currency = input.currencyCode || "TRY";
  const profileId =
    input.profileId ||
    (input.documentKind === "EARSIV" ? "EARSIVFATURA" : "TEMELFATURA");
  const invoiceTypeCode = input.invoiceTypeCode || "SATIS";

  const normalizedLines = input.items.map((it) => {
    const qty = Math.max(0.001, Number(it.quantity || 1));
    const unitNet = round2(it.unitPriceNet);
    const vatRate = Number.isFinite(it.vatRate) ? Number(it.vatRate) : 1;
    const discountRate = Math.min(100, Math.max(0, Number(it.discountRate || 0)));
    const grossExt = round2(qty * unitNet);
    const discAmt = round2((grossExt * discountRate) / 100);
    const lineExt = round2(grossExt - discAmt);
    const lineTax = round2((lineExt * vatRate) / 100);
    return {
      ...it,
      qty,
      unitNet,
      vatRate,
      discountRate,
      discAmt,
      lineExt,
      lineTax,
      unitCode: it.unitCode || "C62",
    };
  });

  // Vergi oranlarına göre TaxSubtotal gruplama (%1 gıda, %20 kargo vb.)
  const taxGroupMap = new Map<number, { taxable: number; tax: number }>();
  for (const line of normalizedLines) {
    const prev = taxGroupMap.get(line.vatRate) || { taxable: 0, tax: 0 };
    taxGroupMap.set(line.vatRate, {
      taxable: round2(prev.taxable + line.lineExt),
      tax: round2(prev.tax + line.lineTax),
    });
  }

  const totalLineExtension = round2(normalizedLines.reduce((s, l) => s + l.lineExt, 0));
  const totalAllowance = round2(normalizedLines.reduce((s, l) => s + l.discAmt, 0));
  const totalTaxAmount = round2(
    Array.from(taxGroupMap.values()).reduce((s, g) => s + g.tax, 0)
  );
  const totalInclusive = round2(totalLineExtension + totalTaxAmount);

  const root = create({ version: "1.0", encoding: "UTF-8" }).ele("Invoice", {
    xmlns: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
    "xmlns:cac": "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
    "xmlns:cbc": "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
    "xmlns:xsi": "http://www.w3.org/2001/XMLSchema-instance",
    "xsi:schemaLocation":
      "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2 http://www.oasis-open.org/committees/ubl/schema/xsd/UBL-Invoice-2.1.xsd",
  });

  root.ele("cbc:UBLVersionID").txt("2.1").up();
  root.ele("cbc:CustomizationID").txt("TR1.2").up();
  root.ele("cbc:ProfileID").txt(profileId).up();
  root.ele("cbc:ID").txt(input.id).up();
  root.ele("cbc:CopyIndicator").txt("false").up();
  root.ele("cbc:UUID").txt(input.uuid).up();
  root.ele("cbc:IssueDate").txt(input.issueDate).up();
  root.ele("cbc:IssueTime").txt(input.issueTime).up();
  root.ele("cbc:InvoiceTypeCode").txt(invoiceTypeCode).up();

  for (const n of input.notes || []) {
    if (n && n.trim()) {
      root.ele("cbc:Note").txt(n.trim()).up();
    }
  }

  root.ele("cbc:DocumentCurrencyCode").txt(currency).up();
  root.ele("cbc:LineCountNumeric").txt(String(normalizedLines.length)).up();

  if (input.orderNumber) {
    root
      .ele("cac:OrderReference")
      .ele("cbc:ID")
      .txt(input.orderNumber)
      .up()
      .ele("cbc:IssueDate")
      .txt(input.orderDate || input.issueDate)
      .up()
      .up();
  }

  for (const dRef of input.despatchReferences || []) {
    if (dRef?.id?.trim()) {
      root
        .ele("cac:DespatchDocumentReference")
        .ele("cbc:ID")
        .txt(dRef.id.trim())
        .up()
        .ele("cbc:IssueDate")
        .txt(dRef.issueDate || input.issueDate)
        .up()
        .up();
    }
  }

  // NES & İzibiz e-Arşiv zorunlu & E-Ticaret kuralları
  if (input.documentKind === "EARSIV") {
    const sendType = input.sendType || "ELEKTRONIK";
    const sendRef = root.ele("cac:AdditionalDocumentReference");
    sendRef.ele("cbc:ID").txt(sendType).up();
    sendRef.ele("cbc:IssueDate").txt(input.issueDate).up();
    if (input.integrator === "izibiz") {
      sendRef.ele("cbc:DocumentTypeCode").txt("SendingType").up();
      sendRef.ele("cbc:DocumentType").txt(sendType).up();
    } else {
      sendRef.ele("cbc:DocumentTypeCode").txt("SEND_TYPE").up();
    }
    sendRef.up();

    if (input.isInternetSale) {
      root
        .ele("cac:AdditionalDocumentReference")
        .ele("cbc:ID")
        .txt("")
        .up()
        .ele("cbc:IssueDate")
        .txt(input.issueDate)
        .up()
        .ele("cbc:DocumentTypeCode")
        .txt("IS_INTERNET")
        .up()
        .up();

      root
        .ele("cac:AdditionalDocumentReference")
        .ele("cbc:ID")
        .txt(input.internetWebsite || "https://www.pekefe.com")
        .up()
        .ele("cbc:IssueDate")
        .txt(input.issueDate)
        .up()
        .ele("cbc:DocumentTypeCode")
        .txt("INT_WEBSITE")
        .up()
        .up();

      const payMethod = input.internetPaymentMethod || "KREDIKARTI/BANKAKARTI";
      root
        .ele("cac:AdditionalDocumentReference")
        .ele("cbc:ID")
        .txt(payMethod)
        .up()
        .ele("cbc:IssueDate")
        .txt(input.internetPaymentDate || input.issueDate)
        .up()
        .ele("cbc:DocumentTypeCode")
        .txt("INT_PAYMENT_METHOD")
        .up()
        .up();

      if (payMethod === "ODEMEARACISI" && input.internetPaymentAgentName) {
        root
          .ele("cac:AdditionalDocumentReference")
          .ele("cbc:ID")
          .txt(input.internetPaymentAgentName)
          .up()
          .ele("cbc:IssueDate")
          .txt(input.internetPaymentDate || input.issueDate)
          .up()
          .ele("cbc:DocumentTypeCode")
          .txt("INT_PAYMENT_AGENT")
          .up()
          .up();
      }
    }
  }

  if (input.embeddedXslt?.contentBase64) {
    const xsltRef = root.ele("cac:AdditionalDocumentReference");
    xsltRef.ele("cbc:ID").txt("1").up();
    xsltRef.ele("cbc:IssueDate").txt(input.issueDate).up();
    xsltRef.ele("cbc:DocumentTypeCode").txt("XSLT").up();
    xsltRef.ele("cbc:DocumentType").txt("XSLT").up();
    xsltRef
      .ele("cac:Attachment")
      .ele("cbc:EmbeddedDocumentBinaryObject", {
        characterSetCode: "UTF-8",
        encodingCode: "Base64",
        filename: input.embeddedXslt.filename,
        mimeCode: "application/xml",
      })
      .txt(input.embeddedXslt.contentBase64)
      .up()
      .up();
    xsltRef.up();
  }

  const supplierTaxId = cleanIdDigits(input.supplier.taxId);
  const supplierScheme = supplierTaxId.length === 10 ? "VKN" : "TCKN";

  // GİB UBL-TR 1.2 Şematron zorunlu İmza referans bloğu (AccountingSupplierParty öncesinde)
  const sigEle = root.ele("cac:Signature");
  sigEle.ele("cbc:ID", { schemeID: "VKN_TCKN" }).txt(supplierTaxId).up();
  const sigParty = sigEle.ele("cac:SignatoryParty");
  sigParty.ele("cac:PartyIdentification").ele("cbc:ID", { schemeID: supplierScheme }).txt(supplierTaxId).up().up();
  const sigAddr = sigParty.ele("cac:PostalAddress");
  sigAddr.ele("cbc:StreetName").txt(input.supplier.address || "Türkiye").up();
  sigAddr
    .ele("cbc:CitySubdivisionName")
    .txt((input.supplier.district || "").trim() || (input.supplier.city || "Erzurum").trim())
    .up();
  sigAddr.ele("cbc:CityName").txt(input.supplier.city || "Erzurum").up();
  sigAddr.ele("cac:Country").ele("cbc:Name").txt(input.supplier.country || "Türkiye").up().up();
  sigAddr.up();
  sigParty.up();
  sigEle
    .ele("cac:DigitalSignatureAttachment")
    .ele("cac:ExternalReference")
    .ele("cbc:URI")
    .txt(`#Signature_${input.id}`)
    .up()
    .up()
    .up();
  sigEle.up();

  // Gönderici (PEKEFE)
  const supplierParty = root.ele("cac:AccountingSupplierParty").ele("cac:Party");
  appendPartyNode(supplierParty, input.supplier, "Erzurum");
  supplierParty.up().up();

  // Alıcı
  const customerParty = root.ele("cac:AccountingCustomerParty").ele("cac:Party");
  appendPartyNode(customerParty, input.customer, "İstanbul");
  customerParty.up().up();

  // Genel TaxTotal
  const taxTotalEle = root.ele("cac:TaxTotal");
  taxTotalEle.ele("cbc:TaxAmount", { currencyID: currency }).txt(totalTaxAmount.toFixed(2)).up();
  for (const [rate, grp] of taxGroupMap.entries()) {
    const sub = taxTotalEle.ele("cac:TaxSubtotal");
    sub.ele("cbc:TaxableAmount", { currencyID: currency }).txt(grp.taxable.toFixed(2)).up();
    sub.ele("cbc:TaxAmount", { currencyID: currency }).txt(grp.tax.toFixed(2)).up();
    sub.ele("cbc:Percent").txt(String(rate)).up();
    sub
      .ele("cac:TaxCategory")
      .ele("cac:TaxScheme")
      .ele("cbc:Name")
      .txt("KDV")
      .up()
      .ele("cbc:TaxTypeCode")
      .txt("0015")
      .up()
      .up()
      .up();
    sub.up();
  }
  taxTotalEle.up();

  // LegalMonetaryTotal (GİB UBL-TR: LineExtensionAmount - AllowanceTotalAmount = TaxExclusiveAmount)
  const totalGrossExtension = round2(totalLineExtension + totalAllowance);
  const lmt = root.ele("cac:LegalMonetaryTotal");
  lmt.ele("cbc:LineExtensionAmount", { currencyID: currency }).txt(totalGrossExtension.toFixed(2)).up();
  lmt.ele("cbc:TaxExclusiveAmount", { currencyID: currency }).txt(totalLineExtension.toFixed(2)).up();
  lmt.ele("cbc:TaxInclusiveAmount", { currencyID: currency }).txt(totalInclusive.toFixed(2)).up();
  lmt.ele("cbc:AllowanceTotalAmount", { currencyID: currency }).txt(totalAllowance.toFixed(2)).up();
  lmt.ele("cbc:PayableAmount", { currencyID: currency }).txt(totalInclusive.toFixed(2)).up();
  lmt.up();

  // InvoiceLine kalemleri
  normalizedLines.forEach((line, idx) => {
    const lineEle = root.ele("cac:InvoiceLine");
    lineEle.ele("cbc:ID").txt(String(idx + 1)).up();
    lineEle.ele("cbc:InvoicedQuantity", { unitCode: line.unitCode }).txt(String(line.qty)).up();
    lineEle.ele("cbc:LineExtensionAmount", { currencyID: currency }).txt(line.lineExt.toFixed(2)).up();

    if (line.discAmt > 0) {
      const ac = lineEle.ele("cac:AllowanceCharge");
      ac.ele("cbc:ChargeIndicator").txt("false").up();
      ac.ele("cbc:MultiplierFactorNumeric").txt((line.discountRate / 100).toFixed(4)).up();
      ac.ele("cbc:Amount", { currencyID: currency }).txt(line.discAmt.toFixed(2)).up();
      ac.ele("cbc:BaseAmount", { currencyID: currency }).txt((line.lineExt + line.discAmt).toFixed(2)).up();
      ac.up();
    }

    const lTax = lineEle.ele("cac:TaxTotal");
    lTax.ele("cbc:TaxAmount", { currencyID: currency }).txt(line.lineTax.toFixed(2)).up();
    const lSub = lTax.ele("cac:TaxSubtotal");
    lSub.ele("cbc:TaxableAmount", { currencyID: currency }).txt(line.lineExt.toFixed(2)).up();
    lSub.ele("cbc:TaxAmount", { currencyID: currency }).txt(line.lineTax.toFixed(2)).up();
    lSub.ele("cbc:Percent").txt(String(line.vatRate)).up();
    lSub
      .ele("cac:TaxCategory")
      .ele("cac:TaxScheme")
      .ele("cbc:Name")
      .txt("KDV")
      .up()
      .ele("cbc:TaxTypeCode")
      .txt("0015")
      .up()
      .up()
      .up();
    lSub.up();
    lTax.up();

    lineEle.ele("cac:Item").ele("cbc:Name").txt(line.name).up().up();
    lineEle
      .ele("cac:Price")
      .ele("cbc:PriceAmount", { currencyID: currency })
      .txt(line.unitNet.toFixed(2))
      .up()
      .up();

    lineEle.up();
  });

  return root.end({ prettyPrint: true });
}

export function loadPekefeXsltBase64(kind: "EFATURA" | "EARSIV" | "EIRSALIYE"): {
  filename: string;
  contentBase64: string;
} | undefined {
  const filename =
    kind === "EFATURA"
      ? "pekefe-efatura.xslt"
      : kind === "EARSIV"
        ? "pekefe-earsiv.xslt"
        : "pekefe-eirsaliye.xslt";
  try {
    const p = path.join(process.cwd(), "public", "templates", "xslt", filename);
    if (!fs.existsSync(p)) return undefined;
    return { filename, contentBase64: fs.readFileSync(p).toString("base64") };
  } catch {
    return undefined;
  }
}
