import { buildUblTrInvoiceXml } from "@/lib/nes/ublTrBuilder";

/**
 * PEKEFE E-Fatura / E-Arşiv UBL-TR 1.2 XML Jeneratörü
 * (GİB & NES Schematron uyumlu xmlbuilder2 tabanlı yapı)
 */
export interface InvoiceData {
  id: string;
  uuid: string;
  issueDate: string;
  issueTime: string;
  invoiceTypeCode: "SATIS" | "IADE" | "ISTISNA" | "SEVK";
  currencyCode: string;
  orderNumber?: string;
  orderDate?: string;
  documentKind?: "EFATURA" | "EARSIV";
  customer: {
    name: string;
    taxId: string;
    taxOffice?: string;
    address: string;
    city: string;
    country: string;
    phone?: string;
    email?: string;
  };
  supplier: {
    name: string;
    taxId: string;
    taxOffice: string;
    address: string;
    city: string;
    country: string;
    phone?: string;
    email?: string;
  };
  items: {
    name: string;
    quantity: number;
    unitCode: string;
    price: number;
    taxRate: number;
  }[];
}

export function generateUBLXML(data: InvoiceData): string {
  const isEArsiv =
    data.documentKind === "EARSIV" ||
    String(data.customer.taxId || "").replace(/\D/g, "").length !== 10;

  return buildUblTrInvoiceXml({
    id: data.id,
    uuid: data.uuid,
    issueDate: data.issueDate,
    issueTime: data.issueTime,
    documentKind: isEArsiv ? "EARSIV" : "EFATURA",
    profileId: isEArsiv ? "EARSIVFATURA" : "TEMELFATURA",
    invoiceTypeCode: data.invoiceTypeCode === "SEVK" ? "SATIS" : data.invoiceTypeCode,
    currencyCode: data.currencyCode || "TRY",
    orderNumber: data.orderNumber,
    orderDate: data.orderDate,
    supplier: data.supplier,
    customer: data.customer,
    items: data.items.map((it) => ({
      name: it.name,
      quantity: it.quantity,
      unitCode: it.unitCode,
      unitPriceNet: it.price,
      vatRate: it.taxRate,
    })),
    sendType: "ELEKTRONIK",
    isInternetSale: Boolean(data.orderNumber),
    internetWebsite: "https://www.pekefe.com",
    internetPaymentMethod: "ODEMEARACISI",
    internetPaymentAgentName: "PayTR Ödeme ve Elektronik Para Kuruluşu A.Ş.",
  });
}
