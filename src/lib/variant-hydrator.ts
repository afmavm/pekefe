import { prisma, withTimeout } from "@/lib/prisma";
import { readLocalProducts } from "@/lib/jsonProductDb";

const IGNORED_VARIANT_ATTR_KEYS = new Set([
  "price",
  "oldprice",
  "saleprice",
  "listprice",
  "b2bprice",
  "cost",
  "stock",
  "sku",
  "barcode",
  "image",
  "images",
  "id",
  "active",
  "isactive",
  "sortorder",
]);

function normalizeText(str: string): string {
  return String(str || "")
    .toLocaleLowerCase("tr-TR")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function formatVariantLabel(variant: any): string {
  if (!variant || typeof variant !== "object") return "";

  const direct =
    variant.label ||
    variant.variantLabel ||
    variant.name ||
    "";
  if (direct && String(direct).trim()) return String(direct).trim();

  let attrs: any = variant.attributes;
  if (typeof attrs === "string") {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = {};
    }
  }
  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    // Storefront ile birebir uyumlu: önce size · color (örn. "850g Cam Kavanoz · Beyaz Dut", "500 Gr · Cevizli")
    const size = String(attrs.size || "").trim();
    const color = String(attrs.color || "").trim();
    if (size && color && size !== color) return `${size} · ${color}`;
    if (size) return size;
    if (color) return color;
    if (attrs.name && String(attrs.name).trim()) return String(attrs.name).trim();

    const parts: string[] = [];
    for (const [k, v] of Object.entries(attrs)) {
      if (IGNORED_VARIANT_ATTR_KEYS.has(k.toLowerCase())) continue;
      if (v === null || v === undefined || typeof v === "object" || typeof v === "boolean") continue;
      const s = String(v).trim();
      if (s) parts.push(s);
    }
    if (parts.length > 0) return parts.join(" · ");
  }

  const fallback = [variant.weight || variant.gramaj, variant.option1 || variant.value, variant.option2]
    .filter(Boolean)
    .join(" · ");
  return fallback.trim();
}

function getCandidateVariantPrices(variant: any, product: any): number[] {
  const prices = new Set<number>();
  let attrs: any = variant?.attributes;
  if (typeof attrs === "string") {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = {};
    }
  }
  const rawBase = Number(variant?.price ?? attrs?.price ?? 0);
  const rawSale = Number(variant?.salePrice ?? attrs?.salePrice ?? 0);
  const rawB2b = Number(variant?.b2bPrice ?? attrs?.b2bPrice ?? 0);

  if (rawBase > 0) prices.add(rawBase);
  if (rawSale > 0) prices.add(rawSale);
  if (rawB2b > 0) prices.add(rawB2b);

  // Eğer üründe aktif kampanya / indirim oranı varsa varyantın indirimli fiyatını da adaylara ekle
  const pList = Number(product?.list_price ?? product?.oldPrice ?? product?.price ?? 0);
  const pSale = Number(product?.sale_price ?? product?.price ?? 0);
  if (rawBase > 0 && pList > 0 && pSale > 0 && pSale < pList) {
    const ratio = pSale / pList;
    prices.add(Math.round(rawBase * ratio * 100) / 100);
    prices.add(Math.round(rawBase * ratio));
  }

  return Array.from(prices);
}

export async function loadCatalogProductsForHydration(): Promise<any[]> {
  let dbProducts: any[] = [];
  try {
    dbProducts = await withTimeout(
      prisma.product.findMany({
        select: {
          id: true,
          name: true,
          sku: true,
          price: true,
          oldPrice: true,
          sale_price: true,
          list_price: true,
          attributes: true,
          variants: {
            select: {
              id: true,
              sku: true,
              price: true,
              attributes: true,
            },
          },
        },
      }),
      5000,
      []
    );
  } catch (err) {
    console.warn("[variant-hydrator] Prisma product load failed:", err);
    dbProducts = [];
  }

  const localProducts = readLocalProducts();
  if (dbProducts.length === 0) return localProducts;
  if (localProducts.length === 0) return dbProducts;

  const byId = new Map<string, any>();
  for (const lp of localProducts) byId.set(String(lp.id), lp);
  for (const dp of dbProducts) byId.set(String(dp.id), dp);
  return Array.from(byId.values());
}

export function resolveVariantLabelForItem(item: any, catalogProducts: any[]): string {
  const existing = String(item?.variantLabel || item?.measure || item?.weight || "").trim();
  if (existing && !/^standart paket$/i.test(existing) && !/^adet$/i.test(existing)) {
    return existing;
  }

  if (!Array.isArray(catalogProducts) || catalogProducts.length === 0) return "";

  const itemId = String(item?.productId || item?.id || "").trim();
  const itemVariantId = String(item?.variantId || "").trim();
  const itemSku = String(item?.sku || "").trim();
  const itemPrice = Number(item?.price ?? item?.unitPrice ?? 0);
  const itemNameNorm = normalizeText(item?.name || "");

  const product = catalogProducts.find((p: any) => {
    if (itemId && String(p.id) === itemId) return true;
    if (itemSku && p.sku && String(p.sku) === itemSku) return true;
    if (itemVariantId && Array.isArray(p.variants) && p.variants.some((v: any) => String(v.id) === itemVariantId)) {
      return true;
    }
    if (itemNameNorm) {
      const pNorm = normalizeText(p.name || "");
      if (pNorm && (pNorm === itemNameNorm || pNorm.includes(itemNameNorm) || itemNameNorm.includes(pNorm))) {
        return true;
      }
    }
    return false;
  });

  if (!product) return "";

  let pAttrs: any = product.attributes;
  if (typeof pAttrs === "string") {
    try {
      pAttrs = JSON.parse(pAttrs);
    } catch {
      pAttrs = {};
    }
  }

  const variants =
    Array.isArray(product.variants) && product.variants.length > 0
      ? product.variants
      : Array.isArray(pAttrs?.variants) && pAttrs.variants.length > 0
        ? pAttrs.variants
        : [];

  if (variants.length > 0) {
    // 1. Exact variantId or variant SKU match
    let matched = variants.find(
      (v: any) =>
        (itemVariantId && String(v.id) === itemVariantId) ||
        (itemSku && v.sku && String(v.sku) === itemSku)
    );

    // 2. Price match (exact or within ₺2 tolerance, including discounted variant prices)
    if (!matched && itemPrice > 0) {
      let bestDiff = Infinity;
      for (const v of variants) {
        const candidates = getCandidateVariantPrices(v, product);
        for (const cp of candidates) {
          const diff = Math.abs(cp - itemPrice);
          if (diff <= 2 && diff < bestDiff) {
            bestDiff = diff;
            matched = v;
          }
        }
      }
    }

    // 3. Single-variant product fallback
    if (!matched && variants.length === 1) {
      matched = variants[0];
    }

    if (matched) {
      const lbl = formatVariantLabel(matched);
      if (lbl) return lbl;
    }
  }

  const attrFallback =
    pAttrs?.specsWeight ||
    pAttrs?.weight ||
    pAttrs?.gramaj ||
    pAttrs?.olcu ||
    pAttrs?.agirlik ||
    "";

  return attrFallback ? String(attrFallback).trim() : "";
}

export function hydrateItemsWithCatalog(items: any[], catalogProducts: any[]): any[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  return items.map((it: any) => {
    if (!it || typeof it !== "object") return it;
    const resolved = resolveVariantLabelForItem(it, catalogProducts);
    if (!resolved) return it;
    return {
      ...it,
      variantLabel: resolved,
    };
  });
}
