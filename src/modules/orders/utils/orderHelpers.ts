export interface ParsedOrderLineItem {
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  weight?: string;
  measure?: string;
  sku?: string;
  variantId?: string;
  isShipping?: boolean;
  vatRate?: number;
}

export interface MixedTaxBreakdown {
  gross: number;
  net: number;
  taxAmount: number;
  foodGross: number;
  foodNet: number;
  foodTax: number;
  shippingGross: number;
  shippingNet: number;
  shippingTax: number;
  effectiveVatRate: number;
}

/**
 * HTML çıktılarında (fiş, irsaliye, kargo etiketi, toplama listesi)
 * Stored-XSS veya HTML yapısının bozulmasını önlemek için metin kaçışı yapar.
 */
export function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * jsPDF Helvetica fontu gibi UTF-8 desteklemeyen bağlamlar için Türkçe -> ASCII dönüştürücü.
 */
export function trToEng(text: unknown): string {
  if (text === null || text === undefined) return "";
  return String(text)
    .replace(/ğ/g, "g")
    .replace(/Ğ/g, "G")
    .replace(/ü/g, "u")
    .replace(/Ü/g, "U")
    .replace(/ş/g, "s")
    .replace(/Ş/g, "S")
    .replace(/ı/g, "i")
    .replace(/İ/g, "I")
    .replace(/ö/g, "o")
    .replace(/Ö/g, "O")
    .replace(/ç/g, "c")
    .replace(/Ç/g, "C")
    .replace(/₺/g, "TL ");
}

const CARRIER_KEYWORDS = [
  "yurtiçi",
  "yurtici",
  "sürat",
  "surat",
  "aras",
  "mng",
  "dhl",
  "ptt",
  "ups",
  "kolay gelsin",
  "hepsijet",
  "kargoist",
  "kargo",
  "sendeo",
  "scotty",
];

const CHANNEL_KEYWORDS = [
  "trendyol",
  "hepsiburada",
  "n11",
  "çiçeksepeti",
  "ciceksepeti",
  "amazon",
  "pazarama",
  "pttavm",
  "b2b",
  "b2c",
  "whatsapp",
];

export function isCarrierBracketToken(token: string): boolean {
  const lower = String(token || "").toLocaleLowerCase("tr-TR").trim();
  if (!lower) return false;
  if (CHANNEL_KEYWORDS.some((kw) => lower === kw || lower.includes(kw))) return false;
  return CARRIER_KEYWORDS.some((kw) => lower.includes(kw));
}

/**
 * Sipariş özetinin başındaki `[Etiket | Kod]` alanını kargo firması, takip kodu
 * ve satış kanalı olarak güvenli şekilde ayırır.
 */
export function extractCarrierAndChannel(
  summary?: string | null,
  explicitCargo?: string | null,
  explicitTracking?: string | null,
  orderType?: string | null
): {
  carrier: string;
  trackingNo: string;
  channelLabel: string;
  cleanSummary: string;
} {
  const raw = String(summary || "").trim();
  let carrier = String(explicitCargo || "").trim();
  let trackingNo = String(explicitTracking || "").trim();
  let channelLabel = orderType === "B2B" ? "B2B Kurumsal Bayi" : "Web Perakende (B2C)";
  let cleanSummary = raw;

  const bracketMatch = raw.match(/^\[([^\]|]+)(?:\s*\|\s*([^\]]+))?\]\s*/);
  if (bracketMatch) {
    const firstToken = bracketMatch[1]?.trim() || "";
    const secondToken = bracketMatch[2]?.trim() || "";
    cleanSummary = raw.slice(bracketMatch[0].length).trim();

    if (secondToken || isCarrierBracketToken(firstToken)) {
      if (!carrier && firstToken) carrier = firstToken;
      if (!trackingNo && secondToken) trackingNo = secondToken;
    } else if (firstToken) {
      channelLabel = `${firstToken} Siparişi`;
    }
  }

  return {
    carrier: carrier || "Sürat Kargo",
    trackingNo,
    channelLabel,
    cleanSummary,
  };
}

/**
 * Kalem bazlı karma KDV hesaplayıcısı:
 * - Gıda ürünleri varsayılan %1 KDV (özel vatRate tanımlıysa onu kullanır)
 * - Kargo hizmeti %20 KDV
 */
export function calculateMixedTaxBreakdown(
  items: Array<{ totalPrice?: number; unitPrice?: number; quantity?: number; isShipping?: boolean; vatRate?: number; name?: string }>,
  fallbackTotal = 0
): MixedTaxBreakdown {
  if (!Array.isArray(items) || items.length === 0) {
    const gross = Math.max(0, Number(fallbackTotal || 0));
    const net = gross / 1.01;
    const taxAmount = gross - net;
    return {
      gross: Number(gross.toFixed(2)),
      net: Number(net.toFixed(2)),
      taxAmount: Number(taxAmount.toFixed(2)),
      foodGross: Number(gross.toFixed(2)),
      foodNet: Number(net.toFixed(2)),
      foodTax: Number(taxAmount.toFixed(2)),
      shippingGross: 0,
      shippingNet: 0,
      shippingTax: 0,
      effectiveVatRate: gross > 0 ? Number(((taxAmount / net) * 100).toFixed(2)) : 1,
    };
  }

  let foodGross = 0;
  let foodNet = 0;
  let shippingGross = 0;
  let shippingNet = 0;

  for (const item of items) {
    const lineGross = Number(
      item.totalPrice ?? Number(item.unitPrice || 0) * Number(item.quantity || 1)
    );
    if (!Number.isFinite(lineGross) || lineGross <= 0) continue;

    const isShip =
      Boolean(item.isShipping) ||
      /kargo\s*(bedeli|ücreti|hizmeti)?/i.test(String(item.name || ""));
    const rate =
      typeof item.vatRate === "number" && item.vatRate >= 0
        ? item.vatRate
        : isShip
          ? 20
          : 1;

    const divisor = 1 + rate / 100;
    const lineNet = lineGross / divisor;

    if (isShip) {
      shippingGross += lineGross;
      shippingNet += lineNet;
    } else {
      foodGross += lineGross;
      foodNet += lineNet;
    }
  }

  const gross = foodGross + shippingGross;
  const net = foodNet + shippingNet;
  const foodTax = foodGross - foodNet;
  const shippingTax = shippingGross - shippingNet;
  const taxAmount = gross - net;

  return {
    gross: Number(gross.toFixed(2)),
    net: Number(net.toFixed(2)),
    taxAmount: Number(taxAmount.toFixed(2)),
    foodGross: Number(foodGross.toFixed(2)),
    foodNet: Number(foodNet.toFixed(2)),
    foodTax: Number(foodTax.toFixed(2)),
    shippingGross: Number(shippingGross.toFixed(2)),
    shippingNet: Number(shippingNet.toFixed(2)),
    shippingTax: Number(shippingTax.toFixed(2)),
    effectiveVatRate: net > 0 ? Number(((taxAmount / net) * 100).toFixed(2)) : 1,
  };
}

/**
 * Türkçe `DD.MM.YYYY HH:mm` ve ISO tarih metinlerini güvenli biçimde Date'e çevirir.
 */
export function parseOrderDateSafe(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const trimmed = String(dateStr).trim();
  const trMatch = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})(?:[\s,-]+(\d{2}):(\d{2}))?/);
  if (trMatch) {
    const [, dd, mm, yyyy, hh = "00", min = "00"] = trMatch;
    const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min));
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(trimmed);
  return isNaN(d.getTime()) ? null : d;
}

export function formatOrderDateTr(dateStr?: string | null): string {
  const trimmed = String(dateStr || "").trim();
  const trMatch = trimmed.match(/^(\d{2}\.\d{2}\.\d{4})(?:[\s,-]+(\d{2}:\d{2}))?/);
  if (trMatch) {
    return trMatch[2] ? `${trMatch[1]} - ${trMatch[2]}` : trMatch[1];
  }
  const d = parseOrderDateSafe(trimmed);
  if (!d) return new Date().toLocaleDateString("tr-TR");
  return `${d.toLocaleDateString("tr-TR")} - ${d.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export function buildParsedItemKey(item: {
  sku?: string;
  variantId?: string;
  name?: string;
  measure?: string;
  weight?: string;
}, idx?: number): string {
  const base =
    item.sku ||
    item.variantId ||
    `${String(item.name || "item").trim()}__${String(item.measure || item.weight || "std").trim()}`;
  return idx !== undefined ? `${base}::${idx}` : base;
}

export const ORDER_STATUS_OPTIONS = [
  "Ödeme Bekliyor",
  "Yeni",
  "Ödeme Onaylandı",
  "Onay Bekliyor",
  "Hazırlanıyor",
  "Paketlendi",
  "Faturalandı",
  "Kargolandı",
  "Teslim Edildi",
  "Tamamlandı",
  "Kısmi İade",
  "İade Talebi",
  "İade Tamamlandı",
  "İptal Edildi",
] as const;

export interface KanbanLaneConfig {
  key: string;
  title: string;
  targetStatus: string;
  accentClass: string;
  badgeClass: string;
  statuses: string[];
}

export const KANBAN_LANES: KanbanLaneConfig[] = [
  {
    key: "intake",
    title: "Ödeme & Yeni Sipariş",
    targetStatus: "Yeni",
    accentClass: "border-t-sky-500",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    statuses: ["Ödeme Bekliyor", "Ödeme Bekleniyor", "Ödeme Onaylandı", "Onay Bekliyor", "Yeni"],
  },
  {
    key: "prep",
    title: "Hazırlanıyor & Paketleme",
    targetStatus: "Hazırlanıyor",
    accentClass: "border-t-amber-500",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    statuses: ["Hazırlanıyor", "Paketlendi", "Faturalandı", "Sevk Hazır"],
  },
  {
    key: "shipped",
    title: "Kargoda",
    targetStatus: "Kargolandı",
    accentClass: "border-t-indigo-500",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    statuses: ["Kargolandı", "Kargoya Verildi", "Kargo Etiketi Oluşturuldu"],
  },
  {
    key: "done",
    title: "Teslim Edildi",
    targetStatus: "Teslim Edildi",
    accentClass: "border-t-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    statuses: ["Teslim Edildi", "Tamamlandı"],
  },
  {
    key: "rma_cancel",
    title: "İade & İptal",
    targetStatus: "İptal Edildi",
    accentClass: "border-t-rose-500",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    statuses: ["Kısmi İade", "İade Talebi", "İade Tamamlandı", "İade Edildi", "İptal Edildi", "İptal", "İptal / İade Edildi"],
  },
];
