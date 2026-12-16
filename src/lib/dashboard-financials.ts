export interface CariLiquiditySummary {
  totalAR: number;
  totalAP: number;
}

const CUSTOMER_TYPES = ["MUSTERI", "MÜŞTERİ", "BAYI", "BAYİ", "B2B", "B2C", "CUSTOMER"];
const SUPPLIER_TYPES = ["TEDARIKCI", "TEDARİKÇİ", "SUPPLIER"];

/**
 * Computes Customer Receivables (AR) and Supplier Payables (AP) from Cari accounts.
 * Customer debt is positive (`balance > 0`); supplier debt in accounting ledgers is
 * negative (`balance < 0`, stored as `Math.abs(balance)`). `HER_IKISI` splits by sign.
 */
export function computeCariLiquidity(
  dbAccounts: Array<{ type?: string | null; balance?: any }>,
  localAccounts: Array<{ type?: string | null; balance?: any }> = []
): CariLiquiditySummary {
  const aggregateList = (rows: Array<{ type?: string | null; balance?: any }>): CariLiquiditySummary => {
    let totalAR = 0;
    let totalAP = 0;

    for (const acc of rows) {
      if (!acc) continue;
      const rawBal = acc.balance;
      const bal = typeof rawBal?.toNumber === "function" ? rawBal.toNumber() : Number(rawBal || 0);
      if (!Number.isFinite(bal) || bal === 0) continue;

      const t = String(acc.type || "").toUpperCase().trim();
      const isBoth = t.includes("HER_IKISI") || t.includes("HER_İKİSİ") || t === "BOTH";
      const isSupplier = !isBoth && SUPPLIER_TYPES.some((k) => t.includes(k));
      const isCustomer = !isBoth && !isSupplier && (t === "" || CUSTOMER_TYPES.some((k) => t.includes(k)));

      if (isBoth) {
        if (bal > 0) totalAR += bal;
        else totalAP += Math.abs(bal);
      } else if (isSupplier) {
        if (bal < 0) totalAP += Math.abs(bal);
      } else if (isCustomer) {
        if (bal > 0) totalAR += bal;
      }
    }

    return {
      totalAR: Math.round(totalAR * 100) / 100,
      totalAP: Math.round(totalAP * 100) / 100,
    };
  };

  if (Array.isArray(dbAccounts) && dbAccounts.length > 0) {
    return aggregateList(dbAccounts);
  }

  return aggregateList(localAccounts);
}

export const PENDING_SHIPPING_STATUSES = new Set([
  "Yeni",
  "Yeni Sipariş",
  "Onaylandı",
  "Bekliyor",
  "Hazırlanıyor",
  "Hazirlaniyor",
  "Kargoya Hazır",
  "Ödeme Bekliyor",
  "Ödeme Bekleniyor",
]);

export const PENDING_INVOICE_STATUSES = [
  "PENDING",
  "BEKLIYOR",
  "BEKLEMEDE",
  "Bekliyor",
  "Onay Bekliyor",
  "Draft",
  "TASLAK",
  "Sent",
  "Gönderildi",
  "Overdue",
  "UNPAID",
  "ODENMEDI",
];

/**
 * Resolves unit cost and computes COGS / net profit across orders,
 * supporting `productId__variantId` keys and variant-level costs.
 */
export function calculateOrdersNetProfit(
  orders: Array<{ total?: any; items?: any[] }>,
  products: Array<{
    id?: any;
    name?: string | null;
    cost?: any;
    price?: any;
    variants?: Array<{ id?: any; sku?: string | null; cost?: any; price?: any }>;
  }>,
  totalRevenue: number
): { totalProfit: number; profitMargin: number; hasRealCostData: boolean } {
  const productById = new Map<string, any>();
  const productByName = new Map<string, any>();
  for (const p of products || []) {
    if (!p) continue;
    productById.set(String(p.id), p);
    const cleanName = String(p.name || "").trim().toLowerCase();
    if (cleanName) productByName.set(cleanName, p);
  }

  let realCostItems = 0;
  let totalItemCount = 0;
  let computedCost = 0;

  for (const order of orders || []) {
    const orderTotal =
      typeof order.total?.toNumber === "function" ? order.total.toNumber() : Number(order.total || 0);

    if (Array.isArray(order.items) && order.items.length > 0) {
      let orderItemsRev = 0;
      let orderItemsCost = 0;

      for (const it of order.items) {
        const qty = Number(it.quantity || 1);
        const unitRev = Number(it.price ?? it.total ?? 0);
        const itemRev = unitRev * qty;
        orderItemsRev += itemRev;
        totalItemCount += 1;

        const rawId = String(it.productId || it.id || "").trim();
        const baseProductId = rawId.includes("__") ? rawId.split("__")[0] : rawId;
        const rawVariantId = String(
          it.variantId || (rawId.includes("__") ? rawId.split("__")[1] : "")
        ).trim();
        const rawItemName = String(it.name || it.productName || "")
          .replace(/\s*\[[^\]]+\]\s*$/, "")
          .trim()
          .toLowerCase();

        const matched =
          productById.get(baseProductId) ||
          productById.get(rawId) ||
          productByName.get(rawItemName) ||
          productByName.get(String(it.name || it.productName || "").trim().toLowerCase());

        let resolvedUnitCost = 0;
        if (matched) {
          const matchedVariant =
            rawVariantId && Array.isArray(matched.variants)
              ? matched.variants.find((v: any) => String(v.id) === rawVariantId)
              : null;

          const varCost =
            matchedVariant?.cost !== undefined && matchedVariant?.cost !== null
              ? Number(typeof matchedVariant.cost?.toNumber === "function" ? matchedVariant.cost.toNumber() : matchedVariant.cost)
              : 0;
          const baseCost =
            typeof matched.cost?.toNumber === "function" ? matched.cost.toNumber() : Number(matched.cost || 0);
          const basePrice =
            typeof matched.price?.toNumber === "function" ? matched.price.toNumber() : Number(matched.price || 0);

          if (varCost > 0) {
            resolvedUnitCost = varCost;
          } else if (baseCost > 0) {
            if (matchedVariant && basePrice > 0 && unitRev > 0) {
              resolvedUnitCost = baseCost * (unitRev / basePrice);
            } else {
              resolvedUnitCost = baseCost;
            }
          }
        }

        if (resolvedUnitCost > 0) {
          orderItemsCost += resolvedUnitCost * qty;
          realCostItems += 1;
        } else {
          orderItemsCost += itemRev * 0.55;
        }
      }

      computedCost += orderItemsRev > 0 ? orderItemsCost : orderTotal * 0.55;
    } else {
      computedCost += orderTotal * 0.55;
    }
  }

  const hasRealCostData = totalItemCount > 0 && realCostItems > 0;
  const totalProfit = Math.max(0, totalRevenue - computedCost);
  const profitMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;

  return {
    totalProfit: Math.round(totalProfit),
    profitMargin,
    hasRealCostData,
  };
}
