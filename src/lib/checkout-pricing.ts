import fs from "fs";
import path from "path";
import { prisma, withTimeout } from "@/lib/prisma";
import { readLocalProducts } from "@/lib/jsonProductDb";
import { DEFAULT_BUNDLE_DEFINITIONS } from "@/lib/default-bundles";
import {
  isEligibleB2BUser,
  resolveB2BBasePrice,
  resolveWebRetailPrice,
  parseProductAttributes,
} from "@/lib/pricing-resolver";
import { PriceCalculator } from "@/modules/catalog/server/price-calculator";
import { calculateCartDiscounts, type CartDiscountSettings } from "@/modules/orders/server/discount-calculator";
import {
  calculateShippingSummary,
  parseActiveShippingCarriers,
  type ShippingCarrierConfig,
} from "@/lib/shipping-calculator";

export interface CheckoutCartInputItem {
  id: string | number;
  productId?: string | number | null;
  variantId?: string | number | null;
  variantLabel?: string | null;
  sku?: string | null;
  name?: string | null;
  price?: number | string | null;
  quantity: number | string;
  bundleId?: string | null;
  bundleTitle?: string | null;
  tastingBoxSize?: number | null;
  weight?: number | string | null;
  kg?: number | string | null;
  gram?: number | string | null;
  image?: string | null;
  img?: string | null;
}

export interface PricedCheckoutItem {
  id: string;
  productId: string;
  variantId?: string;
  variantLabel?: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  regularUnitPrice: number;
  bundleId?: string;
  tastingBoxSize?: 4 | 6;
  discountReason?: string;
  cartDiscountRate: number;
  weight?: number | string;
  kg?: number | string;
  gram?: number | string;
  image?: string;
}

export interface PriceAdjustmentNotice {
  id: string;
  name: string;
  oldPrice: number;
  newPrice: number;
}

export interface CheckoutPricingResult {
  ok: boolean;
  status: number;
  error?: string;
  couponWarning?: string;
  items: PricedCheckoutItem[];
  itemsSubtotal: number;
  itemDiscountTotal: number;
  cartDiscount: number;
  cartDiscountApplied: boolean;
  couponDiscount: number;
  isCouponFreeShipping: boolean;
  bankTransferDiscount: number;
  bankTransferDiscountRate: number;
  codFee: number;
  shippingFee: number;
  carrierBaseFee: number;
  carrierName: string;
  isFreeShipping: boolean;
  isReceiverPay: boolean;
  freeThreshold: number;
  totalDesi: number;
  totalWeightKg: number;
  grandTotal: number;
  priceAdjustments: PriceAdjustmentNotice[];
  discountSettings: CartDiscountSettings;
  consumedCouponId: string | null;
  consumedCampaignId: string | null;
  isB2BUser: boolean;
  customerAccount: any | null;
}

function readLocalSettingsFallback(): Record<string, any> | null {
  try {
    const p = path.join(process.cwd(), "public", "data", "cms_settings_fallback.json");
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, "utf-8"));
    }
  } catch {}
  return null;
}

function readLocalBundlesFallback(): any[] {
  try {
    const p = path.join(process.cwd(), "public", "data", "ispir_bundles_fallback.json");
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, "utf-8"));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {}
  return [];
}

function extractProductBaseLookupKeys(item: CheckoutCartInputItem) {
  const rawId = String(item.id || "").trim();
  const explicitProductId = String(item.productId || "").trim();
  let candidateProductId = explicitProductId || rawId;
  if (!explicitProductId) {
    if (rawId.includes("__")) {
      candidateProductId = rawId.split("__")[0];
    } else if (rawId.includes("_") && !rawId.startsWith("PKF-")) {
      candidateProductId = rawId.split("_")[0];
    }
  }
  const cleanName = String(item.name || "")
    .split(" (")[0]
    .split(" - ")[0]
    .trim();

  return {
    rawId,
    candidateProductId: candidateProductId.trim(),
    sku: String(item.sku || "").trim(),
    cleanName,
  };
}

function matchProductForCartItem(
  item: CheckoutCartInputItem,
  catalog: any[]
): any | null {
  const { rawId, candidateProductId, sku, cleanName } = extractProductBaseLookupKeys(item);

  return (
    catalog.find((p) => String(p.id) === candidateProductId) ||
    catalog.find((p) => String(p.id) === rawId) ||
    (sku ? catalog.find((p) => p.sku && String(p.sku) === sku) : null) ||
    catalog.find((p) =>
      Array.isArray(p.variants) &&
      p.variants.some(
        (v: any) =>
          (sku && v.sku && String(v.sku) === sku) ||
          (item.variantId && String(v.id) === String(item.variantId))
      )
    ) ||
    (cleanName
      ? catalog.find(
          (p) =>
            String(p.name || "").trim().toLowerCase() === cleanName.toLowerCase()
        )
      : null) ||
    (cleanName && cleanName.length >= 4
      ? catalog.find((p) =>
          String(p.name || "").toLowerCase().includes(cleanName.toLowerCase())
        )
      : null) ||
    null
  );
}

function matchVariantForCartItem(item: CheckoutCartInputItem, product: any): any | null {
  const variantsList = Array.isArray(product?.variants) ? product.variants : [];
  if (variantsList.length === 0) return null;

  const rawItemId = String(item.id || "");
  const idSuffix = rawItemId.includes("__")
    ? rawItemId.split("__").slice(1).join("__")
    : rawItemId.includes("_")
      ? rawItemId.split("_").slice(1).join("_")
      : "";

  const targetVarId = String(item.variantId || idSuffix || "").trim();
  const targetVarLabel = String(item.variantLabel || "").trim().toLowerCase();
  const targetSku = String(item.sku || "").trim().toLowerCase();

  return (
    variantsList.find((v: any) => {
      if (!v) return false;
      if (targetVarId && String(v.id || "") === targetVarId) return true;
      if (targetSku && v.sku && String(v.sku).trim().toLowerCase() === targetSku) return true;
      const vAttrs = parseProductAttributes(v.attributes);
      const vLabel = String(vAttrs?.size || v.size || vAttrs?.name || v.name || "")
        .trim()
        .toLowerCase();
      if (targetVarLabel && vLabel && (vLabel === targetVarLabel || targetVarLabel.includes(vLabel))) {
        return true;
      }
      return false;
    }) || null
  );
}

function computeCampaignStatus(product: any, now: Date) {
  const listPrice = product.list_price
    ? Number(product.list_price)
    : product.price
      ? Number(product.price)
      : 0;
  const salePrice = product.sale_price
    ? Number(product.sale_price)
    : product.price
      ? Number(product.price)
      : 0;
  const isCampaignActive = Boolean(product.isCampaignActive);
  let isWithinDates = true;
  if (product.discount_start_date) {
    const start = new Date(product.discount_start_date);
    if (!Number.isNaN(start.getTime()) && now < start) isWithinDates = false;
  }
  if (product.discount_end_date) {
    const end = new Date(product.discount_end_date);
    if (!Number.isNaN(end.getTime()) && now > end) isWithinDates = false;
  }
  const hasCampaignDiscount = salePrice > 0 && listPrice > 0 && salePrice < listPrice;
  const isCampaignDiscounted = hasCampaignDiscount && isCampaignActive && isWithinDates;
  return { listPrice, salePrice, isCampaignDiscounted };
}

function resolveCatalogUnitPrice(params: {
  product: any;
  matchedVariant: any | null;
  quantity: number;
  isB2BUser: boolean;
  customerAccount: any | null;
  b2bGroupDiscountRate: number;
  b2bTieredRules: any[];
  b2bPrices: any[];
  globalPricingRules: string;
  now: Date;
}): number {
  const {
    product,
    matchedVariant,
    quantity,
    isB2BUser,
    customerAccount,
    b2bGroupDiscountRate,
    b2bTieredRules,
    b2bPrices,
    globalPricingRules,
    now,
  } = params;

  const { listPrice, salePrice, isCampaignDiscounted } = computeCampaignStatus(product, now);
  const groupOverride = isB2BUser
    ? b2bPrices.find((bp: any) => String(bp.productId) === String(product.id))
    : null;
  const groupSpecificRules = isB2BUser
    ? b2bTieredRules.filter((tr: any) => String(tr.productId) === String(product.id))
    : [];

  let basePriceVal = 0;

  if (matchedVariant && matchedVariant.price !== null && matchedVariant.price !== undefined && Number(matchedVariant.price) > 0) {
    const vAttrs = parseProductAttributes(matchedVariant.attributes);
    const vBaseWeb = Number(matchedVariant.price);
    const vB2B = Number(matchedVariant.b2bPrice ?? vAttrs.b2bPrice ?? 0);

    let vCampaignPrice = vBaseWeb;
    if (isCampaignDiscounted && listPrice > 0) {
      const ratio = salePrice / listPrice;
      vCampaignPrice = vBaseWeb * ratio;
    }

    if (isB2BUser) {
      if (vB2B > 0) {
        return Math.round(vB2B * 100) / 100;
      }
      basePriceVal =
        groupOverride && Number(groupOverride.price) > 0
          ? Number(groupOverride.price)
          : vCampaignPrice;
    } else {
      return Math.round(vCampaignPrice * 100) / 100;
    }
  } else {
    const webRetailVal = Number(resolveWebRetailPrice(product) || 0);
    const productCampaignOrRetail =
      isCampaignDiscounted && salePrice > 0 && salePrice < webRetailVal
        ? salePrice
        : webRetailVal;

    if (isB2BUser) {
      basePriceVal =
        groupOverride && Number(groupOverride.price) > 0
          ? Number(groupOverride.price)
          : resolveB2BBasePrice(product) || productCampaignOrRetail;
    } else {
      return Math.round(productCampaignOrRetail * 100) / 100;
    }
  }

  const costVal =
    typeof product.cost?.toNumber === "function"
      ? product.cost.toNumber()
      : Number(matchedVariant?.cost ?? product.cost ?? basePriceVal * 0.7);

  const effective = PriceCalculator.calculateEffectivePrice({
    basePrice: basePriceVal,
    cost: costVal,
    dealerGroup: customerAccount?.dealerGroup || "Standart",
    priceGroup: customerAccount?.priceGroup || "Liste",
    priceFormula: customerAccount?.priceFormula,
    quantity,
    pricingRules: globalPricingRules,
    customDiscountRate: customerAccount?.discountRate,
    b2bGroupDiscountRate,
    b2bTieredPricingRules: groupSpecificRules,
  });

  return Math.round(Math.max(0, Number(effective || 0)) * 100) / 100;
}

function buildVerifiedBundleDiscounts(params: {
  claimedBundleIds: Set<string>;
  cartProductIds: Set<string>;
  cmsBundlesRaw: any;
  allCatalog: any[];
}): { verified: Map<string, number>; allAvailableBundles: Array<{ id: string; discountPct: number; requiredIds: string[] }> } {
  const verified = new Map<string, number>();
  const allAvailableBundles: Array<{ id: string; discountPct: number; requiredIds: string[] }> = [];
  const { claimedBundleIds, cartProductIds, cmsBundlesRaw, allCatalog } = params;
  if (allCatalog.length === 0) return { verified, allAvailableBundles };

  let cmsBundles: any[] = [];
  if (typeof cmsBundlesRaw === "string" && cmsBundlesRaw.trim()) {
    try {
      const parsed = JSON.parse(cmsBundlesRaw);
      if (Array.isArray(parsed)) cmsBundles = parsed;
    } catch {}
  } else if (Array.isArray(cmsBundlesRaw)) {
    cmsBundles = cmsBundlesRaw;
  }
  if (cmsBundles.length === 0) {
    cmsBundles = readLocalBundlesFallback();
  }

  const catalogSet = new Set(allCatalog.map((p) => String(p.id)));
  for (const adminDef of cmsBundles) {
    if (!adminDef || adminDef.active === false || !Array.isArray(adminDef.productIds)) continue;
    const requiredIds = adminDef.productIds
      .map((id: any) => String(id))
      .filter((id: string) => catalogSet.has(id));
    const pct = Math.min(60, Math.max(0, Number(adminDef.discountPct) || 0));
    if (requiredIds.length >= 2 && pct > 0) {
      allAvailableBundles.push({ id: String(adminDef.id), discountPct: pct, requiredIds });
    }
  }

  for (const defaultDef of DEFAULT_BUNDLE_DEFINITIONS) {
    if (allAvailableBundles.some((b) => b.id === defaultDef.id)) continue;
    const requiredIds: string[] = [];
    for (const m of defaultDef.matchers) {
      const found = allCatalog.find((p) =>
        m.test(String(p.name || "").toLocaleLowerCase("tr-TR"))
      );
      if (found) requiredIds.push(String(found.id));
    }
    if (requiredIds.length >= 2 && defaultDef.discountPct > 0) {
      allAvailableBundles.push({ id: defaultDef.id, discountPct: defaultDef.discountPct, requiredIds });
    }
  }

  for (const b of allAvailableBundles) {
    if (claimedBundleIds.has(b.id) && b.requiredIds.every((id) => cartProductIds.has(id))) {
      verified.set(b.id, b.discountPct);
    }
  }

  return { verified, allAvailableBundles };
}

export async function resolveCheckoutPricing(params: {
  cart: CheckoutCartInputItem[];
  customerEmail?: string | null;
  paymentMethod?: string | null;
  selectedCarrierName?: string | null;
  couponCode?: string | null;
  strictCoupon?: boolean;
}): Promise<CheckoutPricingResult> {
  const {
    cart,
    customerEmail = "",
    paymentMethod = "creditCard",
    selectedCarrierName = "",
    couponCode = "",
    strictCoupon = false,
  } = params;

  const now = new Date();
  const discountSettings: CartDiscountSettings = {
    cartDiscountType: "none",
    cartDiscountValue: 0,
    cartDiscountMinAmount: 0,
    bankTransferDiscountRate: 0,
  };

  if (!Array.isArray(cart) || cart.length === 0) {
    return {
      ok: false,
      status: 400,
      error: "Sepetinizde ürün bulunmuyor.",
      items: [],
      itemsSubtotal: 0,
      itemDiscountTotal: 0,
      cartDiscount: 0,
      cartDiscountApplied: false,
      couponDiscount: 0,
      isCouponFreeShipping: false,
      bankTransferDiscount: 0,
      bankTransferDiscountRate: 0,
      codFee: 0,
      shippingFee: 0,
      carrierBaseFee: 0,
      carrierName: "",
      isFreeShipping: false,
      isReceiverPay: false,
      freeThreshold: 5000,
      totalDesi: 0,
      totalWeightKg: 0,
      grandTotal: 0,
      priceAdjustments: [],
      discountSettings,
      consumedCouponId: null,
      consumedCampaignId: null,
      isB2BUser: false,
      customerAccount: null,
    };
  }

  // 1. Validate quantities up front
  for (const item of cart) {
    const rawQty = Number(item?.quantity);
    if (!Number.isFinite(rawQty) || !Number.isInteger(rawQty) || rawQty < 1 || rawQty > 1000) {
      return {
        ok: false,
        status: 400,
        error: `Geçersiz ürün adedi: "${item?.name || item?.id || "Ürün"}" için adet 1 ile 1000 arasında tam sayı olmalıdır.`,
        items: [],
        itemsSubtotal: 0,
        itemDiscountTotal: 0,
        cartDiscount: 0,
        cartDiscountApplied: false,
        couponDiscount: 0,
        isCouponFreeShipping: false,
        bankTransferDiscount: 0,
        bankTransferDiscountRate: 0,
        codFee: 0,
        shippingFee: 0,
        carrierBaseFee: 0,
        carrierName: "",
        isFreeShipping: false,
        isReceiverPay: false,
        freeThreshold: 5000,
        totalDesi: 0,
        totalWeightKg: 0,
        grandTotal: 0,
        priceAdjustments: [],
        discountSettings,
        consumedCouponId: null,
        consumedCampaignId: null,
        isB2BUser: false,
        customerAccount: null,
      };
    }
  }

  // 2. Load CMS settings, B2B context, and catalog products in parallel where possible
  let cmsSettings: any = null;
  let customerAccount: any = null;
  let isB2BUser = false;
  let b2bGroupDiscountRate = 0;
  let b2bTieredRules: any[] = [];
  let b2bPrices: any[] = [];
  let globalPricingRules = "[]";
  let catalogProducts: any[] = [];

  const cleanEmail = String(customerEmail || "").trim();
  const hasCustomerEmail = cleanEmail.includes("@") && cleanEmail !== "guest@nexab2b.com";

  try {
    const [cmsRes, acctRes, userRes, dbProducts] = await Promise.all([
      withTimeout<any>(prisma.cMSData.findUnique({ where: { id: "singleton" } }), 3500, null),
      hasCustomerEmail
        ? withTimeout<any>(prisma.currentAccount.findFirst({ where: { email: cleanEmail } }), 3000, null)
        : Promise.resolve(null),
      hasCustomerEmail
        ? withTimeout<any>(
            prisma.user.findUnique({
              where: { email: cleanEmail },
              include: {
                b2bGroup: {
                  include: {
                    tieredPricing: true,
                    b2bPrices: true,
                  },
                },
              },
            }),
            3000,
            null
          )
        : Promise.resolve(null),
      withTimeout<any[]>(
        prisma.product.findMany({
          where: { isDeleted: false },
          include: { variants: true },
        }),
        4500,
        []
      ),
    ]);

    cmsSettings = cmsRes || readLocalSettingsFallback();
    customerAccount = acctRes;
    isB2BUser = isEligibleB2BUser(userRes as any, customerAccount);

    if (isB2BUser) {
      if ((userRes as any)?.b2bGroup) {
        b2bGroupDiscountRate = (userRes as any).b2bGroup.base_discount_rate || 0;
        b2bTieredRules = (userRes as any).b2bGroup.tieredPricing || [];
        b2bPrices = (userRes as any).b2bGroup.b2bPrices || [];
      }
      if (customerAccount && b2bGroupDiscountRate === 0) {
        b2bGroupDiscountRate = customerAccount.discountRate || 0;
      }
    }

    catalogProducts = Array.isArray(dbProducts) && dbProducts.length > 0 ? dbProducts : readLocalProducts();
  } catch {
    cmsSettings = readLocalSettingsFallback();
    catalogProducts = readLocalProducts();
  }

  if (cmsSettings) {
    globalPricingRules =
      typeof cmsSettings.pricingRules === "string"
        ? cmsSettings.pricingRules
        : JSON.stringify(cmsSettings.pricingRules || []);
    discountSettings.cartDiscountType = (cmsSettings.cartDiscountType || "none") as any;
    discountSettings.cartDiscountValue = Number(cmsSettings.cartDiscountValue || 0);
    discountSettings.cartDiscountMinAmount = Number(cmsSettings.cartDiscountMinAmount || 0);
    discountSettings.bankTransferDiscountRate = Number(cmsSettings.bankTransferDiscountRate || 0);
  }

  // 3. First pass: match catalog product + variant & verify stock
  const matchedEntries: Array<{
    cartItem: CheckoutCartInputItem;
    product: any;
    variant: any | null;
    quantity: number;
  }> = [];
  const requestedByStockKey = new Map<string, number>();

  for (const item of cart) {
    const product = matchProductForCartItem(item, catalogProducts);
    if (!product) {
      return {
        ok: false,
        status: 400,
        error: `Ürün bulunamadı veya satıştan kaldırıldı: ${item.name || item.id}`,
        items: [],
        itemsSubtotal: 0,
        itemDiscountTotal: 0,
        cartDiscount: 0,
        cartDiscountApplied: false,
        couponDiscount: 0,
        isCouponFreeShipping: false,
        bankTransferDiscount: 0,
        bankTransferDiscountRate: 0,
        codFee: 0,
        shippingFee: 0,
        carrierBaseFee: 0,
        carrierName: "",
        isFreeShipping: false,
        isReceiverPay: false,
        freeThreshold: 5000,
        totalDesi: 0,
        totalWeightKg: 0,
        grandTotal: 0,
        priceAdjustments: [],
        discountSettings,
        consumedCouponId: null,
        consumedCampaignId: null,
        isB2BUser,
        customerAccount,
      };
    }

    if ((product as any).isDeleted === true || (product as any).active === false) {
      return {
        ok: false,
        status: 400,
        error: `Satışta Değil: "${product.name}" ürünü şu an yayında değildir. Lütfen sepetinizden çıkarın.`,
        items: [],
        itemsSubtotal: 0,
        itemDiscountTotal: 0,
        cartDiscount: 0,
        cartDiscountApplied: false,
        couponDiscount: 0,
        isCouponFreeShipping: false,
        bankTransferDiscount: 0,
        bankTransferDiscountRate: 0,
        codFee: 0,
        shippingFee: 0,
        carrierBaseFee: 0,
        carrierName: "",
        isFreeShipping: false,
        isReceiverPay: false,
        freeThreshold: 5000,
        totalDesi: 0,
        totalWeightKg: 0,
        grandTotal: 0,
        priceAdjustments: [],
        discountSettings,
        consumedCouponId: null,
        consumedCampaignId: null,
        isB2BUser,
        customerAccount,
      };
    }

    const matchedVariant = matchVariantForCartItem(item, product);
    const requestedQty = Number(item.quantity);
    const mainStock = Number((product as any).stock ?? (product as any).stock_quantity ?? 0);
    const variantStock =
      matchedVariant && matchedVariant.stock !== undefined && matchedVariant.stock !== null
        ? Number(matchedVariant.stock)
        : null;
    const availableStock = variantStock !== null ? Math.min(mainStock, variantStock) : mainStock;

    const stockKey = matchedVariant ? `${product.id}__${matchedVariant.id}` : String(product.id);
    const cumulativeQty = (requestedByStockKey.get(stockKey) || 0) + requestedQty;
    requestedByStockKey.set(stockKey, cumulativeQty);

    const displayLabel = item.variantLabel ? `${product.name} (${item.variantLabel})` : product.name;
    if (availableStock <= 0) {
      return {
        ok: false,
        status: 400,
        error: `Stokta Tükendi: "${displayLabel}" ürünü şu an stokta bulunmamaktadır. Lütfen sepetinizden çıkarın.`,
        items: [],
        itemsSubtotal: 0,
        itemDiscountTotal: 0,
        cartDiscount: 0,
        cartDiscountApplied: false,
        couponDiscount: 0,
        isCouponFreeShipping: false,
        bankTransferDiscount: 0,
        bankTransferDiscountRate: 0,
        codFee: 0,
        shippingFee: 0,
        carrierBaseFee: 0,
        carrierName: "",
        isFreeShipping: false,
        isReceiverPay: false,
        freeThreshold: 5000,
        totalDesi: 0,
        totalWeightKg: 0,
        grandTotal: 0,
        priceAdjustments: [],
        discountSettings,
        consumedCouponId: null,
        consumedCampaignId: null,
        isB2BUser,
        customerAccount,
      };
    }
    if (cumulativeQty > availableStock) {
      return {
        ok: false,
        status: 400,
        error: `Stok Yetersiz: "${displayLabel}" ürünü için stokta sadece ${availableStock} adet bulunmaktadır. Lütfen sepetinizdeki adedi güncelleyin.`,
        items: [],
        itemsSubtotal: 0,
        itemDiscountTotal: 0,
        cartDiscount: 0,
        cartDiscountApplied: false,
        couponDiscount: 0,
        isCouponFreeShipping: false,
        bankTransferDiscount: 0,
        bankTransferDiscountRate: 0,
        codFee: 0,
        shippingFee: 0,
        carrierBaseFee: 0,
        carrierName: "",
        isFreeShipping: false,
        isReceiverPay: false,
        freeThreshold: 5000,
        totalDesi: 0,
        totalWeightKg: 0,
        grandTotal: 0,
        priceAdjustments: [],
        discountSettings,
        consumedCouponId: null,
        consumedCampaignId: null,
        isB2BUser,
        customerAccount,
      };
    }

    matchedEntries.push({
      cartItem: item,
      product,
      variant: matchedVariant,
      quantity: requestedQty,
    });
  }

  // 4. Verify Bundle & Tasting Box discounts across cart (explicit metadata + legacy pre-tag bundle parity)
  const cartProductIds = new Set(matchedEntries.map((e) => String(e.product.id)));
  const claimedBundleIds = new Set<string>();
  let box4Qty = 0;
  let box6Qty = 0;

  for (const e of matchedEntries) {
    if (e.cartItem.bundleId) claimedBundleIds.add(String(e.cartItem.bundleId));
    if (e.cartItem.tastingBoxSize === 6) box6Qty += e.quantity;
    else if (e.cartItem.tastingBoxSize === 4) box4Qty += e.quantity;
  }

  const { verified: verifiedBundles, allAvailableBundles } = buildVerifiedBundleDiscounts({
    claimedBundleIds,
    cartProductIds,
    cmsBundlesRaw: cmsSettings?.ispirBundlesConfig,
    allCatalog: catalogProducts,
  });

  // Precompute regular unit prices so we can also safely auto-verify pre-deploy legacy bundle/box carts
  const enrichedEntries: Array<{
    cartItem: CheckoutCartInputItem;
    product: any;
    variant: any | null;
    quantity: number;
    regularUnitPrice: number;
  }> = [];

  for (const { cartItem, product, variant, quantity } of matchedEntries) {
    const regularUnitPrice = resolveCatalogUnitPrice({
      product,
      matchedVariant: variant,
      quantity,
      isB2BUser,
      customerAccount,
      b2bGroupDiscountRate,
      b2bTieredRules,
      b2bPrices,
      globalPricingRules,
      now,
    });

    if (!Number.isFinite(regularUnitPrice) || regularUnitPrice <= 0) {
      return {
        ok: false,
        status: 400,
        error: `"${product.name}" ürünü için geçerli fiyat bulunamadı.`,
        items: [],
        itemsSubtotal: 0,
        itemDiscountTotal: 0,
        cartDiscount: 0,
        cartDiscountApplied: false,
        couponDiscount: 0,
        isCouponFreeShipping: false,
        bankTransferDiscount: 0,
        bankTransferDiscountRate: 0,
        codFee: 0,
        shippingFee: 0,
        carrierBaseFee: 0,
        carrierName: "",
        isFreeShipping: false,
        isReceiverPay: false,
        freeThreshold: 5000,
        totalDesi: 0,
        totalWeightKg: 0,
        grandTotal: 0,
        priceAdjustments: [],
        discountSettings,
        consumedCouponId: null,
        consumedCampaignId: null,
        isB2BUser,
        customerAccount,
      };
    }

    enrichedEntries.push({
      cartItem,
      product,
      variant,
      quantity,
      regularUnitPrice,
    });
  }

  // Legacy Bundle Auto-Match: all required items in cart AND client prices match the exact bundle % discount
  const legacyBundleMatchByProduct = new Map<string, { id: string; discountPct: number }>();
  for (const b of allAvailableBundles) {
    if (!b.requiredIds.every((id) => cartProductIds.has(id))) continue;
    const everyRequiredMatchesDiscount = b.requiredIds.every((reqId) =>
      enrichedEntries.some((en) => {
        if (String(en.product.id) !== reqId) return false;
        const sent = Number(en.cartItem.price || 0);
        const discounted = Math.max(1, Math.round(en.regularUnitPrice * (1 - b.discountPct / 100)));
        return sent > 0 && discounted < en.regularUnitPrice && Math.abs(sent - discounted) <= 1;
      })
    );
    if (everyRequiredMatchesDiscount) {
      for (const reqId of b.requiredIds) {
        if (!legacyBundleMatchByProduct.has(reqId)) {
          legacyBundleMatchByProduct.set(reqId, { id: b.id, discountPct: b.discountPct });
        }
      }
    }
  }

  // Legacy Tasting Box Auto-Match: >= 6 (10%) or >= 4 (5%) untagged items all matching box discount rate
  const legacyBox6Candidates = enrichedEntries.filter((en) => {
    if (en.cartItem.bundleId || en.cartItem.tastingBoxSize) return false;
    const sent = Number(en.cartItem.price || 0);
    const discounted = Math.max(1, Math.round(en.regularUnitPrice * 0.9));
    return sent > 0 && discounted < en.regularUnitPrice && Math.abs(sent - discounted) <= 1;
  });
  const legacyBox6TotalQty = legacyBox6Candidates.reduce((s, en) => s + en.quantity, 0);
  const legacyBox6Set = new Set(
    legacyBox6TotalQty >= 6 ? legacyBox6Candidates.map((en) => String(en.cartItem.id)) : []
  );

  const legacyBox4Candidates = enrichedEntries.filter((en) => {
    if (en.cartItem.bundleId || en.cartItem.tastingBoxSize || legacyBox6Set.has(String(en.cartItem.id))) return false;
    const sent = Number(en.cartItem.price || 0);
    const discounted = Math.max(1, Math.round(en.regularUnitPrice * 0.95));
    return sent > 0 && discounted < en.regularUnitPrice && Math.abs(sent - discounted) <= 1;
  });
  const legacyBox4TotalQty = legacyBox4Candidates.reduce((s, en) => s + en.quantity, 0);
  const legacyBox4Set = new Set(
    legacyBox4TotalQty >= 4 ? legacyBox4Candidates.map((en) => String(en.cartItem.id)) : []
  );

  // 5. Compute verified unit price for each item & capture drift notices
  const pricedItems: PricedCheckoutItem[] = [];
  const priceAdjustments: PriceAdjustmentNotice[] = [];

  for (const { cartItem, product, variant, quantity, regularUnitPrice } of enrichedEntries) {
    let unitPrice = regularUnitPrice;
    let discountReason: string | undefined;

    const explicitBundleId = cartItem.bundleId ? String(cartItem.bundleId) : undefined;
    const explicitBundlePct = explicitBundleId ? verifiedBundles.get(explicitBundleId) || 0 : 0;
    const legacyBundle = !explicitBundlePct ? legacyBundleMatchByProduct.get(String(product.id)) : undefined;

    const effectiveBundleId = explicitBundlePct > 0 ? explicitBundleId : legacyBundle?.id;
    const bundleDiscountPct = explicitBundlePct > 0 ? explicitBundlePct : (legacyBundle?.discountPct || 0);

    let effectiveTastingBoxSize: 4 | 6 | undefined =
      cartItem.tastingBoxSize === 4 || cartItem.tastingBoxSize === 6 ? cartItem.tastingBoxSize : undefined;

    if (bundleDiscountPct > 0) {
      unitPrice = Math.max(1, Math.round(regularUnitPrice * (1 - bundleDiscountPct / 100)));
      discountReason = `Paket Avantajı (-%${bundleDiscountPct})`;
    } else if ((cartItem.tastingBoxSize === 6 && box6Qty >= 6) || legacyBox6Set.has(String(cartItem.id))) {
      effectiveTastingBoxSize = 6;
      unitPrice = Math.max(1, Math.round(regularUnitPrice * 0.9));
      discountReason = "6'lı Seçki Kutusu (-%10)";
    } else if ((cartItem.tastingBoxSize === 4 && box4Qty + box6Qty >= 4) || legacyBox4Set.has(String(cartItem.id))) {
      effectiveTastingBoxSize = 4;
      unitPrice = Math.max(1, Math.round(regularUnitPrice * 0.95));
      discountReason = "4'lü Seçki Kutusu (-%5)";
    }

    const clientSentPrice = Number(cartItem.price || 0);
    if (clientSentPrice > 0 && Math.abs(unitPrice - clientSentPrice) > 0.01) {
      priceAdjustments.push({
        id: String(cartItem.id),
        name: cartItem.variantLabel ? `${product.name} (${cartItem.variantLabel})` : product.name,
        oldPrice: Math.round(clientSentPrice * 100) / 100,
        newPrice: unitPrice,
      });
    }

    const vAttrs = variant ? parseProductAttributes(variant.attributes) : {};
    const pAttrs = parseProductAttributes(product.attributes);

    pricedItems.push({
      id: String(cartItem.id),
      productId: String(product.id),
      variantId: variant ? String(variant.id) : undefined,
      variantLabel: String(cartItem.variantLabel || vAttrs?.size || variant?.size || "").trim() || undefined,
      sku: String(variant?.sku || product.sku || cartItem.sku || product.id),
      name: product.name,
      quantity,
      unitPrice,
      regularUnitPrice,
      ...(effectiveBundleId && bundleDiscountPct > 0 ? { bundleId: effectiveBundleId } : {}),
      ...(effectiveTastingBoxSize ? { tastingBoxSize: effectiveTastingBoxSize } : {}),
      ...(discountReason ? { discountReason } : {}),
      cartDiscountRate: Number(product.cartDiscountRate || 0),
      weight: cartItem.weight ?? vAttrs?.weight ?? pAttrs?.weight,
      kg: cartItem.kg ?? vAttrs?.kg ?? pAttrs?.kg,
      gram: cartItem.gram ?? vAttrs?.gram ?? pAttrs?.gram,
      image: String(cartItem.image || cartItem.img || product.image || ""),
    });
  }

  const itemsSubtotal =
    Math.round(pricedItems.reduce((sum, it) => sum + it.unitPrice * it.quantity, 0) * 100) / 100;

  // 6. Verify coupon / campaign code (Read-only! Increments happen only during order creation)
  let verifiedCouponDiscount = 0;
  let isCouponFreeShipping = false;
  let consumedCouponId: string | null = null;
  let consumedCampaignId: string | null = null;
  let couponWarning: string | undefined;
  const cleanCouponCode = String(couponCode || "").trim().toUpperCase();

  if (cleanCouponCode) {
    let matchedCoupon: any = null;
    let matchedCampaign: any = null;
    try {
      matchedCoupon = await prisma.coupon.findUnique({ where: { code: cleanCouponCode } });
    } catch {}

    if (matchedCoupon) {
      let invalidMsg: string | null = null;
      if (!matchedCoupon.isActive) invalidMsg = "Kupon artık aktif değil.";
      else if (matchedCoupon.expiresAt && new Date() > new Date(matchedCoupon.expiresAt)) {
        invalidMsg = "Kuponun süresi dolmuş.";
      } else if (matchedCoupon.maxUses && matchedCoupon.uses >= matchedCoupon.maxUses) {
        invalidMsg = "Kupon kullanım sınırına ulaştı.";
      } else if (itemsSubtotal < (matchedCoupon.minCartAmount || 0)) {
        invalidMsg = "Sepet tutarı kupon minimum limitini karşılamıyor.";
      }

      if (invalidMsg) {
        if (strictCoupon) {
          return {
            ok: false,
            status: 400,
            error: invalidMsg,
            items: pricedItems,
            itemsSubtotal,
            itemDiscountTotal: 0,
            cartDiscount: 0,
            cartDiscountApplied: false,
            couponDiscount: 0,
            isCouponFreeShipping: false,
            bankTransferDiscount: 0,
            bankTransferDiscountRate: discountSettings.bankTransferDiscountRate,
            codFee: 0,
            shippingFee: 0,
            carrierBaseFee: 0,
            carrierName: "",
            isFreeShipping: false,
            isReceiverPay: false,
            freeThreshold: 5000,
            totalDesi: 0,
            totalWeightKg: 0,
            grandTotal: itemsSubtotal,
            priceAdjustments,
            discountSettings,
            consumedCouponId: null,
            consumedCampaignId: null,
            isB2BUser,
            customerAccount,
          };
        }
        couponWarning = invalidMsg;
      } else {
        verifiedCouponDiscount =
          matchedCoupon.discountType === "PERCENTAGE"
            ? (itemsSubtotal * Number(matchedCoupon.discountValue || 0)) / 100
            : Number(matchedCoupon.discountValue || 0);
        verifiedCouponDiscount = Math.min(Math.max(0, verifiedCouponDiscount), itemsSubtotal);
        consumedCouponId = matchedCoupon.id;
      }
    } else {
      try {
        matchedCampaign = await prisma.campaign.findUnique({ where: { code: cleanCouponCode } });
      } catch {}

      let resolvedCampaign = matchedCampaign;
      if (!resolvedCampaign) {
        const campaignsFile = path.join(process.cwd(), "data", "campaigns.json");
        if (fs.existsSync(campaignsFile)) {
          try {
            const list = JSON.parse(fs.readFileSync(campaignsFile, "utf-8"));
            if (Array.isArray(list)) {
              resolvedCampaign = list.find(
                (c: any) => c?.code && String(c.code).toUpperCase() === cleanCouponCode
              );
            }
          } catch {}
        }
      }

      if (resolvedCampaign) {
        const nowStr = new Date().toISOString().split("T")[0];
        let invalidMsg: string | null = null;
        if (!resolvedCampaign.isActive) invalidMsg = "Kampanya kodu aktif değil.";
        else if (resolvedCampaign.startDate && nowStr < String(resolvedCampaign.startDate)) {
          invalidMsg = "Kampanya henüz başlamadı.";
        } else if (resolvedCampaign.endDate && nowStr > String(resolvedCampaign.endDate)) {
          invalidMsg = "Kampanya süresi dolmuş.";
        } else if (resolvedCampaign.maxUses && Number(resolvedCampaign.usedCount || 0) >= resolvedCampaign.maxUses) {
          invalidMsg = "Kampanya kodu kullanım sınırına ulaştı.";
        } else if (itemsSubtotal < Number(resolvedCampaign.minOrder || 0)) {
          invalidMsg = "Sepet tutarı kampanya minimum limitini karşılamıyor.";
        }

        if (invalidMsg) {
          if (strictCoupon) {
            return {
              ok: false,
              status: 400,
              error: invalidMsg,
              items: pricedItems,
              itemsSubtotal,
              itemDiscountTotal: 0,
              cartDiscount: 0,
              cartDiscountApplied: false,
              couponDiscount: 0,
              isCouponFreeShipping: false,
              bankTransferDiscount: 0,
              bankTransferDiscountRate: discountSettings.bankTransferDiscountRate,
              codFee: 0,
              shippingFee: 0,
              carrierBaseFee: 0,
              carrierName: "",
              isFreeShipping: false,
              isReceiverPay: false,
              freeThreshold: 5000,
              totalDesi: 0,
              totalWeightKg: 0,
              grandTotal: itemsSubtotal,
              priceAdjustments,
              discountSettings,
              consumedCouponId: null,
              consumedCampaignId: null,
              isB2BUser,
              customerAccount,
            };
          }
          couponWarning = invalidMsg;
        } else {
          const cVal = Number(resolvedCampaign.value || 0);
          if (resolvedCampaign.type === "percentage") {
            verifiedCouponDiscount = (itemsSubtotal * cVal) / 100;
          } else if (resolvedCampaign.type === "fixed") {
            verifiedCouponDiscount = cVal;
          } else if (resolvedCampaign.type === "free_shipping") {
            isCouponFreeShipping = true;
            verifiedCouponDiscount = 0; // Free shipping is already reflected cleanly by shippingCost = 0
          }
          verifiedCouponDiscount = Math.min(Math.max(0, verifiedCouponDiscount), itemsSubtotal);
          consumedCampaignId = resolvedCampaign.id || null;
        }
      }
    }
    verifiedCouponDiscount = Math.round(verifiedCouponDiscount * 100) / 100;
  }

  // 7. Compute Shipping via shared carrier/tariff calculator (mirrors sepet/odeme UI!)
  const activeCarriers: ShippingCarrierConfig[] = parseActiveShippingCarriers(cmsSettings?.shippingCarriers);
  const selectedCarrier: ShippingCarrierConfig | null =
    (selectedCarrierName
      ? activeCarriers.find((c) => c.name === String(selectedCarrierName).trim())
      : null) ||
    activeCarriers[0] ||
    null;

  const shippingSummary = calculateShippingSummary({
    carrier: selectedCarrier,
    subtotal: itemsSubtotal,
    cartItems: pricedItems,
    siteSettings: {
      shippingThreshold: cmsSettings?.shippingThreshold ?? 5000,
      shippingFee: cmsSettings?.shippingFee ?? 150,
    },
    isCouponFreeShipping,
  });

  const verifiedShippingFee = Math.round(Math.max(0, Number(shippingSummary.shippingCost || 0)) * 100) / 100;

  // 8. Final Cart Discounts + Bank Transfer / COD + Grand Total
  const normalizedMethod = String(paymentMethod || "creditCard");
  const calcPaymentMethod: "creditCard" | "bankTransfer" =
    normalizedMethod === "bankTransfer" ? "bankTransfer" : "creditCard";

  const serverBreakdown = calculateCartDiscounts(
    pricedItems.map((it) => ({
      id: it.id,
      name: it.name,
      price: it.unitPrice,
      quantity: it.quantity,
      cartDiscountRate: it.cartDiscountRate,
    })),
    discountSettings,
    calcPaymentMethod,
    verifiedShippingFee,
    verifiedCouponDiscount
  );

  const codFee =
    normalizedMethod === "cashOnDelivery"
      ? Math.max(0, Number(cmsSettings?.cashOnDeliveryFee ?? 25))
      : 0;

  const grandTotal = Math.round(Math.max(0, serverBreakdown.grandTotal + codFee) * 100) / 100;
  if (!Number.isFinite(grandTotal) || grandTotal <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Sipariş tutarı geçersiz.",
      items: pricedItems,
      itemsSubtotal,
      itemDiscountTotal: serverBreakdown.itemDiscountTotal,
      cartDiscount: serverBreakdown.cartDiscount,
      cartDiscountApplied: serverBreakdown.cartDiscountApplied,
      couponDiscount: verifiedCouponDiscount,
      isCouponFreeShipping,
      bankTransferDiscount: serverBreakdown.bankTransferDiscount,
      bankTransferDiscountRate: serverBreakdown.bankTransferDiscountRate,
      codFee,
      shippingFee: verifiedShippingFee,
      carrierBaseFee: shippingSummary.carrierBaseFee,
      carrierName: selectedCarrier?.name || "",
      isFreeShipping: shippingSummary.isShippingFree,
      isReceiverPay: shippingSummary.isReceiverPay,
      freeThreshold: shippingSummary.freeThreshold,
      totalDesi: shippingSummary.totalDesi,
      totalWeightKg: shippingSummary.totalWeightKg,
      grandTotal: 0,
      priceAdjustments,
      discountSettings,
      consumedCouponId,
      consumedCampaignId,
      isB2BUser,
      customerAccount,
    };
  }

  return {
    ok: true,
    status: 200,
    couponWarning,
    items: pricedItems,
    itemsSubtotal,
    itemDiscountTotal: serverBreakdown.itemDiscountTotal,
    cartDiscount: serverBreakdown.cartDiscount,
    cartDiscountApplied: serverBreakdown.cartDiscountApplied,
    couponDiscount: verifiedCouponDiscount,
    isCouponFreeShipping,
    bankTransferDiscount: serverBreakdown.bankTransferDiscount,
    bankTransferDiscountRate: serverBreakdown.bankTransferDiscountRate,
    codFee,
    shippingFee: verifiedShippingFee,
    carrierBaseFee: shippingSummary.carrierBaseFee,
    carrierName: selectedCarrier?.name || "",
    isFreeShipping: shippingSummary.isShippingFree,
    isReceiverPay: shippingSummary.isReceiverPay,
    freeThreshold: shippingSummary.freeThreshold,
    totalDesi: shippingSummary.totalDesi,
    totalWeightKg: shippingSummary.totalWeightKg,
    grandTotal,
    priceAdjustments,
    discountSettings,
    consumedCouponId,
    consumedCampaignId,
    isB2BUser,
    customerAccount,
  };
}
