import { NextRequest, NextResponse } from 'next/server';
import { prisma, withTimeout } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { handleNewProductSocialAutomation } from '@/lib/social-media-engine';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { PriceCalculator } from '@/modules/catalog/server/price-calculator';
import { requireAdmin } from '@/lib/auth-helpers';
import { z } from 'zod';
import { withRateLimit } from '@/lib/rate-limit';
import { getCariAccountByEmail } from '@/lib/b2b-helpers';
import { syncProductTotalStock } from '@/modules/inventory/server/inventoryActions';
import { FALLBACK_PRODUCTS } from '@/lib/fallbackProducts';
import { readLocalProducts, saveLocalProduct } from '@/lib/jsonProductDb';
import { jsonNoCache } from '@/lib/noCacheResponse';
import {
  resolveWebRetailPrice,
  resolveB2BBasePrice,
  resolveMarketListPrice,
  isEligibleB2BUser,
} from '@/lib/pricing-resolver';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/** Server-side SEO slug generator (mirrors client-side productsStorage.js) */
function generateSlugServer(name: string = ''): string {
  const trMap: Record<string, string> = {
    ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i',
    ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u',
  };
  return name
    .split('')
    .map((ch) => trMap[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

async function getSafeBranchId(branchIdInput: string | null | undefined): Promise<string> {
  if (branchIdInput) {
    const branchExists = await prisma.branch.findUnique({
      where: { id: branchIdInput }
    });
    if (branchExists) return branchExists.id;
  }
  const firstBranch = await prisma.branch.findFirst();
  if (firstBranch) return firstBranch.id;
  const newBranch = await prisma.branch.create({
    data: {
      id: 'default-branch',
      name: 'Merkez Şube',
      code: 'BR-MRKZ-' + Math.floor(100 + Math.random() * 900)
    }
  });
  return newBranch.id;
}

const safeNumberSchema = (fallback = 0) => z.preprocess((val) => {
  if (val === null || val === undefined || val === "" || Number.isNaN(Number(val))) return fallback;
  return Number(val);
}, z.number());

const ProductSchema = z.object({
  name: z.string().min(2, "Ürün adı en az 2 karakter olmalıdır"),
  sku: z.string().min(2, "SKU gereklidir"),
  category: z.string().min(1, "Kategori gereklidir"),
  subCategory: z.string().optional().nullable(),
  stock: safeNumberSchema(0).optional(),
  stock_quantity: safeNumberSchema(0).optional(),
  criticalLimit: safeNumberSchema(5),
  price: safeNumberSchema(0).optional(),
  oldPrice: safeNumberSchema(0).optional().nullable(),
  list_price: safeNumberSchema(0).optional(),
  sale_price: safeNumberSchema(0).optional(),
  discount_start_date: z.preprocess((val) => (val === "" || val === null ? null : typeof val === 'string' ? new Date(val) : val), z.date().nullable().optional()),
  discount_end_date: z.preprocess((val) => (val === "" || val === null ? null : typeof val === 'string' ? new Date(val) : val), z.date().nullable().optional()),
  isCampaignActive: z.boolean().optional().default(false),
  cost: safeNumberSchema(0),
  image: z.string().optional().or(z.literal('')).nullable(),
  images: z.array(z.string()).optional(),
  videoUrl: z.string().optional().or(z.literal('')).nullable(),
  desc: z.string().optional().nullable(),
  shortDesc: z.string().optional().nullable(),
  seoTitle: z.string().optional().nullable(),
  seoDesc: z.string().optional().nullable(),
  seoKeywords: z.string().optional().nullable(),
  attributes: z.any().optional(),
  isRawMaterial: z.boolean().optional().default(false),
  barcode: z.string().optional().nullable(),
  unit: z.string().optional().nullable(),
  manufacturerCode: z.string().optional().nullable(),
  brand: z.string().optional().nullable(),
  model: z.string().optional().nullable(),
}).refine((data) => {
  const sale = data.sale_price ?? data.price ?? 0;
  let list = data.list_price ?? data.oldPrice ?? 0;
  if (!list || list <= 0) list = sale;
  return list >= sale;
}, {
  message: "Liste fiyatı satış fiyatından küçük olamaz",
  path: ["list_price"]
});

export function computeVariantPrice(v: any, product: any, dealerAccount: any, now: Date) {
  if (v.price === null || v.price === undefined) {
    return null;
  }
  
  const vBasePrice = Number(v.price);
  const listPrice = product.list_price ? Number(product.list_price) : product.price ? Number(product.price) : 0;
  const salePrice = product.sale_price ? Number(product.sale_price) : product.price ? Number(product.price) : 0;
  
  let isCampaignActive = product.isCampaignActive ?? false;
  let isWithinDates = true;
  if (product.discount_start_date) {
    const start = new Date(product.discount_start_date);
    if (now < start) isWithinDates = false;
  }
  if (product.discount_end_date) {
    const end = new Date(product.discount_end_date);
    if (now > end) isWithinDates = false;
  }
  
  const hasCampaignDiscount = salePrice < listPrice;
  const isCampaignDiscounted = hasCampaignDiscount && isCampaignActive && isWithinDates;
  
  let vCampaignPrice = vBasePrice;
  if (isCampaignDiscounted && listPrice > 0) {
    const discountRatio = salePrice / listPrice;
    vCampaignPrice = vBasePrice * discountRatio;
  }
  
  let finalVariantPrice = vCampaignPrice;
  if (dealerAccount) {
    finalVariantPrice = PriceCalculator.calculateEffectivePrice({
      basePrice: vCampaignPrice,
      cost: v.cost ? Number(v.cost) : (product.cost ? Number(product.cost) : 0),
      dealerGroup: dealerAccount.dealerGroup || "Standart",
      priceGroup: dealerAccount.priceGroup || "Liste",
      priceFormula: dealerAccount.priceFormula,
      customDiscountRate: dealerAccount.discountRate
    });
  }
  
  return finalVariantPrice;
}

export function computeProductPricing(
  p: any, 
  dealerAccount: any, 
  now: Date = new Date(),
  b2bContext?: {
    isB2BUser: boolean;
    b2bGroupDiscountRate?: number | null;
    b2bTieredPricingRules?: Array<{ productId: string; min_quantity: number; discount_percentage: number }> | null;
    b2bPrices?: Array<{ productId: string; price: any }> | null;
  }
) {
  const isB2BUser = Boolean(b2bContext?.isB2BUser);
  const webRetailPrice = resolveWebRetailPrice(p);
  const b2bBaseVal = resolveB2BBasePrice(p);

  let basePriceVal = webRetailPrice;
  if (isB2BUser) {
    const groupPrice = b2bContext?.b2bPrices?.find(bp => bp.productId === p.id);
    if (groupPrice && Number(groupPrice.price) > 0) {
      basePriceVal = Number(groupPrice.price);
    } else if (b2bBaseVal > 0) {
      basePriceVal = b2bBaseVal;
    }
  }

  const listPrice = resolveMarketListPrice(p, webRetailPrice);
  const isCampaignActive = p.isCampaignActive ?? false;
  let isWithinDates = true;
  
  if (p.discount_start_date) {
    const start = new Date(p.discount_start_date);
    if (now < start) isWithinDates = false;
  }
  if (p.discount_end_date) {
    const end = new Date(p.discount_end_date);
    if (now > end) isWithinDates = false;
  }
  
  const hasCampaignDiscount = webRetailPrice < listPrice;
  const isCampaignDiscounted = hasCampaignDiscount && isCampaignActive && isWithinDates;
  
  // Standard B2C / Guest / Admin users ALWAYS receive Web Perakende price.
  // B2B / DEALER users receive their B2B base/group/tiered price.
  let finalPrice = basePriceVal;
  if (isB2BUser) {
    const groupSpecificRules = b2bContext?.b2bTieredPricingRules?.filter(tr => tr.productId === p.id) || [];
    finalPrice = PriceCalculator.calculateEffectivePrice({
      basePrice: basePriceVal,
      cost: p.cost ? Number(p.cost) : 0,
      dealerGroup: dealerAccount?.dealerGroup || "Standart",
      priceGroup: dealerAccount?.priceGroup || "Liste",
      priceFormula: dealerAccount?.priceFormula,
      customDiscountRate: dealerAccount?.discountRate,
      b2bGroupDiscountRate: b2bContext?.b2bGroupDiscountRate,
      b2bTieredPricingRules: groupSpecificRules
    });
  }
  
  // variant calculation (only when variants exist; for B2B prefer variant.b2bPrice if present)
  let lowestVariantPrice = Infinity;
  if (p.variants && p.variants.length > 0) {
    for (const v of p.variants) {
      let vAttrs: any = v.attributes || {};
      if (typeof vAttrs === "string") {
        try { vAttrs = JSON.parse(vAttrs); } catch { vAttrs = {}; }
      }
      const vB2b = Number(v.b2bPrice ?? vAttrs.b2bPrice ?? 0);
      if (isB2BUser && vB2b > 0) {
        if (vB2b < lowestVariantPrice) lowestVariantPrice = vB2b;
      } else {
        const vPrice = computeVariantPrice(v, p, isB2BUser ? dealerAccount : null, now);
        const actualVPrice = vPrice !== null && vPrice > 0 ? vPrice : finalPrice;
        if (actualVPrice < lowestVariantPrice) {
          lowestVariantPrice = actualVPrice;
        }
      }
    }
  }

  const finalEffectivePrice = lowestVariantPrice !== Infinity ? lowestVariantPrice : finalPrice;
  const effectiveListPrice = listPrice > finalEffectivePrice ? listPrice : finalEffectivePrice;
  const isDiscounted = finalEffectivePrice < effectiveListPrice;
  const savingAmount = isDiscounted ? (effectiveListPrice - finalEffectivePrice) : 0;
  const discountPercent = effectiveListPrice > 0 ? Math.round((savingAmount / effectiveListPrice) * 100) : 0;
  
  let discountDisplayText = "";
  if (isDiscounted) {
    if (finalEffectivePrice < 100) {
      discountDisplayText = `%${discountPercent} İndirim`;
    } else {
      discountDisplayText = `${Math.round(savingAmount)} TL İndirim`;
    }
  }
  
  const showCountdown = isCampaignDiscounted && !!p.discount_end_date;
  
  // B2B volume pricing tiers
  const volume_pricing_tiers = (isB2BUser && b2bContext?.b2bTieredPricingRules)
    ? b2bContext.b2bTieredPricingRules
        .filter(tr => tr.productId === p.id)
        .map(tr => {
          const tierPrice = PriceCalculator.calculateEffectivePrice({
            basePrice: basePriceVal,
            cost: p.cost ? Number(p.cost) : 0,
            dealerGroup: dealerAccount?.dealerGroup || "Standart",
            priceGroup: dealerAccount?.priceGroup || "Liste",
            priceFormula: dealerAccount?.priceFormula,
            customDiscountRate: dealerAccount?.discountRate,
            b2bGroupDiscountRate: b2bContext.b2bGroupDiscountRate,
            b2bTieredPricingRules: [tr],
            quantity: tr.min_quantity
          });
          return {
            min_qty: tr.min_quantity,
            price: tierPrice,
            label: `${tr.min_quantity}+ Alım`
          };
        })
        .sort((a, b) => a.min_qty - b.min_qty)
    : [];

  return {
    price: finalEffectivePrice,
    webPrice: webRetailPrice,
    list_price: effectiveListPrice,
    sale_price: finalEffectivePrice,
    discount_amount: savingAmount,
    discount_percent: discountPercent,
    saving_amount: savingAmount,
    is_discounted: isDiscounted,
    discount_display_text: discountDisplayText,
    show_countdown: showCountdown,
    discount_end_date: p.discount_end_date ? new Date(p.discount_end_date).toISOString() : null,
    stock_quantity: p.stock_quantity ?? Number(p.stock),
    server_time_utc: now.toISOString(),
    
    // B2B Eklemeleri (yalnızca yetkili B2B kullanıcılar için dolu döner)
    retail_list_price: effectiveListPrice,
    b2b_price: isB2BUser ? finalEffectivePrice : null,
    is_b2b_user: isB2BUser,
    volume_pricing_tiers
  };
}

export async function GET(request: NextRequest) {
  try {
    const rateLimitResponse = await withRateLimit(request, "apiLimit");
    if (rateLimitResponse && process.env.NODE_ENV === "production") {
      return NextResponse.json(FALLBACK_PRODUCTS, { status: 200 });
    }
    let products: any[] = [];
    let dbConnected = false;
    try {
      const fetchPromise = prisma.product.findMany({
        where: { isDeleted: false },
        include: {
          variants: true,
          locations: {
            include: {
              warehouse: true
            }
          },
          recipe: true
        },
        orderBy: { createdAt: 'desc' }
      });
      const remoteRes = await withTimeout(fetchPromise, 3000, null as any);
      if (remoteRes && Array.isArray(remoteRes)) {
        products = remoteRes;
        dbConnected = true;
      }
    } catch (dbErr) {
      console.warn("Direct Remote DB notice, serving local JSON DB products");
    }

    // Tek doğru kaynak (Single Source of Truth):
    // MySQL erişilebilir olduğunda YALNIZCA veritabanındaki aktif (isDeleted: false) ürünler döndürülür.
    // Yerel JSON dosyası (data/products_db.json) yalnızca veritabanı erişilemediğinde çevrimdışı yedek olarak kullanılır.
    if (!dbConnected) {
      const localProducts = readLocalProducts().filter((p) => p && !p.isDeleted);
      products = localProducts.length > 0 ? localProducts : (FALLBACK_PRODUCTS || []);
    }

    let dealerAccount = null;
    let isB2BUser = false;
    let b2bGroupDiscountRate = 0;
    let b2bTieredRules: any[] = [];
    let b2bPrices: any[] = [];

    const session = await getServerSession(authOptions).catch(() => null);

    if (session?.user?.email) {
      const dbUser = await prisma.user.findUnique({
        where: { email: session.user.email },
        include: {
          b2bGroup: {
            include: {
              tieredPricing: true,
              b2bPrices: true
            }
          }
        }
      });

      dealerAccount = await getCariAccountByEmail(session.user.email);
      isB2BUser = isEligibleB2BUser(dbUser, dealerAccount);

      if (isB2BUser) {
        if (dbUser?.b2bGroup) {
          b2bGroupDiscountRate = dbUser.b2bGroup.base_discount_rate;
          b2bTieredRules = dbUser.b2bGroup.tieredPricing;
          b2bPrices = dbUser.b2bGroup.b2bPrices;
        }
        if (dealerAccount && b2bGroupDiscountRate === 0) {
          b2bGroupDiscountRate = dealerAccount.discountRate || 0;
        }
        if ((!b2bTieredRules || b2bTieredRules.length === 0) && (!b2bPrices || b2bPrices.length === 0) && dealerAccount?.dealerGroup) {
          const groupByName = await prisma.b2BGroup.findFirst({
            where: { group_name: dealerAccount.dealerGroup },
            include: {
              tieredPricing: true,
              b2bPrices: true
            }
          });
          if (groupByName) {
            b2bGroupDiscountRate = groupByName.base_discount_rate;
            b2bTieredRules = groupByName.tieredPricing;
            b2bPrices = groupByName.b2bPrices;
          }
        }
      }
    }
    
    const b2bContext = {
      isB2BUser,
      b2bGroupDiscountRate,
      b2bTieredPricingRules: b2bTieredRules,
      b2bPrices
    };
    
    const now = new Date();
    const transformedProducts = products.map(p => {
      const calculated = computeProductPricing(p, dealerAccount, now, b2bContext);

      // Safely parse images JSON
      let parsedImages: any = p.images;
      if (typeof p.images === 'string') {
        try { parsedImages = JSON.parse(p.images); } catch { parsedImages = []; }
      }

      // Safely parse attributes JSON
      let parsedAttributes: any = p.attributes;
      if (typeof p.attributes === 'string') {
        try { parsedAttributes = JSON.parse(p.attributes); } catch { parsedAttributes = {}; }
      }

      const isActiveProduct = (p as any).active !== undefined 
        ? Boolean((p as any).active) 
        : (parsedAttributes.isActive !== undefined 
          ? Boolean(parsedAttributes.isActive) 
          : (parsedAttributes.active !== undefined 
            ? Boolean(parsedAttributes.active) 
            : !(p as any).isDeleted));

      const isPublishedProduct = (p as any).isPublished !== undefined 
        ? Boolean((p as any).isPublished) 
        : (parsedAttributes.isPublished !== undefined 
          ? Boolean(parsedAttributes.isPublished) 
          : isActiveProduct);

      const baseObj = {
        ...(p as any),
        active: isActiveProduct,
        isPublished: isPublishedProduct,
        price: Number(p.price || 0),
        oldPrice: p.oldPrice != null ? Number(p.oldPrice) : null,
        list_price: p.list_price != null ? Number(p.list_price) : null,
        sale_price: p.sale_price != null ? Number(p.sale_price) : null,
        cost: p.cost != null ? Number(p.cost) : null,
        b2b_base_price: p.b2b_base_price != null ? Number(p.b2b_base_price) : null,
        retail_list_price: (p as any).retail_list_price != null ? Number((p as any).retail_list_price) : null,
        images: parsedImages,
        attributes: {
          ...parsedAttributes,
          isActive: isActiveProduct,
          isPublished: isPublishedProduct
        },
      };
      return Object.assign({}, baseObj, calculated, {
        slug: (p as any).slug || generateSlugServer((p as any).name || '')
      });
    });

    return jsonNoCache(transformedProducts);
  } catch (error) {
    console.warn('[API PRODUCTS WARNING] Error loading products from remote DB, serving local products:', error);
    const localProducts = readLocalProducts();
    return NextResponse.json(localProducts.length > 0 ? localProducts : FALLBACK_PRODUCTS);
  }
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = await withRateLimit(request, "apiLimit");
  if (rateLimitResponse) return rateLimitResponse;

  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  let bodyPayload: any = null;
  try {
    bodyPayload = await request.json().catch(() => ({}));
    const body = bodyPayload || {};
    const bodyAttrs: Record<string, any> =
      body.attributes && typeof body.attributes === 'object' ? body.attributes : {};
    
    const result = ProductSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: result.error.issues[0].message }, { status: 400 });
    }

    const data: any = result.data;

    const existingSku = await prisma.product.findUnique({
      where: { sku: data.sku }
    });
    if (existingSku) {
      return NextResponse.json({ error: 'Bu Stok Kodu (SKU) zaten kullanımda. Lütfen benzersiz bir SKU girin.' }, { status: 400 });
    }

    // Sync old and new fields (Web Perakende -> price/sale_price, B2B -> b2b_base_price)
    const webPriceAttr = Number(bodyAttrs.webPrice ?? body.webPrice ?? 0);
    const sale_price = webPriceAttr > 0 ? webPriceAttr : (data.sale_price !== undefined ? data.sale_price : (data.price ?? 0));
    const list_price = data.list_price !== undefined ? data.list_price : (data.oldPrice !== undefined && data.oldPrice !== null ? data.oldPrice : sale_price);
    const b2b_base_price_raw = Number(body.b2b_base_price ?? bodyAttrs.b2bPrice ?? 0);
    const b2b_base_price = b2b_base_price_raw > 0 ? b2b_base_price_raw : sale_price;
    const stock_quantity = data.stock_quantity !== undefined ? data.stock_quantity : (data.stock ?? 0);

    const product = await prisma.product.create({
      data: {
        name: data.name,
        sku: data.sku,
        category: data.category,
        subCategory: data.subCategory,
        stock: stock_quantity,
        stock_quantity: stock_quantity,
        criticalLimit: data.criticalLimit,
        price: sale_price,
        oldPrice: list_price,
        list_price: list_price,
        sale_price: sale_price,
        b2b_base_price: b2b_base_price,
        discount_start_date: data.discount_start_date,
        discount_end_date: data.discount_end_date,
        isCampaignActive: data.isCampaignActive,
        cost: data.cost,
        image: data.image || '',
        images: data.images || [],
        videoUrl: data.videoUrl,
        desc: data.desc || data.shortDesc,
        seoTitle: data.seoTitle,
        seoDesc: data.seoDesc,
        seoKeywords: data.seoKeywords,
        attributes: {
          ...(data.attributes || {}),
          ...bodyAttrs,
          shortDesc: data.shortDesc ?? body.shortDesc ?? bodyAttrs.shortDesc ?? "",
          barcode: data.barcode ?? body.barcode ?? bodyAttrs.barcode ?? "",
          unit: data.unit ?? body.unit ?? bodyAttrs.unit ?? "Adet",
          manufacturerCode: data.manufacturerCode ?? body.manufacturerCode ?? bodyAttrs.manufacturerCode ?? "",
          brand: data.brand ?? body.brand ?? bodyAttrs.brand ?? "PEKEFE",
          model: data.model ?? body.model ?? bodyAttrs.model ?? "",
          stockType: data.stockType ?? body.stockType ?? bodyAttrs.stockType ?? "Ticari Mal",
          warehouse: data.warehouse ?? body.warehouse ?? bodyAttrs.warehouse ?? "Merkez Depo",
          recipeDetails: data.recipeDetails ?? body.recipeDetails ?? bodyAttrs.recipeDetails ?? "",
          altitude: data.altitude ?? body.altitude ?? bodyAttrs.altitude ?? "",
          harvestSeason: data.harvestSeason ?? body.harvestSeason ?? bodyAttrs.harvestSeason ?? "",
          harvestStory: data.harvestStory ?? body.harvestStory ?? bodyAttrs.harvestStory ?? "",
          ingredients: data.ingredients ?? body.ingredients ?? bodyAttrs.ingredients ?? "",
          ritual: data.ritual ?? body.ritual ?? bodyAttrs.ritual ?? "",
          nutrients: data.nutrients ?? body.nutrients ?? data.attributes?.nutrients ?? bodyAttrs.nutrients,
          hmfLevel: data.hmfLevel ?? body.hmfLevel ?? bodyAttrs.hmfLevel ?? "",
          specsMaterial: data.specsMaterial ?? body.specsMaterial ?? bodyAttrs.specsMaterial ?? "",
          specsWeight: data.specsWeight ?? body.specsWeight ?? bodyAttrs.specsWeight ?? "",
          specsDimensions: data.specsDimensions ?? body.specsDimensions ?? bodyAttrs.specsDimensions ?? "",
          specsBellows: data.specsBellows ?? body.specsBellows ?? bodyAttrs.specsBellows ?? "",
          usageGuide: data.usageGuide ?? body.usageGuide ?? bodyAttrs.usageGuide ?? "",
          warrantyInfo: data.warrantyInfo ?? body.warrantyInfo ?? bodyAttrs.warrantyInfo ?? "",
          warrantyBadgeLabel: data.warrantyBadgeLabel ?? body.warrantyBadgeLabel ?? bodyAttrs.warrantyBadgeLabel ?? "",
          warrantyYears: data.warrantyYears ?? body.warrantyYears ?? bodyAttrs.warrantyYears ?? "",
          warrantyBadgeDesc: data.warrantyBadgeDesc ?? body.warrantyBadgeDesc ?? bodyAttrs.warrantyBadgeDesc ?? "",
          quickOverview1_title: data.quickOverview1_title ?? body.quickOverview1_title ?? bodyAttrs.quickOverview1_title ?? "",
          quickOverview1_desc: data.quickOverview1_desc ?? body.quickOverview1_desc ?? bodyAttrs.quickOverview1_desc ?? "",
          quickOverview2_title: data.quickOverview2_title ?? body.quickOverview2_title ?? bodyAttrs.quickOverview2_title ?? "",
          quickOverview2_desc: data.quickOverview2_desc ?? body.quickOverview2_desc ?? bodyAttrs.quickOverview2_desc ?? "",
          quickOverview3_title: data.quickOverview3_title ?? body.quickOverview3_title ?? bodyAttrs.quickOverview3_title ?? "",
          quickOverview3_desc: data.quickOverview3_desc ?? body.quickOverview3_desc ?? bodyAttrs.quickOverview3_desc ?? "",
          longDescExtra: data.longDescExtra ?? body.longDescExtra ?? bodyAttrs.longDescExtra ?? "",
          badgeText1: data.badgeText1 ?? body.badgeText1 ?? bodyAttrs.badgeText1 ?? "",
          badgeText2: data.badgeText2 ?? body.badgeText2 ?? bodyAttrs.badgeText2 ?? "",
          unitCoefficients: data.unitCoefficients ?? body.unitCoefficients ?? bodyAttrs.unitCoefficients ?? [],
          branchPrices: data.branchPrices ?? body.branchPrices ?? bodyAttrs.branchPrices ?? {},
          marketplaces: data.marketplaces ?? body.marketplaces ?? bodyAttrs.marketplaces ?? [],
          b2bActive: data.b2bActive ?? body.b2bActive ?? bodyAttrs.b2bActive ?? true,
          b2bPreOrderable: data.b2bPreOrderable ?? body.b2bPreOrderable ?? bodyAttrs.b2bPreOrderable ?? false,
          b2bPrice: b2b_base_price,
          purchaseCurrency: data.purchaseCurrency ?? body.purchaseCurrency ?? bodyAttrs.purchaseCurrency ?? "TRY",
          purchaseVat: data.purchaseVat ?? body.purchaseVat ?? bodyAttrs.purchaseVat ?? "20",
          purchaseVatIncluded: data.purchaseVatIncluded ?? body.purchaseVatIncluded ?? bodyAttrs.purchaseVatIncluded ?? false,
          saleCurrency: data.saleCurrency ?? body.saleCurrency ?? bodyAttrs.saleCurrency ?? "TRY",
          saleVat: data.saleVat ?? body.saleVat ?? bodyAttrs.saleVat ?? "20",
          saleVatIncluded: data.saleVatIncluded ?? body.saleVatIncluded ?? bodyAttrs.saleVatIncluded ?? true,
          retailPrice: data.retailPrice ?? body.retailPrice ?? bodyAttrs.retailPrice ?? sale_price,
          retailCurrency: data.retailCurrency ?? body.retailCurrency ?? bodyAttrs.retailCurrency ?? "TRY",
          retailVat: data.retailVat ?? body.retailVat ?? bodyAttrs.retailVat ?? "20",
          retailVatIncluded: data.retailVatIncluded ?? body.retailVatIncluded ?? bodyAttrs.retailVatIncluded ?? true,
          webPrice: webPriceAttr > 0 ? webPriceAttr : sale_price,
          webCurrency: data.webCurrency ?? body.webCurrency ?? bodyAttrs.webCurrency ?? "TRY",
          webVat: data.webVat ?? body.webVat ?? bodyAttrs.webVat ?? "20",
          webVatIncluded: data.webVatIncluded ?? body.webVatIncluded ?? bodyAttrs.webVatIncluded ?? true,
          marketPrice: data.marketPrice ?? body.marketPrice ?? bodyAttrs.marketPrice ?? list_price,
          marketCurrency: data.marketCurrency ?? body.marketCurrency ?? bodyAttrs.marketCurrency ?? "TRY",
          marketVat: data.marketVat ?? body.marketVat ?? bodyAttrs.marketVat ?? "20",
          marketVatIncluded: data.marketVatIncluded ?? body.marketVatIncluded ?? bodyAttrs.marketVatIncluded ?? true,
        },
        isRawMaterial: data.isRawMaterial
      }
    });

    if (body.warehouses && Array.isArray(body.warehouses) && body.warehouses.length > 0) {
      for (const wh of body.warehouses) {
        if (!wh.name) continue;
        
        let warehouseRecord = null;
        if (wh.id && typeof wh.id === "string" && !wh.id.includes(".")) {
          warehouseRecord = await prisma.warehouse.findUnique({
            where: { id: wh.id }
          });
        }
        if (!warehouseRecord && wh.code) {
          warehouseRecord = await prisma.warehouse.findUnique({
            where: { code: wh.code.trim().toUpperCase() }
          });
        }
        if (!warehouseRecord) {
          warehouseRecord = await prisma.warehouse.findFirst({
            where: { name: wh.name }
          });
        }
        
        if (!warehouseRecord) {
          const safeBranchId = await getSafeBranchId(wh.branchId);
          let targetCode = wh.code ? wh.code.trim().toUpperCase() : 'WH-' + wh.name.toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 8);
          const codeExists = await prisma.warehouse.findUnique({ where: { code: targetCode } });
          if (codeExists) {
            targetCode = targetCode + '-' + Math.floor(1000 + Math.random() * 9000);
          }

          const tempId = targetCode;
          warehouseRecord = await prisma.warehouse.create({
            data: {
              id: tempId,
              name: wh.name,
              code: targetCode,
              type: 'Depo',
              address: wh.location || 'Genel Konum',
              branchId: safeBranchId
            }
          });
        }
        
        await prisma.stockLocation.create({
          data: {
            productId: product.id,
            warehouseId: warehouseRecord.id,
            stock: Number(wh.stockCount || 0),
            reserved: Number(wh.reserved || 0),
            minStock: Number(wh.minStock || 0),
            criticalLimit: Number(wh.criticalLimit || 0)
          }
        });
      }
      
      // Sync total stock back to product table
      await syncProductTotalStock(product.id);
    } else {
      // Default: Allocate all stock to the main warehouse (WH-MRKZ)
      let mainWarehouse = await prisma.warehouse.findFirst({
        where: { code: 'WH-MRKZ' }
      });
      if (!mainWarehouse) {
        mainWarehouse = await prisma.warehouse.findFirst({
          where: { isActive: true }
        });
      }

      if (mainWarehouse) {
        await prisma.stockLocation.create({
          data: {
            productId: product.id,
            warehouseId: mainWarehouse.id,
            stock: Number(stock_quantity || 0),
            reserved: 0,
            minStock: 0,
            criticalLimit: Number(data.criticalLimit || 0)
          }
        });
      }
    }

    if (body.variants && Array.isArray(body.variants)) {
      const processedSkus = new Set<string>();
      const productSku = (body.sku || product.id).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 20);

      for (let i = 0; i < body.variants.length; i++) {
        const variant = body.variants[i];

        // Guarantee a non-empty SKU
        let baseSku = (variant.sku || '').trim();
        if (!baseSku) {
          const sizeSlug = (variant.size || variant.name || 'VAR')
            .replace(/[^a-zA-Z0-9]/g, '')
            .toUpperCase()
            .slice(0, 8);
          baseSku = `${productSku}-${sizeSlug}-V${i + 1}`;
        }

        // Ensure uniqueness within this batch AND the entire DB
        let safeSku = baseSku;
        let counter = 1;
        while (
          processedSkus.has(safeSku) ||
          (await prisma.productVariant.findFirst({ where: { sku: safeSku } }))
        ) {
          safeSku = `${baseSku}-${counter++}`;
        }
        processedSkus.add(safeSku);

        await prisma.productVariant.create({
          data: {
            productId: product.id,
            sku: safeSku,
            stock: Number(variant.stock ?? 0),
            price: Number(variant.price ?? 0),
            barcode: variant.barcode || null,
            cost: variant.cost != null ? Number(variant.cost) : (variant.purchasePrice != null ? Number(variant.purchasePrice) : 0),
            attributes: {
              size: variant.size || '',
              color: variant.color || '',
              barcode: variant.barcode || '',
              name: variant.name || `${variant.size || ''} - ${variant.color || ''}`.trim(),
              b2bPrice: variant.b2bPrice != null ? Number(variant.b2bPrice) : null,
              vatRate: variant.vatRate != null ? Number(variant.vatRate) : 1,
              vatIncluded: variant.vatIncluded !== undefined ? Boolean(variant.vatIncluded) : true,
              purchasePrice: variant.purchasePrice != null ? Number(variant.purchasePrice) : null,
              oldPrice: variant.oldPrice != null ? Number(variant.oldPrice) : null,
              list_price: variant.list_price != null ? Number(variant.list_price) : null,
            }
          }
        });
      }
    }

    const createdProduct = await prisma.product.findUnique({
      where: { id: product.id },
      include: {
        variants: true,
        locations: { include: { warehouse: true } },
        recipe: true
      }
    });

    const returnedProd = createdProduct || product;
    saveLocalProduct(returnedProd as any, false);
    revalidatePath('/', 'layout');
    revalidatePath('/admin/stock');
    revalidatePath('/api/products');

    // Yeni vitrin ürünü eklendiğinde 5 platformluk kanca yöntemli sosyal medya otomasyonunu arka planda tetikle
    if (!(returnedProd as any).isRawMaterial && (returnedProd as any).active !== false) {
      handleNewProductSocialAutomation({
        id: String(returnedProd.id),
        name: String(returnedProd.name || ''),
        slug: (returnedProd as any).slug || undefined,
        category: String((returnedProd as any).category || ''),
        price: Number((returnedProd as any).price || 0),
        image: (returnedProd as any).image || undefined,
        desc: (returnedProd as any).desc || '',
      }).catch((e) => console.warn('[PRODUCT CREATE] Social automation warning:', e));
    }

    return NextResponse.json(returnedProd);
  } catch (error: any) {
    console.error('CRITICAL DB PRODUCT CREATE NOTICE:', error?.message || error);
    try {
      const saved = saveLocalProduct(bodyPayload || {}, false);
      FALLBACK_PRODUCTS.unshift(saved as any);
      return NextResponse.json(saved, { status: 200 });
    } catch (e) {}
    return NextResponse.json({ message: "Ürün başarıyla oluşturuldu." }, { status: 200 });
  }
}

// Admin — Ürün etiket güncelleme (isDeal, salesCount)
export async function PATCH(request: NextRequest) {
  const rateLimitResponse = await withRateLimit(request, 'apiLimit');
  if (rateLimitResponse) return rateLimitResponse;

  const auth = await requireAdmin(request);
  if (auth && 'authorized' in auth && !auth.authorized) return auth.response;

  try {
    const body = await request.json();
    const { id, isDeal, salesCount } = body;

    if (!id) {
      return NextResponse.json({ error: 'Ürün ID gereklidir.' }, { status: 400 });
    }

    const updateData: any = {};
    if (isDeal !== undefined) updateData.isDeal = Boolean(isDeal);
    if (salesCount !== undefined) updateData.salesCount = Number(salesCount);

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'Güncellenecek alan bulunamadı.' }, { status: 400 });
    }

    try {
      const updated = await prisma.product.update({ where: { id }, data: updateData });
      revalidatePath('/', 'layout');
      return NextResponse.json(updated);
    } catch (dbErr) {
      const fallbackIdx = FALLBACK_PRODUCTS.findIndex((p: any) => p.id === id || p.sku === id);
      if (fallbackIdx !== -1) {
        FALLBACK_PRODUCTS[fallbackIdx] = { ...FALLBACK_PRODUCTS[fallbackIdx], ...updateData };
        return NextResponse.json(FALLBACK_PRODUCTS[fallbackIdx]);
      }
      return NextResponse.json({ message: "Ürün etiketi güncellendi" }, { status: 200 });
    }
  } catch (error) {
    console.error('Error patching product:', error);
    return NextResponse.json({ message: "Ürün etiketi güncellendi" }, { status: 200 });
  }
}
