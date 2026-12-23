export interface ClientParsedItem {
  name: string;
  measure: string;
  quantity: number;
  price: number;
  grossUnit?: number;
  taxRate: number;
  sku?: string;
  variantId?: string;
  isShipping?: boolean;
}

export function extractMeasureFromName(
  rawName: string,
  explicitMeasure?: string
): { cleanName: string; measure: string } {
  const trimmedExplicit = String(explicitMeasure || "").trim();
  if (trimmedExplicit) {
    const escaped = trimmedExplicit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const cleaned = rawName.replace(new RegExp(`\\s*[\\[\\(]${escaped}[\\]\\)]`, "i"), "").trim();
    return { cleanName: cleaned || rawName, measure: trimmedExplicit };
  }
  const bracketMatch = rawName.match(/\[([^\]]*(?:gr|g|kg|ml|lt|l|adet|paket|kavanoz|koli)[^\]]*)\]/i);
  if (bracketMatch) {
    return {
      cleanName: rawName.replace(bracketMatch[0], "").replace(/\s{2,}/g, " ").trim(),
      measure: bracketMatch[1].trim(),
    };
  }
  const inlineMatch = rawName.match(/\b(\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt))\b/i);
  if (inlineMatch) {
    return { cleanName: rawName.trim(), measure: inlineMatch[1].trim() };
  }
  return { cleanName: rawName.trim(), measure: "Standart Paket" };
}

export function parseOrderSummaryClient(
  summaryText: string,
  orderTotal?: number,
  rawItems?: any[],
  shippingFee?: number,
  cargoCompany?: string
): ClientParsedItem[] {
  const safeShipping = Math.max(0, Number(shippingFee || 0));
  const appendShippingLine = (list: ClientParsedItem[]) => {
    if (safeShipping > 0 && !list.some((x) => x.isShipping || /kargo|sevkiyat/i.test(x.name))) {
      const netShip = Math.round((safeShipping / 1.2) * 100) / 100;
      list.push({
        name: cargoCompany ? `Kargo / Sevkiyat Bedeli (${cargoCompany})` : "Kargo / Sevkiyat Bedeli",
        measure: "Hizmet",
        quantity: 1,
        price: netShip,
        grossUnit: safeShipping,
        taxRate: 20,
        isShipping: true,
      });
    }
    return list;
  };

  if (Array.isArray(rawItems) && rawItems.length > 0) {
    const mapped: ClientParsedItem[] = rawItems
      .filter((it) => it && (it.name || it.productName))
      .map((it) => {
        const quantity = Math.max(1, Number(it.quantity || 1));
        const rawName = String(it.name || it.productName || "PEKEFE Ürün").trim();
        const isCargo = /kargo|sevkiyat|hizmet/i.test(rawName);
        const taxRate = Number(it.vatRate ?? it.taxRate ?? (isCargo ? 20 : 1));
        const grossUnit = Number(it.price ?? it.unitPrice ?? 0);
        const netUnit = grossUnit > 0 ? Math.round((grossUnit / (1 + taxRate / 100)) * 100) / 100 : 0;
        const explicitMeasure = String(it.variantLabel || it.weight || it.unit || "").trim();
        const { cleanName, measure } = extractMeasureFromName(rawName, explicitMeasure);
        return {
          name: cleanName,
          measure,
          quantity,
          price: netUnit,
          grossUnit,
          taxRate,
          sku: it.sku ? String(it.sku) : undefined,
          variantId: it.variantId ? String(it.variantId) : undefined,
          isShipping: isCargo,
        };
      });
    if (mapped.length > 0 && mapped.some((m) => m.price > 0)) {
      return appendShippingLine(mapped);
    }
  }

  if (!summaryText) return appendShippingLine([]);

  const cleanSummary = summaryText.replace(/^\[[^\]]+\]\s*/, "");
  let processedSummary = cleanSummary;
  const platformMatch = cleanSummary.match(/^(?:\d+\s*-\s*)(.*)/);
  if (platformMatch) processedSummary = platformMatch[1];

  const parts = processedSummary.split(/,\s*/);
  const items: ClientParsedItem[] = [];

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

    const { cleanName, measure } = extractMeasureFromName(name);
    const isCargo = /kargo|sevkiyat|hizmet/i.test(cleanName);
    items.push({
      name: cleanName,
      measure,
      quantity,
      price: 100,
      taxRate: isCargo ? 20 : 1,
      isShipping: isCargo,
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

  return appendShippingLine(items);
}

export function calculateTaxBreakdownClient(
  items: Array<{ price: number; grossUnit?: number; quantity: number; taxRate?: number; isShipping?: boolean }>,
  orderAmount?: number
) {
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const subtotal = r2(items.reduce((s, it) => s + r2(it.price * it.quantity), 0));

  const calcRateVat = (filterFn: (rate: number) => boolean) => {
    const group = items.filter((it) => filterFn(it.taxRate ?? (it.isShipping ? 20 : 1)));
    if (group.length === 0) return 0;
    const groupNet = r2(group.reduce((s, it) => s + r2(it.price * it.quantity), 0));
    const hasGross = group.every((it) => typeof it.grossUnit === "number" && it.grossUnit > 0);
    if (hasGross) {
      const groupGross = r2(group.reduce((s, it) => s + r2((it.grossUnit || 0) * it.quantity), 0));
      return r2(Math.max(0, groupGross - groupNet));
    }
    return r2(group.reduce((s, it) => s + (r2(it.price * it.quantity) * (it.taxRate ?? 1)) / 100, 0));
  };

  let vat1 = calcRateVat((r) => r === 1);
  let vat20 = calcRateVat((r) => r === 20);
  let vatOther = calcRateVat((r) => r !== 1 && r !== 20);
  let totalVat = r2(vat1 + vat20 + vatOther);
  const grandTotal = orderAmount && orderAmount > 0 ? r2(orderAmount) : r2(subtotal + totalVat);

  const drift = r2(grandTotal - r2(subtotal + totalVat));
  if (Math.abs(drift) > 0 && Math.abs(drift) <= 0.05) {
    if (vat1 > 0) {
      vat1 = r2(vat1 + drift);
    } else if (vatOther > 0) {
      vatOther = r2(vatOther + drift);
    } else if (vat20 > 0) {
      vat20 = r2(vat20 + drift);
    }
    totalVat = r2(vat1 + vat20 + vatOther);
  }

  return { subtotal, vat1, vat20, vatOther, totalVat, grandTotal };
}

export function calculateLogisticDetailsClient(
  summaryText: string,
  parsedItems?: Array<{ name: string; measure?: string; quantity: number; isShipping?: boolean }>,
  rawItems?: any[]
) {
  const sourceItems =
    parsedItems && parsedItems.length > 0
      ? parsedItems.filter((i) => !i.isShipping)
      : parseOrderSummaryClient(summaryText, undefined, rawItems).filter((i) => !i.isShipping);

  if (!sourceItems || sourceItems.length === 0) {
    return { koli: 1, netWeight: 0.5, weight: 1.0, desi: 1.0, totalPieces: 1 };
  }

  let totalNetWeight = 0;
  let totalWeight = 0;
  let totalVolumeDesi = 0;
  let totalPieces = 0;

  for (const item of sourceItems) {
    const q = item.quantity || 1;
    totalPieces += q;
    const combined = `${item.name || ""} ${item.measure || ""}`.toLowerCase();
    const isGlassJar = /cam|kavanoz|şişe|sise|pekmez|bal|reçel|recel/.test(combined);

    const kgMatch = combined.match(/(\d+(?:[.,]\d+)?)\s*kg\b/i);
    const grMatch = combined.match(/(\d+(?:[.,]\d+)?)\s*(?:gr|gram|g)\b/i);
    const ltMatch = combined.match(/(\d+(?:[.,]\d+)?)\s*(?:lt|litre)\b/i);
    const mlMatch = combined.match(/(\d+)\s*ml\b/i);

    let netKg = 0.6;
    if (kgMatch) {
      netKg = parseFloat(kgMatch[1].replace(",", "."));
    } else if (grMatch) {
      netKg = parseFloat(grMatch[1].replace(",", ".")) / 1000;
    } else if (ltMatch) {
      netKg = parseFloat(ltMatch[1].replace(",", ".")) * 1.15;
    } else if (mlMatch) {
      netKg = (parseInt(mlMatch[1], 10) / 1000) * 1.15;
    } else if (combined.includes("pekmez") || combined.includes("bal")) {
      netKg = 0.85;
    } else if (combined.includes("pestil") || combined.includes("köme") || combined.includes("kome")) {
      netKg = 0.5;
    }

    const tareKg = isGlassJar ? (netKg >= 2 ? 0.45 : 0.3) : netKg >= 2 ? 0.2 : 0.08;
    const itemWeight = netKg + tareKg;
    const itemDesi = isGlassJar ? Math.max(0.6, itemWeight * 1.05) : Math.max(0.4, itemWeight * 0.9);

    totalNetWeight += netKg * q;
    totalWeight += itemWeight * q;
    totalVolumeDesi += itemDesi * q;
  }

  totalWeight += 0.25;
  const effectiveDesi = Math.max(totalVolumeDesi, totalWeight);
  const koli =
    effectiveDesi > 15 || totalWeight > 20
      ? Math.ceil(Math.max(effectiveDesi / 15, totalWeight / 20))
      : 1;

  return {
    koli,
    netWeight: Math.max(0.1, Math.round(totalNetWeight * 100) / 100),
    weight: Math.max(0.5, Math.round(totalWeight * 10) / 10),
    desi: Math.max(0.5, Math.round(effectiveDesi * 10) / 10),
    totalPieces: Math.max(1, totalPieces),
  };
}

export function normalizeTrStatus(status?: string) {
  if (!status) return "";
  return String(status)
    .replace(/İ/g, "i")
    .replace(/I/g, "ı")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function isCancelledStatus(status?: string) {
  const s = normalizeTrStatus(status);
  return s.includes("iptal") || s.includes("cancel");
}

export function isReturnedStatus(status?: string) {
  const s = normalizeTrStatus(status);
  return s.includes("iade") || s.includes("refund");
}

export function getStatusBadgeStyle(status: string) {
  const norm = normalizeTrStatus(status);
  if (norm.includes("odeme bekliyor") || norm.includes("odeme bekleniyor")) {
    return {
      bg: "bg-amber-50",
      text: "text-amber-700",
      border: "border-amber-200",
      dot: "bg-amber-500 animate-pulse",
    };
  }
  if (norm.includes("odeme onaylandi") || norm.includes("onay bekliyor")) {
    return {
      bg: "bg-teal-50",
      text: "text-teal-700",
      border: "border-teal-200",
      dot: "bg-teal-500",
    };
  }
  if (norm === "yeni" || norm.includes("yeni")) {
    return {
      bg: "bg-sky-50",
      text: "text-sky-700",
      border: "border-sky-200",
      dot: "bg-sky-500 animate-pulse",
    };
  }
  if (norm.includes("hazirlaniyor") || norm.includes("paketlendi") || norm.includes("faturalandi") || norm.includes("sevk")) {
    return {
      bg: "bg-orange-50",
      text: "text-orange-700",
      border: "border-orange-200",
      dot: "bg-orange-500",
    };
  }
  if (norm.includes("kargoland") || norm.includes("kargoya") || norm.includes("etiket")) {
    return {
      bg: "bg-indigo-50",
      text: "text-indigo-700",
      border: "border-indigo-200",
      dot: "bg-indigo-500",
    };
  }
  if (norm.includes("teslim") || norm.includes("tamamland")) {
    return {
      bg: "bg-emerald-50",
      text: "text-emerald-700",
      border: "border-emerald-200",
      dot: "bg-emerald-500",
    };
  }
  if (norm.includes("iade")) {
    return {
      bg: "bg-purple-50",
      text: "text-purple-700",
      border: "border-purple-200",
      dot: "bg-purple-500",
    };
  }
  if (norm.includes("iptal")) {
    return {
      bg: "bg-rose-50",
      text: "text-rose-700",
      border: "border-rose-200",
      dot: "bg-rose-500",
    };
  }
  return {
    bg: "bg-slate-50",
    text: "text-slate-700",
    border: "border-slate-200",
    dot: "bg-slate-400",
  };
}
