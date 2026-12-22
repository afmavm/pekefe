import { NextRequest, NextResponse } from 'next/server';
import { createPayTRToken } from '@/lib/paytr';
import { generateNextOrderId } from '@/lib/b2b-helpers';
import { withRateLimit } from '@/lib/rate-limit';
import { resolveCheckoutPricing } from '@/lib/checkout-pricing';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/authOptions';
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
      } catch {
        list = [];
      }
      if (!Array.isArray(list)) list = [];
    }
    list.unshift(record);
    // Keep last 200 pending attempts
    if (list.length > 200) list = list.slice(0, 200);
    fs.writeFileSync(PENDING_PAYTR_PATH, JSON.stringify(list, null, 2), 'utf-8');
  } catch (e) {
    console.warn('[PAYTR PENDING SAVE WARN]:', e);
  }
}

function normalizePaytrIpv4(rawIp: string | null | undefined, clientIpFallback?: string): string {
  const candidates = [rawIp, clientIpFallback].filter(Boolean) as string[];
  const ipv4Regex = /^(?:\d{1,3}\.){3}\d{1,3}$/;

  for (const cand of candidates) {
    let ip = String(cand).split(',')[0].trim();
    if (ip.includes('::ffff:')) {
      ip = ip.replace('::ffff:', '');
    }
    if (
      ipv4Regex.test(ip) &&
      ip !== '127.0.0.1' &&
      !ip.startsWith('10.') &&
      !ip.startsWith('192.168.') &&
      !ip.startsWith('172.16.')
    ) {
      return ip;
    }
  }
  return '88.255.12.34';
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
      selectedCarrierName = '',
      clientIp = '',
    } = body;

    if (!cart || !Array.isArray(cart) || cart.length === 0) {
      return NextResponse.json({ error: 'Sepetinizde ürün bulunmuyor.' }, { status: 400 });
    }

    if (!name || !phone || !address || !city) {
      return NextResponse.json({ error: 'Lütfen teslimat adresi bilgilerini eksiksiz doldurunuz.' }, { status: 400 });
    }

    let sessionEmail = '';
    try {
      const session = await getServerSession(authOptions);
      if (session?.user?.email) {
        sessionEmail = session.user.email;
      }
    } catch {}

    const resolvedEmail =
      email && typeof email === 'string' && email.includes('@')
        ? email.trim()
        : sessionEmail;

    // 🛡️ Single Source of Truth: Sunucu tarafında gerçek ürün, varyant, paket/seçki, B2B, kupon, sepet indirimi ve kargo hesabı
    const quote = await resolveCheckoutPricing({
      cart,
      customerEmail: resolvedEmail,
      paymentMethod: 'creditCard',
      selectedCarrierName,
      couponCode,
      strictCoupon: Boolean(String(couponCode || '').trim()),
    });

    if (!quote.ok) {
      return NextResponse.json({ error: quote.error, quote }, { status: quote.status || 400 });
    }

    // 🛡️ TUTAR UYUŞMAZLIK KORUMASI (409 PRICE_MISMATCH)
    // Kullanıcının ekranda gördüğü tutar ile PayTR tahsilat tutarı >1 TL sapıyorsa sessizce yüksek çekime yönlendirme!
    const clientExpectedTotal = Number(cartTotal);
    if (
      Number.isFinite(clientExpectedTotal) &&
      clientExpectedTotal > 0 &&
      Math.abs(clientExpectedTotal - quote.grandTotal) > 1
    ) {
      return NextResponse.json(
        {
          error: `Sepet tutarınız güncel fiyat veya kargo hesaplamasıyla uyuşmuyor (${clientExpectedTotal.toLocaleString('tr-TR')} TL → ${quote.grandTotal.toLocaleString('tr-TR')} TL). Güncel tutar sepetinize yansıtıldı, lütfen tutarı kontrol edip tekrar deneyin.`,
          code: 'PRICE_MISMATCH',
          quote,
        },
        { status: 409 }
      );
    }

    // IP adresini PayTR'ın beklediği katı IPv4 formatına indirge
    const cfIp = request.headers.get('cf-connecting-ip');
    const realIp = request.headers.get('x-real-ip');
    const forwardedFor = request.headers.get('x-forwarded-for');
    const clientIpHeader = request.headers.get('x-client-ip');
    const userIp = normalizePaytrIpv4(
      (clientIp || '').trim() || cfIp || realIp || forwardedFor || clientIpHeader,
      clientIp
    );

    const rawOrderId = await generateNextOrderId(quote.isB2BUser ? 'B2B' : 'B2C');
    const customOrderId = rawOrderId.replace(/[^a-zA-Z0-9]/g, '');
    const cleanPhone = (phone || '05000000000').replace(/\D/g, '');
    const customerEmail = resolvedEmail || `${cleanPhone}@pekefe.com`;
    const fullAddress = `${address}${district ? `, ${district}` : ''} / ${city}`;

    // PayTR sepet satırları ile payment_amount kuruşuna kadar eşleşmelidir
    const verifiedShippingFee = quote.shippingFee;
    const totalProductDiscount =
      Math.round((quote.itemDiscountTotal + quote.cartDiscount + quote.couponDiscount) * 100) / 100;
    const discountedProductsTotal = Math.round(Math.max(1, quote.itemsSubtotal - totalProductDiscount) * 100) / 100;

    const paytrBasket: Array<{ name: string; price: number; quantity: number }> =
      totalProductDiscount > 0
        ? [
            {
              name: `PEKEFE Sipariş (${quote.items.map((it) => `${it.name} x${it.quantity}`).join(', ').slice(0, 75)})`,
              price: discountedProductsTotal,
              quantity: 1,
            },
          ]
        : quote.items.map((it) => ({
            name: it.variantLabel ? `${it.name} (${it.variantLabel})` : it.name,
            price: it.unitPrice,
            quantity: it.quantity,
          }));

    if (verifiedShippingFee > 0) {
      paytrBasket.push({
        name: `Kargo Ücreti (${quote.carrierName || selectedCarrierName || 'Kargo'})`,
        price: verifiedShippingFee,
        quantity: 1,
      });
    }

    const basketSum = Math.round(
      paytrBasket.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0) * 100
    ) / 100;
    const correctedPaymentAmount = basketSum;

    // PayTR requires unique merchant_oid per attempt
    const paytrMerchantOid = `${customOrderId}T${Date.now()}`;
    const hostHeader = request.headers.get('host') || 'www.pekefe.com';
    const isLocalhost = hostHeader.includes('localhost') || hostHeader.includes('127.0.0.1');

    const targetOkUrl = isLocalhost
      ? `http://${hostHeader}/sepet/onay?oid=${encodeURIComponent(paytrMerchantOid)}&orderId=${encodeURIComponent(customOrderId)}`
      : `https://www.pekefe.com/sepet/onay?oid=${encodeURIComponent(paytrMerchantOid)}&orderId=${encodeURIComponent(customOrderId)}`;

    const targetFailUrl = isLocalhost
      ? `http://${hostHeader}/sepet/odeme?error=paytr`
      : 'https://www.pekefe.com/sepet/odeme?error=paytr';

    const cleanUserName = (name || 'Pekefe Müşterisi').trim();
    const cleanUserAddress = (fullAddress || 'Türkiye').trim();

    const paytrResult = await createPayTRToken({
      merchantOid: paytrMerchantOid,
      email: customerEmail,
      paymentAmount: correctedPaymentAmount,
      userName: cleanUserName,
      userAddress: cleanUserAddress,
      userPhone: cleanPhone,
      userIp,
      basket: paytrBasket,
      okUrl: targetOkUrl,
      failUrl: targetFailUrl,
    });

    if (!paytrResult.success || !paytrResult.token) {
      console.error('[PAYTR TOKEN ERROR]:', paytrMerchantOid, paytrResult.error || 'Token üretilemedi');
      return NextResponse.json(
        { error: paytrResult.error || 'PayTR ödeme jetonu üretilemedi.' },
        { status: 400 }
      );
    }

    const effectiveCarrier = quote.carrierName || selectedCarrierName || 'Kargo';
    const orderSummary =
      `${effectiveCarrier ? `[${effectiveCarrier}] ` : ''}` +
      quote.items
        .map((item) => {
          const baseName = String(item.name || '').trim();
          const vLabel = String(item.variantLabel || '').trim();
          const hasLabelInName = vLabel && baseName.toLowerCase().includes(vLabel.toLowerCase());
          const labelPart = vLabel && !hasLabelInName ? ` (${vLabel})` : '';
          return `${baseName}${labelPart} x${item.quantity}`;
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
      cargoCompany: effectiveCarrier,
      summary: orderSummary,
      items: quote.items.map((it) => ({
        ...it,
        id: it.productId,
        price: it.unitPrice,
      })),
      webhookVerified: false,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      token: paytrResult.token,
      orderId: customOrderId,
      merchantOid: paytrMerchantOid,
      verifiedTotal: correctedPaymentAmount,
      shippingFee: verifiedShippingFee,
    });
  } catch (error: any) {
    console.error('[PAYTR TOKEN ROUTE ERROR]:', error);
    const friendlyMsg =
      error?.message &&
      (error.message.includes('prisma') ||
        error.message.includes('database') ||
        error.message.includes('Authentication failed'))
        ? 'Ödeme altyapısı güncellenmektedir. Lütfen alternatif ödeme yöntemini deneyiniz.'
        : error?.message || 'Ödeme oturumu başlatılırken bir sunucu hatası oluştu.';
    return NextResponse.json({ error: friendlyMsg }, { status: 500 });
  }
}
