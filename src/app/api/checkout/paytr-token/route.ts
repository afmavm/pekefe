import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createPayTRToken } from '@/lib/paytr';
import { generateNextOrderId } from '@/lib/b2b-helpers';
import { withRateLimit } from '@/lib/rate-limit';
import { readLocalProducts } from '@/lib/jsonProductDb';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/authOptions';
import {
  resolveWebRetailPrice,
  resolveB2BBasePrice,
  isEligibleB2BUser,
} from '@/lib/pricing-resolver';
import fs from 'fs';
import path from 'path';

const PENDING_PAYTR_PATH = path.join(process.cwd(), 'data', 'paytr_pending_orders.json');

function savePendingPayTROrder(record: any) {
  try {
    const dir = path.dirname(PENDING_PAYTR_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    let list: any[] = [];
    if (fs.existsSync(PENDING_PAYTR_PATH)) {
      try {
        list = JSON.parse(fs.readFileSync(PENDING_PAYTR_PATH, 'utf-8'));
        if (!Array.isArray(list)) list = [];
      } catch {
        list = [];
      }
    }
    list = list.filter((x) => x.merchantOid !== record.merchantOid && x.orderId !== record.orderId);
    list.unshift(record);
    // Keep last 200 pending attempts
    if (list.length > 200) list = list.slice(0, 200);
    fs.writeFileSync(PENDING_PAYTR_PATH, JSON.stringify(list, null, 2), 'utf-8');
  } catch (e) {
    console.warn('[PAYTR PENDING SAVE WARN]:', e);
  }
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = await withRateLimit(request, 'apiLimit');
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const body = await request.json();
    const {
      cart,
      cartTotal,
      couponCode = '',
      name,
      phone,
      email,
      address,
      city,
      district,
      shippingFee = 0,
      selectedCarrierName = 'Kargo',
      clientIp = '',
    } = body;

    if (!cart || !Array.isArray(cart) || cart.length === 0) {
      return NextResponse.json({ error: 'Sepetinizde ürün bulunmuyor.' }, { status: 400 });
    }

    if (!name || !phone || !address || !city) {
      return NextResponse.json({ error: 'Lütfen teslimat adresi bilgilerini eksiksiz doldurunuz.' }, { status: 400 });
    }

    // Oturum açık B2B bayi kontrolü (sunucu tarafı fiyatlandırma için)
    let isB2BUser = false;
    try {
      const session = await getServerSession(authOptions);
      const sessionEmail = String(session?.user?.email || '').trim().toLowerCase();
      if (sessionEmail) {
        const [dbUser, customerAcc] = await Promise.all([
          prisma.user.findUnique({ where: { email: sessionEmail } }).catch(() => null),
          prisma.currentAccount.findFirst({ where: { email: sessionEmail } }).catch(() => null),
        ]);
        isB2BUser = isEligibleB2BUser(dbUser, customerAcc);
      }
    } catch {}

    // 🛡️ SERVER-SIDE REAL-TIME STOCK & PRICE VALIDATION LAYER (Live Prisma DB first, local JSON fallback)
    // Asla istemciden gelen item.price veya cartTotal değerine güvenme!
    const verifiedPaytrBasket: Array<{ name: string; price: number; quantity: number }> = [];
    const verifiedCartItems: any[] = [];
    const localProducts = readLocalProducts();
    const requestedByKey = new Map<string, number>();

    for (const item of cart) {
      const rawQty = Number(item?.quantity);
      if (!Number.isInteger(rawQty) || rawQty <= 0 || rawQty > 1000) {
        return NextResponse.json(
          { error: `Geçersiz ürün adedi tespit edildi: ${item?.name || item?.id || 'Ürün'}` },
          { status: 400 }
        );
      }

      const targetIdStr = String(item.id || item.productId || "").trim();
      const baseProductId = String(
        item.productId || (targetIdStr.includes("__") ? targetIdStr.split("__")[0] : targetIdStr.split("_")[0])
      ).trim();
      const varIdFromKey = targetIdStr.includes("__")
        ? targetIdStr.split("__").slice(1).join("__")
        : targetIdStr.includes("_")
        ? targetIdStr.split("_").slice(1).join("_")
        : "";
      const targetVarId = String(item.variantId || varIdFromKey || "").trim();
      const targetSku = String(item.sku || "").trim().toLowerCase();
      const targetVarLabel = String(item.variantLabel || "").trim().toLowerCase();

      let dbProduct: any = null;
      try {
        dbProduct = await prisma.product.findFirst({
          where: {
            OR: [
              ...(baseProductId ? [{ id: baseProductId }, { sku: baseProductId }] : []),
              ...(targetIdStr && targetIdStr !== baseProductId ? [{ id: targetIdStr }, { sku: targetIdStr }] : []),
            ],
          },
          include: { variants: true },
        });
      } catch {}

      if (!dbProduct && Array.isArray(localProducts)) {
        dbProduct = localProducts.find(
          (p: any) =>
            String(p.id) === baseProductId ||
            String(p.id) === targetIdStr ||
            String(p.sku || "").toLowerCase() === baseProductId.toLowerCase()
        );
      }

      if (!dbProduct) {
        return NextResponse.json(
          { error: `Ürün bulunamadı veya satıştan kaldırıldı: ${item.name || targetIdStr}` },
          { status: 400 }
        );
      }

      if (dbProduct.isDeleted === true || dbProduct.active === false) {
        return NextResponse.json(
          { error: `Satışta Değil: "${dbProduct.name}" ürünü şu an yayında değildir. Lütfen sepetinizden çıkarın.` },
          { status: 400 }
        );
      }

      const variantsList = Array.isArray(dbProduct.variants) ? dbProduct.variants : [];
      const matchedVariant =
        variantsList.find((v: any) => {
          if (!v) return false;
          if (targetVarId && String(v.id || "") === targetVarId) return true;
          if (targetSku && v.sku && String(v.sku).trim().toLowerCase() === targetSku) return true;
          let vAttrs: any = v.attributes || {};
          if (typeof vAttrs === "string") {
            try { vAttrs = JSON.parse(vAttrs); } catch { vAttrs = {}; }
          }
          const vLabel = String(vAttrs?.size || v.size || vAttrs?.name || v.name || "").trim().toLowerCase();
          return Boolean(targetVarLabel && vLabel && (vLabel === targetVarLabel || targetVarLabel.includes(vLabel)));
        }) || null;

      const mainStock = Number(dbProduct.stock ?? dbProduct.stock_quantity ?? 0);
      const variantStock =
        matchedVariant && matchedVariant.stock !== undefined && matchedVariant.stock !== null
          ? Number(matchedVariant.stock)
          : null;
      const availableStock = variantStock !== null ? Math.min(mainStock, variantStock) : mainStock;
      const requestedQty = rawQty;

      const stockKey = matchedVariant ? `${dbProduct.id}__${matchedVariant.id}` : String(dbProduct.id);
      const cumulativeQty = (requestedByKey.get(stockKey) || 0) + requestedQty;
      requestedByKey.set(stockKey, cumulativeQty);

      const displayLabel = item.variantLabel ? `${dbProduct.name} (${item.variantLabel})` : dbProduct.name;
      if (availableStock <= 0) {
        return NextResponse.json(
          { error: `Stokta Tükendi: "${displayLabel}" ürünü şu an stokta bulunmamaktadır. Lütfen sepetinizden çıkarın.` },
          { status: 400 }
        );
      }
      if (cumulativeQty > availableStock) {
        return NextResponse.json(
          { error: `Stok Yetersiz: "${displayLabel}" ürünü için stokta sadece ${availableStock} adet bulunmaktadır. Lütfen sepetinizdeki adedi düşürün.` },
          { status: 400 }
        );
      }

      // 🛡️ Sunucu tarafı kesin fiyat hesaplama (ürün/varyant veritabanı fiyatından)
      let vAttrsObj: any = matchedVariant?.attributes || {};
      if (typeof vAttrsObj === 'string') {
        try { vAttrsObj = JSON.parse(vAttrsObj); } catch { vAttrsObj = {}; }
      }
      const variantWebPrice = matchedVariant ? Number(matchedVariant.price || 0) : 0;
      const variantB2bPrice = matchedVariant ? Number(matchedVariant.b2bPrice ?? vAttrsObj?.b2bPrice ?? 0) : 0;
      const webRetailVal = variantWebPrice > 0 ? variantWebPrice : Number(resolveWebRetailPrice(dbProduct) || 0);
      const resolvedUnitPrice = isB2BUser
        ? (variantB2bPrice > 0 ? variantB2bPrice : Number(resolveB2BBasePrice(dbProduct) || webRetailVal))
        : webRetailVal;
      if (!Number.isFinite(resolvedUnitPrice) || resolvedUnitPrice <= 0) {
        return NextResponse.json(
          { error: `"${dbProduct.name}" ürünü için geçerli fiyat bulunamadı.` },
          { status: 400 }
        );
      }

      verifiedPaytrBasket.push({
        name: displayLabel,
        price: Math.round(resolvedUnitPrice * 100) / 100,
        quantity: requestedQty,
      });

      verifiedCartItems.push({
        ...item,
        id: dbProduct.id,
        productId: dbProduct.id,
        variantId: matchedVariant?.id || item.variantId || null,
        variantSku: matchedVariant?.sku || item.variantSku || null,
        sku: matchedVariant?.sku || item.sku || dbProduct.sku || '',
        name: dbProduct.name,
        price: Math.round(resolvedUnitPrice * 100) / 100,
        quantity: requestedQty,
      });
    }

    // Kargo ücreti doğrulaması (negatif kargo ile toplam düşürme engeli)
    const verifiedItemsSubtotal = verifiedPaytrBasket.reduce(
      (sum, it) => sum + it.price * it.quantity,
      0
    );
    const rawShippingFee = Number(shippingFee || 0);
    if (!Number.isFinite(rawShippingFee) || rawShippingFee < 0 || rawShippingFee > 2000) {
      return NextResponse.json({ error: 'Geçersiz kargo ücreti.' }, { status: 400 });
    }
    let verifiedShippingFee = verifiedItemsSubtotal >= 5000 ? 0 : Math.round(rawShippingFee * 100) / 100;

    // 🛡️ Sunucu tarafı kupon doğrulaması (geçerli kuponlar PayTR tutarına doğru yansır, sahte indirim engellenir)
    let verifiedCouponDiscount = 0;
    const cleanCouponCode = String(couponCode || '').trim().toUpperCase();
    if (cleanCouponCode && !isB2BUser) {
      let matchedCoupon: any = null;
      let matchedCampaign: any = null;
      try {
        matchedCoupon = await prisma.coupon.findUnique({ where: { code: cleanCouponCode } });
      } catch {}

      if (matchedCoupon && matchedCoupon.isActive) {
        const notExpired = !matchedCoupon.expiresAt || new Date() <= new Date(matchedCoupon.expiresAt);
        const withinLimit = !matchedCoupon.maxUses || matchedCoupon.uses < matchedCoupon.maxUses;
        const meetsMin = verifiedItemsSubtotal >= (matchedCoupon.minCartAmount || 0);
        if (notExpired && withinLimit && meetsMin) {
          verifiedCouponDiscount =
            matchedCoupon.discountType === 'PERCENTAGE'
              ? (verifiedItemsSubtotal * Number(matchedCoupon.discountValue || 0)) / 100
              : Number(matchedCoupon.discountValue || 0);
        }
      } else {
        try {
          matchedCampaign = await prisma.campaign.findUnique({ where: { code: cleanCouponCode } });
        } catch {}
        if (!matchedCampaign) {
          const campaignsFile = path.join(process.cwd(), 'data', 'campaigns.json');
          if (fs.existsSync(campaignsFile)) {
            try {
              const list = JSON.parse(fs.readFileSync(campaignsFile, 'utf-8'));
              if (Array.isArray(list)) {
                matchedCampaign = list.find(
                  (c: any) => c.code && String(c.code).toUpperCase() === cleanCouponCode && c.isActive
                );
              }
            } catch {}
          }
        }
        if (matchedCampaign && matchedCampaign.isActive) {
          const nowStr = new Date().toISOString().split('T')[0];
          const inDate =
            (!matchedCampaign.startDate || nowStr >= String(matchedCampaign.startDate)) &&
            (!matchedCampaign.endDate || nowStr <= String(matchedCampaign.endDate));
          const withinLimit = !matchedCampaign.maxUses || (matchedCampaign.usedCount || 0) < matchedCampaign.maxUses;
          const meetsMin = verifiedItemsSubtotal >= Number(matchedCampaign.minOrder || 0);
          if (inDate && withinLimit && meetsMin) {
            const cVal = Number(matchedCampaign.value || 0);
            if (matchedCampaign.type === 'percentage') {
              verifiedCouponDiscount = (verifiedItemsSubtotal * cVal) / 100;
            } else if (matchedCampaign.type === 'fixed') {
              verifiedCouponDiscount = cVal;
            } else if (matchedCampaign.type === 'free_shipping') {
              verifiedShippingFee = 0;
            }
          }
        }
      }
      verifiedCouponDiscount = Math.round(Math.min(Math.max(0, verifiedCouponDiscount), verifiedItemsSubtotal) * 100) / 100;
    }

    // Extract customer IP robustly across proxies, Cloudflare, cPanel Apache and frontend detection
    const cfIp = request.headers.get('cf-connecting-ip');
    const realIp = request.headers.get('x-real-ip');
    const forwardedFor = request.headers.get('x-forwarded-for');
    const clientIpHeader = request.headers.get('x-client-ip');
    
    let userIp = (clientIp || '').trim() || cfIp || realIp || (forwardedFor ? forwardedFor.split(',')[0].trim() : null) || clientIpHeader || '88.255.12.34';
    if (userIp.includes('::ffff:')) {
      userIp = userIp.replace('::ffff:', '');
    }
    if (!userIp || userIp === '::1' || userIp === '127.0.0.1' || userIp.startsWith('10.') || userIp.startsWith('192.168.')) {
      userIp = (clientIp || '').trim() || '88.255.12.34';
    }

    // Generate Unique Order ID (e.g. PKF-2026-000001 -> PKF2026000001)
    const rawOrderId = await generateNextOrderId("B2C");
    const customOrderId = rawOrderId.replace(/[^a-zA-Z0-9]/g, '');
    const customerEmail = email || `${phone.replace(/\D/g, '')}@pekefe.com`;

    // PayTR 3D Secure Akışı: Sipariş kaydı ve stok düşümü YALNIZCA PayTR ödeme onayı (Webhook success) geldikten sonra yapılır.
    const fullAddress = `${address}${district ? `, ${district}` : ''} / ${city}`;

    // PayTR Basket Format (tamamen sunucu tarafında doğrulanmış fiyat ve adetlerden)
    // Kupon indirimi varsa PayTR sepet toplamı ile payment_amount kuruşuna kadar eşleşecek şekilde kalemlere oranlanır
    const discountedSubtotal = Math.round(Math.max(1, verifiedItemsSubtotal - verifiedCouponDiscount) * 100) / 100;
    const paytrBasket: Array<{ name: string; price: number; quantity: number }> =
      verifiedCouponDiscount > 0
        ? [
            {
              name: `PEKEFE Sipariş (${cleanCouponCode} İndirimli)`,
              price: discountedSubtotal,
              quantity: 1,
            },
          ]
        : [...verifiedPaytrBasket];

    if (verifiedShippingFee > 0) {
      paytrBasket.push({
        name: `Kargo Ücreti (${selectedCarrierName || 'Kargo'})`,
        price: verifiedShippingFee,
        quantity: 1,
      });
    }

    const grandTotal = Math.round((discountedSubtotal + verifiedShippingFee) * 100) / 100;

    // PayTR requires unique merchant_oid per attempt so previously used IDs never invalidate
    const paytrMerchantOid = `${customOrderId}T${Date.now()}`;

    const isLocalhost = request.headers.get('host')?.includes('localhost');
    const targetOkUrl = isLocalhost 
      ? `http://${request.headers.get('host')}/sepet/onay?oid=${encodeURIComponent(paytrMerchantOid)}&orderId=${encodeURIComponent(customOrderId)}` 
      : `https://www.pekefe.com/sepet/onay?oid=${encodeURIComponent(paytrMerchantOid)}&orderId=${encodeURIComponent(customOrderId)}`;
    
    const targetFailUrl = isLocalhost 
      ? `http://${request.headers.get('host')}/sepet/odeme?error=paytr` 
      : 'https://www.pekefe.com/sepet/odeme?error=paytr';

    const cleanPhone = (phone || '05000000000').replace(/\D/g, '');
    const cleanUserName = (name || 'Pekefe Müşterisi').trim();
    const cleanUserAddress = (fullAddress || 'Türkiye').trim();

    // ====== PAYTR DIAGNOSTIC LOGGING ======
    const basketSum = paytrBasket.reduce((sum: number, item: any) => sum + (Number(item.price) * Number(item.quantity)), 0);
    const basketSumKurus = Math.round(basketSum * 100);
    const grandTotalKurus = Math.round(grandTotal * 100);
    
    console.log('===== [PAYTR DIAGNOSTIC] =====');
    console.log('clientIp from browser:', clientIp);
    console.log('cfIp:', cfIp, '| realIp:', realIp, '| forwardedFor:', forwardedFor, '| clientIpHeader:', clientIpHeader);
    console.log('FINAL userIp sent to PayTR:', userIp);
    console.log('merchantOid:', paytrMerchantOid);
    console.log('email:', customerEmail);
    console.log('grandTotal (TL):', grandTotal, '| grandTotalKurus:', grandTotalKurus);
    console.log('basketSum (TL):', basketSum, '| basketSumKurus:', basketSumKurus);
    console.log('MATCH?:', grandTotalKurus === basketSumKurus ? '✅ YES' : '❌ NO - MISMATCH!');
    console.log('basket items:', JSON.stringify(paytrBasket));
    console.log('shippingFee:', shippingFee);
    console.log('okUrl:', targetOkUrl);
    console.log('failUrl:', targetFailUrl);
    console.log('host header:', request.headers.get('host'));
    console.log('==============================');

    // FIX: Force payment_amount to match basket sum exactly
    const correctedPaymentAmount = basketSum;

    // Create PayTR Token
    const paytrResult = await createPayTRToken({
      merchantOid: paytrMerchantOid,
      email: customerEmail,
      paymentAmount: correctedPaymentAmount,
      userName: cleanUserName,
      userAddress: cleanUserAddress,
      userPhone: cleanPhone,
      userIp: userIp,
      basket: paytrBasket,
      okUrl: targetOkUrl,
      failUrl: targetFailUrl,
    });

    console.log('[PAYTR TOKEN RESULT]:', JSON.stringify(paytrResult));

    if (!paytrResult.success || !paytrResult.token) {
      return NextResponse.json(
        { error: paytrResult.error || 'PayTR ödeme jetonu üretilemedi.' },
        { status: 500 }
      );
    }

    const orderSummary =
      `${selectedCarrierName ? `[${selectedCarrierName}] ` : ''}` +
      cart
        .map((item: any) => {
          const baseName = String(item.name || '').trim();
          const vLabel = String(item.variantLabel || item.weight || item.unit || '').trim();
          const hasLabelInName = vLabel && baseName.toLowerCase().includes(vLabel.toLowerCase());
          const displayName = vLabel && !hasLabelInName ? `${baseName} [${vLabel}]` : baseName;
          return `${displayName} (${item.quantity})`;
        })
        .join(', ');

    savePendingPayTROrder({
      merchantOid: paytrMerchantOid,
      orderId: customOrderId,
      name: cleanUserName,
      email: customerEmail,
      phone: cleanPhone,
      address: cleanUserAddress,
      city,
      district: district || '',
      total: correctedPaymentAmount,
      shippingFee: verifiedShippingFee,
      cargoCompany: selectedCarrierName || 'Kargo',
      summary: orderSummary,
      items: verifiedCartItems,
      webhookVerified: false,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      token: paytrResult.token,
      orderId: customOrderId,
      merchantOid: paytrMerchantOid,
    });
  } catch (error: any) {
    console.error('[PAYTR TOKEN ROUTE ERROR]:', error);
    const friendlyMsg = (error?.message && (error.message.includes('prisma') || error.message.includes('database') || error.message.includes('Authentication failed')))
      ? 'Ödeme altyapısı güncellenmektedir. Lütfen alternatif ödeme yöntemini deneyiniz.'
      : (error?.message || 'Ödeme oturumu başlatılırken bir sunucu hatası oluştu.');
    return NextResponse.json(
      { error: friendlyMsg },
      { status: 500 }
    );
  }
}

