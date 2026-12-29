import type { CurrentAccount } from "@/modules/current-accounts/types";

export type ErpDirection = "SATIS" | "ALIS";

export interface ErpDocumentTypeOption {
  value: string;
  label: string;
  prefix: string;
  category: ErpDirection;
  affectsBalanceByDefault: boolean;
  supportsEInvoice: boolean;
  description: string;
}

export const SATIS_BELGE_TIPLERI: ErpDocumentTypeOption[] = [
  { value: "Satış Fatura", label: "Satış Fatura", prefix: "SAT", category: "SATIS", affectsBalanceByDefault: true, supportsEInvoice: true, description: "KDV'li satış faturası (e-Fatura / e-Arşiv)" },
  { value: "Teklif", label: "Teklif", prefix: "TKF", category: "SATIS", affectsBalanceByDefault: false, supportsEInvoice: false, description: "Müşteri fiyat teklifi (cariye işlemez)" },
  { value: "Sipariş", label: "Sipariş", prefix: "SIP", category: "SATIS", affectsBalanceByDefault: false, supportsEInvoice: false, description: "Satış sipariş onayı" },
  { value: "İrsaliye", label: "İrsaliye", prefix: "IRS", category: "SATIS", affectsBalanceByDefault: false, supportsEInvoice: true, description: "Sevk & mal çıkış irsaliyesi" },
  { value: "Kur Farkı", label: "Kur Farkı", prefix: "KRF", category: "SATIS", affectsBalanceByDefault: true, supportsEInvoice: true, description: "Döviz kur farkı faturası" },
  { value: "Müstahsil", label: "Müstahsil", prefix: "MST", category: "SATIS", affectsBalanceByDefault: true, supportsEInvoice: false, description: "Çiftçi / müstahsil alım belgesi" },
  { value: "Gider Pusulası", label: "Gider Pusulası", prefix: "GID", category: "SATIS", affectsBalanceByDefault: true, supportsEInvoice: false, description: "Stopajlı gider pusulası" },
  { value: "Serbest Meslek Makbuzu", label: "Serbest Meslek Makbuzu", prefix: "SMM", category: "SATIS", affectsBalanceByDefault: true, supportsEInvoice: true, description: "e-SMM makbuzu" },
  { value: "Konsinye", label: "Konsinye", prefix: "KNS", category: "SATIS", affectsBalanceByDefault: false, supportsEInvoice: false, description: "Emanet / konsinye mal çıkışı" },
  { value: "Demirbaş", label: "Demirbaş", prefix: "DMB", category: "SATIS", affectsBalanceByDefault: true, supportsEInvoice: true, description: "Sabit kıymet satış faturası" },
  { value: "Alış İademiz", label: "Alış İademiz", prefix: "ATI", category: "SATIS", affectsBalanceByDefault: true, supportsEInvoice: true, description: "Tedarikçiye kesilen iade faturası" },
];

export const ALIS_BELGE_TIPLERI: ErpDocumentTypeOption[] = [
  { value: "Alış Fatura", label: "Alış Fatura", prefix: "ALI", category: "ALIS", affectsBalanceByDefault: true, supportsEInvoice: false, description: "Tedarikçi alış faturası" },
  { value: "Teklif", label: "Teklif", prefix: "ATK", category: "ALIS", affectsBalanceByDefault: false, supportsEInvoice: false, description: "Tedarikçiden alınan teklif" },
  { value: "Sipariş", label: "Sipariş", prefix: "ASP", category: "ALIS", affectsBalanceByDefault: false, supportsEInvoice: false, description: "Verilen satın alma siparişi" },
  { value: "İrsaliye", label: "İrsaliye", prefix: "AIR", category: "ALIS", affectsBalanceByDefault: false, supportsEInvoice: false, description: "Mal kabul / alış irsaliyesi" },
  { value: "Kur Farkı", label: "Kur Farkı", prefix: "AKF", category: "ALIS", affectsBalanceByDefault: true, supportsEInvoice: false, description: "Alış döviz kur farkı faturası" },
  { value: "Müstahsil", label: "Müstahsil", prefix: "MST", category: "ALIS", affectsBalanceByDefault: true, supportsEInvoice: true, description: "Üretici müstahsil makbuzu" },
  { value: "Gider Pusulası", label: "Gider Pusulası", prefix: "GID", category: "ALIS", affectsBalanceByDefault: true, supportsEInvoice: false, description: "Gider pusulası kaydı" },
  { value: "Serbest Meslek Makbuzu", label: "Serbest Meslek Makbuzu", prefix: "SMM", category: "ALIS", affectsBalanceByDefault: true, supportsEInvoice: false, description: "Gelen SMM makbuzu" },
  { value: "Konsinye", label: "Konsinye", prefix: "KNS", category: "ALIS", affectsBalanceByDefault: false, supportsEInvoice: false, description: "Emanet mal girişi" },
  { value: "Demirbaş", label: "Demirbaş", prefix: "DMB", category: "ALIS", affectsBalanceByDefault: true, supportsEInvoice: false, description: "Sabit kıymet alış faturası" },
  { value: "Satıştan İade", label: "Satıştan İade", prefix: "STI", category: "ALIS", affectsBalanceByDefault: true, supportsEInvoice: false, description: "Müşteriden gelen satış iadesi" },
  { value: "Sac İrsaliye", label: "Sac İrsaliye", prefix: "SAC", category: "ALIS", affectsBalanceByDefault: false, supportsEInvoice: false, description: "Özel hammadde / ambalaj irsaliyesi" },
];

export const KDV_RATES = [0, 1, 8, 10, 18, 20] as const;

export const UNIT_OPTIONS = [
  { code: "Adet", ubl: "C62" },
  { code: "Kg", ubl: "KGM" },
  { code: "Gr", ubl: "GRM" },
  { code: "Paket", ubl: "PK" },
  { code: "Kutu", ubl: "BX" },
  { code: "Lt", ubl: "LTR" },
  { code: "Mt", ubl: "MTR" },
  { code: "Takım", ubl: "SET" },
] as const;

export const CURRENCIES = ["TRY", "USD", "EUR", "GBP"] as const;

export const PRICE_GROUPS = [
  { value: "SALE", label: "Satış Fiyatı (Varsayılan)" },
  { value: "LIST", label: "Liste / Perakende Fiyatı" },
  { value: "COST", label: "Maliyet / Alış Fiyatı" },
] as const;

export interface ErpServicePreset {
  code: string;
  barcode: string;
  name: string;
  vatRate: number;
  unit: string;
  keywords: string[];
}

export const SERVICE_PRESETS: ErpServicePreset[] = [
  {
    code: "HIZ-KARGO",
    barcode: "1712314999548",
    name: "Kargo Hizmet Bedeli",
    vatRate: 20,
    unit: "Adet",
    keywords: ["kargo", "kargo bedeli", "kargo hizmet", "sevkiyat", "teslimat", "cargo"],
  },
  {
    code: "HIZ-NAKLIYE",
    barcode: "1712314999549",
    name: "Nakliye / Lojistik Hizmet Bedeli",
    vatRate: 20,
    unit: "Adet",
    keywords: ["nakliye", "lojistik", "taşıma", "tasima", "ambar"],
  },
  {
    code: "HIZ-PAKET",
    barcode: "1712314999550",
    name: "Paketleme & Özel Ambalaj Bedeli",
    vatRate: 20,
    unit: "Adet",
    keywords: ["paket", "ambalaj", "koli", "kutu", "paketleme"],
  },
  {
    code: "HIZ-KOMISYON",
    barcode: "1712314999551",
    name: "Hizmet / Vade Farkı / Komisyon Bedeli",
    vatRate: 20,
    unit: "Adet",
    keywords: ["hizmet", "vade farkı", "vade farki", "komisyon", "servis", "kur farkı"],
  },
];

export function matchServicePresets(query: string): ErpServicePreset[] {
  const q = query.trim().toLocaleLowerCase("tr-TR");
  if (!q) return [];
  return SERVICE_PRESETS.filter(
    (sp) =>
      sp.name.toLocaleLowerCase("tr-TR").includes(q) ||
      sp.code.toLocaleLowerCase("tr-TR").includes(q) ||
      sp.keywords.some((kw) => kw.includes(q) || q.includes(kw))
  );
}

export function buildServiceLineItem(
  name: string,
  opts?: { sku?: string; barcode?: string; vatRate?: number; unit?: string; currency?: string }
): ErpLineItem {
  return buildEmptyLineItem({
    tip: "H",
    stockBalance: 0,
    sku: opts?.sku || "",
    barcode: opts?.barcode || "",
    name,
    unit: opts?.unit || "Adet",
    vatRate: opts?.vatRate ?? 20,
    currency: opts?.currency || "TRY",
  });
}

export const PAYMENT_METHOD_GIB = [
  { value: "KREDIKARTI/BANKAKARTI", label: "Kredi Kartı / Banka Kartı" },
  { value: "EFT/HAVALE", label: "Havale / EFT" },
  { value: "ODEMEARACISI", label: "Ödeme Aracısı (PayTR / POS)" },
  { value: "KAPIDAODEME", label: "Kapıda Ödeme" },
  { value: "ACIK_HESAP", label: "Açık Hesap (Vadeli)" },
] as const;

export interface ErpLineItem {
  id: string;
  productId?: string;
  variantId?: string;
  tip: "S" | "H"; // S: Stok, H: Hizmet
  stockBalance: number;
  sku: string;
  barcode: string;
  name: string;
  description: string;
  note: string;
  quantity: number;
  unit: string;
  multiplier: number; // çarpan
  unitPriceNet: number; // KDV Hariç Birim Fiyat
  unitPriceVatIncluded: number; // KDV Dahil Birim Fiyat
  vatRate: number;
  discountRate: number; // Satır İskonto %
  currency: string;
  origin: string;
}

export interface ErpReferenceEntry {
  id: string;
  no: string;
  date: string;
}

export interface ErpAddressFields {
  useCustom: boolean;
  title: string;
  taxOffice: string;
  taxNo: string;
  firstName: string;
  lastName: string;
  city: string;
  district: string;
  town: string;
  neighborhood: string;
  mobile: string;
  phone: string;
  email: string;
  address: string;
  country: string;
  postalCode: string;
  receiverName: string;
  senderName: string;
}

export interface ErpDispatchFields {
  date: string;
  carrierTitle: string;
  carrierVkn: string;
  driverFirstName: string;
  driverLastName: string;
  driverTc: string;
  plate: string;
  trailerPlate: string;
  cargoCompany: string;
  campaignCode: string;
}

export interface ErpEInvoiceFields {
  scenario: string;
  invoiceType: string;
  sendType?: "ELEKTRONIK" | "KAGIT";
  seriesPrefix: string;
  invoiceNo: string;
  sendToIzibiz: boolean;
  paymentDate: string;
  paymentMethod: string;
  paymentAgent: string;
  carrierName: string;
  carrierVkn: string;
  sendDate: string;
  website: string;
}

export interface ErpCargoFields {
  company: string;
  deliveryType: string;
  packageSize: string;
  pickupType: string;
  payerType: string;
  desi: string;
  kg: string;
  cashOnDelivery: boolean;
  sendCargo: boolean;
}

export interface ErpCommFields {
  smsPhone: string;
  smsText: string;
  sendSms: boolean;
  autoSms: boolean;
  emailAddress: string;
  emailText: string;
  sendEArchiveMail: boolean;
  sendNormalMail: boolean;
}

export interface ErpDocumentSummary {
  grossSubTotal: number;
  lineDiscountTotal: number;
  netAfterLineDiscount: number;
  generalDiscountAmount: number;
  extraCostAmount: number;
  matrah: number;
  totalVat: number;
  payableTotal: number;
  payableTry: number;
  vatBreakdown: Array<{ rate: number; matrah: number; vat: number }>;
  unitBreakdown: Array<{ unit: string; quantity: number }>;
}

export interface ErpCatalogProduct {
  id: string;
  name: string;
  sku: string;
  barcode?: string | null;
  category?: string;
  stock: number;
  price: number;
  sale_price?: number;
  list_price?: number;
  cost: number;
  unit?: string;
  vatRate?: number;
  image?: string | null;
  attributes?: Record<string, any>;
}

export function round2(val: number): number {
  return Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;
}

export function round4(val: number): number {
  return Math.round((Number(val || 0) + Number.EPSILON) * 10000) / 10000;
}

export function inferProductVatRate(product: Partial<ErpCatalogProduct>): number {
  if (typeof product.vatRate === "number" && Number.isFinite(product.vatRate)) {
    return product.vatRate;
  }
  const attrVat = Number(product.attributes?.vatRate ?? product.attributes?.kdv ?? product.attributes?.taxRate);
  if (Number.isFinite(attrVat) && attrVat >= 0) return attrVat;
  const text = `${product.name || ""} ${product.category || ""}`;
  if (/kargo|sevkiyat|hizmet|ambalaj/i.test(text)) return 20;
  return 1; // Pekefe gıda ürünlerinde varsayılan KDV %1
}

export function inferProductUnit(product: Partial<ErpCatalogProduct>): string {
  const raw = String(product.unit || product.attributes?.unit || "").trim();
  if (!raw) return "Adet";
  const match = UNIT_OPTIONS.find((u) => u.code.toLowerCase() === raw.toLowerCase());
  return match ? match.code : "Adet";
}

export function calcLineAmounts(item: ErpLineItem) {
  const qty = Math.max(0, Number(item.quantity || 0)) * Math.max(0.0001, Number(item.multiplier || 1));
  const netUnit = Math.max(0, Number(item.unitPriceNet || 0));
  const gross = round2(qty * netUnit);
  const discRate = Math.min(100, Math.max(0, Number(item.discountRate || 0)));
  const discAmt = round2(gross * (discRate / 100));
  const netTotal = round2(gross - discAmt);
  const vatRate = Math.max(0, Number(item.vatRate || 0));
  const vatAmt = round2(netTotal * (vatRate / 100));
  const totalWithVat = round2(netTotal + vatAmt);
  return { gross, discAmt, netTotal, vatAmt, totalWithVat };
}

export function calcDocumentSummary(params: {
  items: ErpLineItem[];
  generalDiscountRate: number;
  generalDiscountNet: number;
  extraExpense: number;
  extraCostAmount: number;
  extraCostRate?: number;
  exchangeRate: number;
}): ErpDocumentSummary {
  let grossSubTotal = 0;
  let lineDiscountTotal = 0;

  const lineResults = params.items.map((item) => {
    const res = calcLineAmounts(item);
    grossSubTotal += res.gross;
    lineDiscountTotal += res.discAmt;
    return { item, res };
  });

  grossSubTotal = round2(grossSubTotal);
  lineDiscountTotal = round2(lineDiscountTotal);
  const netAfterLineDiscount = round2(grossSubTotal - lineDiscountTotal);

  const generalDiscountAmount =
    params.generalDiscountNet > 0
      ? Math.min(netAfterLineDiscount, round2(params.generalDiscountNet))
      : params.generalDiscountRate > 0
      ? round2(netAfterLineDiscount * (Math.min(100, Math.max(0, params.generalDiscountRate)) / 100))
      : 0;

  const discountRatio = netAfterLineDiscount > 0 ? (netAfterLineDiscount - generalDiscountAmount) / netAfterLineDiscount : 1;

  const vatBuckets = new Map<number, { matrah: number; vat: number }>();
  const unitBuckets = new Map<string, number>();

  for (const { item, res } of lineResults) {
    const adjMatrah = round2(res.netTotal * discountRatio);
    const adjVat = round2(adjMatrah * (Math.max(0, Number(item.vatRate || 0)) / 100));
    const rateKey = Number(item.vatRate || 0);
    const prevV = vatBuckets.get(rateKey) || { matrah: 0, vat: 0 };
    vatBuckets.set(rateKey, {
      matrah: round2(prevV.matrah + adjMatrah),
      vat: round2(prevV.vat + adjVat),
    });

    const unitKey = item.unit || "Adet";
    unitBuckets.set(unitKey, round4((unitBuckets.get(unitKey) || 0) + Number(item.quantity || 0)));
  }

  const rateCostAmount =
    params.extraCostRate && params.extraCostRate > 0
      ? round2(Math.max(0, netAfterLineDiscount - generalDiscountAmount) * (params.extraCostRate / 100))
      : 0;
  const extraCostAmount = round2(Number(params.extraExpense || 0) + Number(params.extraCostAmount || 0) + rateCostAmount);
  const matrah = round2(netAfterLineDiscount - generalDiscountAmount + extraCostAmount);
  const vatBreakdown = Array.from(vatBuckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([rate, vals]) => ({ rate, matrah: vals.matrah, vat: vals.vat }));

  const totalVat = round2(vatBreakdown.reduce((s, b) => s + b.vat, 0));
  const payableTotal = round2(matrah + totalVat);
  const payableTry = round2(payableTotal * Math.max(0.0001, Number(params.exchangeRate || 1)));
  const unitBreakdown = Array.from(unitBuckets.entries()).map(([unit, quantity]) => ({ unit, quantity }));

  return {
    grossSubTotal,
    lineDiscountTotal,
    netAfterLineDiscount,
    generalDiscountAmount,
    extraCostAmount,
    matrah,
    totalVat,
    payableTotal,
    payableTry,
    vatBreakdown,
    unitBreakdown,
  };
}

/**
 * Genel iskonto ve ek masraf/maliyeti satır düzeyine eşit/uyumlu şekilde yansıtarak
 * GİB ön izleme ve veritabanı fatura satırlarının belge genel toplamıyla tutarlı olmasını sağlar.
 */
export function buildReconciledDocumentLines(params: {
  items: ErpLineItem[];
  generalDiscountAmount: number;
  netAfterLineDiscount: number;
  extraCostAmount: number;
  currency: string;
}): ErpLineItem[] {
  const discountRatio =
    params.netAfterLineDiscount > 0 && params.generalDiscountAmount > 0
      ? Math.max(0, (params.netAfterLineDiscount - params.generalDiscountAmount) / params.netAfterLineDiscount)
      : 1;

  const adjusted = params.items.map((it) => {
    if (discountRatio >= 0.999999) return { ...it };
    const effectiveDiscPct = round4(
      Math.min(100, Math.max(0, (1 - (1 - (Number(it.discountRate || 0) / 100)) * discountRatio) * 100))
    );
    return {
      ...it,
      discountRate: effectiveDiscPct,
    };
  });

  if (params.extraCostAmount > 0) {
    adjusted.push(
      buildEmptyLineItem({
        tip: "H",
        name: "Ek Masraf / Maliyet Bedeli",
        quantity: 1,
        multiplier: 1,
        unit: "Adet",
        unitPriceNet: round2(params.extraCostAmount),
        unitPriceVatIncluded: round2(params.extraCostAmount),
        vatRate: 0,
        discountRate: 0,
        currency: params.currency,
      })
    );
  }

  return adjusted;
}

export function generateDocumentNo(prefix: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const rand = String(Math.floor(100000 + Math.random() * 900000));
  return `${prefix}${y}${m}${rand}`;
}

export function buildEmptyLineItem(overrides?: Partial<ErpLineItem>): ErpLineItem {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tip: "H",
    stockBalance: 0,
    sku: "",
    barcode: "",
    name: "",
    description: "",
    note: "",
    quantity: 1,
    unit: "Adet",
    multiplier: 1,
    unitPriceNet: 0,
    unitPriceVatIncluded: 0,
    vatRate: 1,
    discountRate: 0,
    currency: "TRY",
    origin: "Türkiye",
    ...overrides,
  };
}

export function productToLineItem(
  product: ErpCatalogProduct,
  priceGroup: "SALE" | "LIST" | "COST" = "SALE",
  currency = "TRY"
): ErpLineItem {
  const vatRate = inferProductVatRate(product);
  const rawList = Number(product.list_price || product.price || 0);
  const rawSale = Number(product.sale_price || product.price || 0);
  const rawCost = Number(product.cost || 0);
  const vatIncludedBase =
    priceGroup === "COST"
      ? rawCost > 0 ? rawCost : rawSale
      : priceGroup === "LIST"
      ? rawList > 0 ? rawList : rawSale
      : rawSale > 0 ? rawSale : rawList;

  const netPrice = round4(vatIncludedBase / (1 + vatRate / 100));

  return buildEmptyLineItem({
    productId: product.id,
    tip: "S",
    stockBalance: Number(product.stock || 0),
    sku: product.sku || "",
    barcode: product.barcode || product.attributes?.barcode || product.sku || "",
    name: product.name,
    unit: inferProductUnit(product),
    unitPriceNet: netPrice,
    unitPriceVatIncluded: round2(vatIncludedBase),
    vatRate,
    currency,
    origin: String(product.attributes?.origin || "İspir / Türkiye"),
  });
}

export function defaultAddressFromAccount(acc?: CurrentAccount | null): ErpAddressFields {
  const primary = acc?.adresler?.[0];
  return {
    useCustom: false,
    title: acc?.name || primary?.title || "",
    taxOffice: acc?.taxOffice || "",
    taxNo: acc?.taxNo || acc?.tckn || acc?.taxId || "",
    firstName: acc?.ad || primary?.firstName || "",
    lastName: acc?.soyad || primary?.lastName || "",
    city: primary?.city || "",
    district: primary?.district || "",
    town: primary?.town || "",
    neighborhood: primary?.neighborhood || "",
    mobile: primary?.mobile || acc?.phone || "",
    phone: primary?.phone || "",
    email: primary?.email || acc?.email || "",
    address: primary?.fullAddress || acc?.address || "",
    country: primary?.country || "TÜRKİYE",
    postalCode: primary?.postalCode || "",
    receiverName: acc?.yetkiliKisi || acc?.name || "",
    senderName: "PEKEFE İspir Yöresel Ürünler",
  };
}
