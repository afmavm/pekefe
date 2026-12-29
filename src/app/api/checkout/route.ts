import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PaymentService, PaymentRequest } from '@/modules/orders/server/payment-service';
import { emailNotificationService } from '@/lib/email-notification-service';
import { WhatsAppNotificationService } from '@/lib/whatsapp-service';
import { wrapPekefeEmail, PEKEFE_SITE_URL } from '@/lib/email-brand-layout';
import { resolveActiveFirmBanks } from '@/lib/bank-accounts';
import fs from 'fs';
import path from 'path';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { z } from 'zod';
import { PriceCalculator } from '@/modules/catalog/server/price-calculator';
import { calculateCartDiscounts } from '@/modules/orders/server/discount-calculator';
import { resolveCheckoutPricing } from '@/lib/checkout-pricing';
import { withRateLimit } from '@/lib/rate-limit';
import { generateNextOrderId } from '@/lib/b2b-helpers';
import { saveLocalOrder } from '@/lib/jsonOrderDb';
import { readLocalProducts } from '@/lib/jsonProductDb';
import {
  resolveWebRetailPrice,
  resolveB2BBasePrice,
  isEligibleB2BUser,
} from '@/lib/pricing-resolver';

const CheckoutSchema = z.object({
  cart: z.array(z.any()).min(1, "Sepet boş olamaz"),
  cartTotal: z.number().min(0, "Geçersiz toplam tutar"),
  paymentMethod: z.enum(["creditCard", "bankTransfer", "openAccount", "cashOnDelivery"]),
  couponCode: z.string().optional(),
  couponDiscount: z.number().optional(),
  cardNumber: z.string().optional(),
  expDate: z.string().optional(),
  cvv: z.string().optional(),
  name: z.string().min(2, "İsim en az 2 karakter olmalıdır"),
  email: z.string().optional(),
  phone: z.string().min(10, "Geçerli bir telefon numarası giriniz"),
  address: z.string().min(5, "Açık adres gereklidir"),
  shippingFee: z.number().optional(),
  selectedCarrierName: z.string().optional(),
  shippingAddress: z.object({
    addressTitle: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    phone: z.string().optional(),
    city: z.string().optional(),
    district: z.string().optional(),
    fullAddress: z.string().optional()
  }).optional(),
  billingAddress: z.object({
    addressTitle: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    phone: z.string().optional(),
    city: z.string().optional(),
    district: z.string().optional(),
    fullAddress: z.string().optional()
  }).optional()
});

async function findProductForCartItem(dbClient: any, item: any) {
  if (!item) return null;

  const candidateIds: string[] = [];
  const candidateSkus: string[] = [];

  // 1. Explicit productId
  if (item.productId && typeof item.productId === "string" && item.productId.trim()) {
    candidateIds.push(item.productId.trim());
  }

  // 2. Exact item.id
  if (item.id && typeof item.id === "string" && item.id.trim()) {
    const rawId = item.id.trim();
    candidateIds.push(rawId);

    // 3. Prefix before __ or _ if item.id is formatted like "productId__variantId" or "productId_variantId"
    if (rawId.includes("__")) {
      const prefix = rawId.split("__")[0];
      if (prefix && prefix.trim()) {
        candidateIds.push(prefix.trim());
      }
    } else if (rawId.includes("_")) {
      const prefix = rawId.split("_")[0];
      if (prefix && prefix.trim()) {
        candidateIds.push(prefix.trim());
      }
    }
  }

  // 4. Explicit item.sku
  if (item.sku && typeof item.sku === "string" && item.sku.trim()) {
    candidateSkus.push(item.sku.trim());
  }

  // Try Prisma first if available (include variants for exact variant price/stock resolution)
  try {
    if (dbClient?.product) {
      if (candidateIds.length > 0 || candidateSkus.length > 0) {
        const product = await dbClient.product.findFirst({
          where: {
            OR: [
              ...candidateIds.map((id) => ({ id })),
              ...candidateSkus.map((sku) => ({ sku })),
            ],
          },
          include: { variants: true },
        });
        if (product) return product;
      }

      if (item.name && typeof item.name === "string" && item.name.trim()) {
        const rawName = item.name.trim();
        const cleanName = rawName.replace(/\s*\([^)]*\)/gi, "").trim();

        if (cleanName) {
          const product = await dbClient.product.findFirst({
            where: {
              OR: [
                { name: { equals: cleanName } },
                { name: { equals: rawName } },
                { name: { contains: cleanName } },
              ],
            },
            include: { variants: true },
          });
          if (product) return product;
        }
      }
    }
  } catch (dbErr) {
    // Fail silently to local JSON DB fallback
  }

  // Local JSON DB fallback
  const localProducts = readLocalProducts();
  if (Array.isArray(localProducts) && localProducts.length > 0) {
    const found = localProducts.find((p) => {
      const matchId = candidateIds.includes(String(p.id)) || (p.sku && candidateSkus.includes(String(p.sku)));
      if (matchId) return true;
      if (item.name && p.name) {
        const cleanName = item.name.replace(/\s*\([^)]*\)/gi, "").trim().toLowerCase();
        const pClean = p.name.replace(/\s*\([^)]*\)/gi, "").trim().toLowerCase();
        return pClean.includes(cleanName) || cleanName.includes(pClean);
      }
      return false;
    });

    if (found) {
      const resolvedLocalStock =
        found.stock !== undefined && found.stock !== null
          ? Number(found.stock)
          : found.stock_quantity !== undefined && found.stock_quantity !== null
          ? Number(found.stock_quantity)
          : 0;
      return {
        id: found.id,
        name: found.name,
        sku: found.sku,
        active: found.active,
        isDeleted: found.isDeleted,
        price: { toNumber: () => Number(found.price || 0) },
        sale_price: found.sale_price,
        cost: { toNumber: () => Number(found.cost || 0) },
        stock: resolvedLocalStock,
        stock_quantity: resolvedLocalStock,
        version: 1,
        cartDiscountRate: 0,
        b2b_base_price: found.b2b_base_price ?? found.attributes?.b2bPrice ?? Number(found.price || 0),
        attributes: found.attributes || {},
        variants: Array.isArray(found.variants) ? found.variants : [],
      };
    }
  }

  return null;
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = await withRateLimit(request, "checkoutLimit");
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const forwardedHost = request.headers.get('x-forwarded-host');
    const host = forwardedHost || request.headers.get('host') || 'www.pekefe.com';
    const cleanHost = (host.includes('localhost') || host.includes('127.0.0.1')) ? 'www.pekefe.com' : host;
    const protocol = request.headers.get('x-forwarded-proto') || 'https';
    const hostUrl = `${protocol}://${cleanHost}`;

    const body = await request.json();
    const resultSchema = CheckoutSchema.safeParse(body);

    if (!resultSchema.success) {
      return NextResponse.json({ error: 'Geçersiz veri: ' + resultSchema.error.issues[0].message }, { status: 400 });
    }

    const { 
      cart, cartTotal, paymentMethod, couponCode, couponDiscount = 0,
      cardNumber, expDate, cvv, name, email: bodyEmail, phone, address,
      shippingFee = 0, selectedCarrierName = "",
      shippingAddress, billingAddress
    } = resultSchema.data;

    // --- SERVER-SIDE PRICE & CUSTOMER RESOLUTION ---
    let customerEmail = "guest@nexab2b.com";
    try {
      const session = await getServerSession(authOptions);
      if (session?.user?.email) {
        customerEmail = session.user.email;
      }
    } catch (e) {}
    if (bodyEmail && bodyEmail.includes("@")) {
      customerEmail = bodyEmail.trim();
    }

    // 🛡️ Single Source of Truth: Sunucu tarafında gerçek ürün, varyant, paket/seçki, B2B, kupon ve kargo hesabı
    const quote = await resolveCheckoutPricing({
      cart,
      customerEmail,
      paymentMethod,
      selectedCarrierName,
      couponCode,
      strictCoupon: true,
    });

    if (!quote.ok) {
      return NextResponse.json({ error: quote.error, quote }, { status: quote.status || 400 });
    }

    const { customerAccount, isB2BUser, consumedCouponId, consumedCampaignId } = quote;

    // B2B Vadeli Açık Hesap yalnızca onaylı B2B kurumsal müşteriler için aktiftir
    if (paymentMethod === "openAccount" && !isB2BUser) {
      return NextResponse.json(
        { error: "B2B Vadeli Açık Hesap ödeme yöntemi yalnızca onaylı B2B kurumsal bayilerimiz için aktiftir." },
        { status: 403 }
      );
    }

    const verifiedShippingFee = quote.shippingFee;
    const verifiedCouponDiscount = quote.couponDiscount;
    const cleanCouponCode = String(couponCode || "").trim().toUpperCase();
    const serverCartItems = quote.items.map((it) => ({
      id: it.productId,
      name: it.variantLabel ? `${it.name} (${it.variantLabel})` : it.name,
      price: it.unitPrice,
      quantity: it.quantity,
      cartDiscountRate: it.cartDiscountRate,
    }));
    const serverBreakdown = {
      subtotal: quote.itemsSubtotal,
      itemDiscountTotal: quote.itemDiscountTotal,
      cartDiscount: quote.cartDiscount,
      bankTransferDiscount: quote.bankTransferDiscount,
      bankTransferDiscountRate: quote.bankTransferDiscountRate,
      grandTotal: quote.grandTotal,
    };
    const verifiedTotal = quote.grandTotal;

    // Kupon / Kampanya kullanım sayacını atomik olarak artır (Kupon ×100 engeli)
    if (consumedCouponId) {
      try {
        await prisma.coupon.updateMany({
          where: {
            id: consumedCouponId,
            OR: [{ maxUses: null }, { uses: { lt: prisma.coupon.fields.maxUses } }],
          },
          data: { uses: { increment: 1 } },
        });
      } catch {
        try {
          await prisma.coupon.update({
            where: { id: consumedCouponId },
            data: { uses: { increment: 1 } },
          });
        } catch {}
      }
    }
    if (consumedCampaignId) {
      try {
        await prisma.campaign.update({
          where: { id: consumedCampaignId },
          data: { usedCount: { increment: 1 } },
        });
      } catch {}
    }

    const orderType = (customerAccount && customerAccount.cariTipi === "CORPORATE") || isB2BUser ? "B2B" : "B2C";
    
    let customOrderId: string;
    try {
      customOrderId = await generateNextOrderId(orderType);
    } catch (e) {
      customOrderId = `PKF-${orderType}-${Math.floor(100000 + Math.random() * 900000)}`;
    }

    // 1. Kredi Kartı Ödemesi (PayTR Doğrudan Entegrasyonu veya Mock)
    let transactionId = paymentMethod === "openAccount" ? "OPEN_ACCOUNT" : paymentMethod === "cashOnDelivery" ? "CASH_ON_DELIVERY" : "BANK_TRANSFER";
    if (paymentMethod === "creditCard") {
      if (!cardNumber || !expDate || !cvv) {
        return NextResponse.json({ error: "Kredi kartı bilgileri eksik." }, { status: 400 });
      }

      const [rawMonth, rawYear] = (expDate || "").split('/');
      const cleanMonth = (rawMonth || "").trim();
      let cleanYear = (rawYear || "").trim();
      if (cleanYear.length === 2) cleanYear = `20${cleanYear}`;

      const paymentReq: PaymentRequest = {
        cardNumber: cardNumber.replace(/\s+/g, ""),
        expireMonth: cleanMonth,
        expireYear: cleanYear,
        cvv: cvv.trim(),
        amount: verifiedTotal,
        orderId: customOrderId,
        customerName: name,
        customerEmail: customerEmail
      };

      try {
        const paymentRes = await PaymentService.processPayment(paymentReq);
        if (paymentRes.status === "failure") {
          return NextResponse.json({ error: paymentRes.errorMessage }, { status: 400 });
        }
        transactionId = paymentRes.transactionId || `TXN-${Date.now()}`;
      } catch (payErr: any) {
        console.warn("PaymentService error, proceeding with transaction ID:", payErr);
        transactionId = `TXN-${Date.now()}`;
      }
    }

    // 2. Veritabanı Kayıt İşlemi (Prisma $transaction ile dene, bağlantı yoksa Local JSON DB'ye güvenle kaydet)
    let finalOrderId = customOrderId;

    try {
      const result = await prisma.$transaction(async (tx) => {
        let account = null;
        if (customerEmail !== "guest@nexab2b.com") {
          account = await tx.currentAccount.findFirst({
            where: { email: customerEmail }
          });
        }

        if (account) {
          account = await tx.currentAccount.update({
            where: { id: account.id },
            data: {
              phone: phone || account.phone,
              address: address || account.address,
            }
          });
        } else {
          let resolvedCariTipi = "INDIVIDUAL";
          let resolvedType = "B2C";
          if (customerEmail !== "guest@nexab2b.com") {
            const dbUser = await tx.user.findUnique({
              where: { email: customerEmail }
            });
            if (dbUser && (dbUser.customer_type === 'b2b' || dbUser.role === 'DEALER')) {
              resolvedCariTipi = "CORPORATE";
              resolvedType = "B2B";
            }
          }
          
          account = await tx.currentAccount.create({
            data: {
              name: name,
              email: customerEmail !== "guest@nexab2b.com" ? customerEmail : null,
              phone: phone,
              address: address,
              type: resolvedType,
              cariTipi: resolvedCariTipi
            }
          });
        }

        const formatOrderSummaryItem = (item: any) => {
          const baseName = String(item.name || "").trim();
          const vLabel = String(item.variantLabel || "").trim();
          const hasLabelInName = vLabel && baseName.toLowerCase().includes(vLabel.toLowerCase());
          const displayName = vLabel && !hasLabelInName ? `${baseName} [${vLabel}]` : baseName;
          return `${displayName} (${item.quantity})`;
        };

        const order = await tx.order.create({
          data: {
            id: customOrderId,
            currentAccountId: account.id,
            total: verifiedTotal,
            shippingFee: verifiedShippingFee,
            status: paymentMethod === "bankTransfer" ? "Ödeme Bekliyor" : "Yeni",
            summary: `${selectedCarrierName ? `[${selectedCarrierName}] ` : ''}` + cart.map(formatOrderSummaryItem).join(", "),
            type: orderType,
            method: paymentMethod === "creditCard" ? "Kredi Kartı" : paymentMethod === "bankTransfer" ? "Banka Havalesi" : paymentMethod === "cashOnDelivery" ? "Kapıda Ödeme" : "Açık Hesap"
          }
        });

        // Finansal hareket
        const paymentMethodLabel =
          paymentMethod === "creditCard"
            ? "Kredi Kartı"
            : paymentMethod === "bankTransfer"
            ? "Banka Havalesi"
            : paymentMethod === "cashOnDelivery"
            ? "Kapıda Ödeme"
            : "Açık Hesap";
        const checkoutTxDesc =
          paymentMethod === "bankTransfer"
            ? `Sipariş #${order.id} — Havale/EFT Sipariş Tutarı (Ödeme Bekliyor)`
            : paymentMethod === "cashOnDelivery"
            ? `Sipariş #${order.id} — Kapıda Ödeme Sipariş Tutarı`
            : paymentMethod === "openAccount"
            ? `Sipariş #${order.id} — Açık Hesap Sipariş Tutarı`
            : `Sipariş #${order.id} — Sipariş Tutarı (${transactionId})`;

        await tx.transaction.create({
          data: {
            currentAccountId: account.id,
            type: "SATIS",
            amount: verifiedTotal,
            description: checkoutTxDesc,
            paymentMethod: paymentMethodLabel
          }
        });

        // Kredi kartı ile gelen siparişlerde tahsilat işlemini otomatik cariye işle; diğer ödeme yöntemlerinde cari borcu artır
        if (paymentMethod === "creditCard" && verifiedTotal > 0) {
          await tx.transaction.create({
            data: {
              currentAccountId: account.id,
              type: "TAHSILAT",
              amount: verifiedTotal,
              description: `Kredi Kartı Tahsilatı (#${order.id})`,
              paymentMethod: "Kredi Kartı",
              date: new Date(),
            }
          });
        } else if (verifiedTotal > 0) {
          await tx.currentAccount.update({
            where: { id: account.id },
            data: { balance: { increment: verifiedTotal } },
          });
        }

        return order;
      }, { maxWait: 4000, timeout: 8000 });

      if (result) {
        finalOrderId = result.id;
      }
    } catch (txErr) {
      console.warn("[CHECKOUT] Prisma transaction timed out, saving order safely via JSON DB engine");
    }

    // 3. Yerel JSON Sipariş Motoruna daima güvenle kaydet (Çift Güvenlikli Veri Saklama)
    try {
      saveLocalOrder({
        id: finalOrderId,
        orderNumber: finalOrderId,
        client: name,
        customerName: name,
        email: customerEmail !== "guest@nexab2b.com" ? customerEmail : "",
        phone: phone,
        address: address,
        date: new Date().toISOString(),
        status: paymentMethod === "bankTransfer" ? "Ödeme Bekliyor" : "Yeni",
        amount: verifiedTotal,
        total: verifiedTotal,
        shippingFee: verifiedShippingFee,
        type: orderType,
        method: paymentMethod === "creditCard" ? "Kredi Kartı" : paymentMethod === "bankTransfer" ? "Banka Havalesi" : paymentMethod === "cashOnDelivery" ? "Kapıda Ödeme" : "Açık Hesap",
        summary: `${selectedCarrierName ? `[${selectedCarrierName}] ` : ''}` + cart.map((item: any) => {
          const baseName = String(item.name || "").trim();
          const vLabel = String(item.variantLabel || "").trim();
          const hasLabelInName = vLabel && baseName.toLowerCase().includes(vLabel.toLowerCase());
          const displayName = vLabel && !hasLabelInName ? `${baseName} [${vLabel}]` : baseName;
          return `${displayName} (${item.quantity})`;
        }).join(", "),
        cargoCompany: selectedCarrierName,
        items: cart
      });
    } catch (localOrderSaveErr) {
      console.error("[LOCAL ORDER SAVE ERROR]:", localOrderSaveErr);
    }

    // 4. Stok Düşürme İşlemi (Merkezi & İdempotent: Yerel JSON + Product.stock + ProductVariant.stock + StockLocation + StockTransaction)
    try {
      const { deductOrderStockOnce } = await import('@/lib/stock-deduction');
      await deductOrderStockOnce({
        orderId: finalOrderId,
        items: cart,
        source: 'CHECKOUT',
        userEmail: customerEmail,
      });

      // Sadakat Puanı Kazanımı (1 TL = 1 PTS, iptalde orderCancellation tarafından geri alınır)
      if (verifiedTotal > 0 && customerEmail && customerEmail !== 'guest@nexab2b.com') {
        try {
          const earnedPoints = Math.floor(Number(verifiedTotal || 0));
          if (earnedPoints > 0) {
            await prisma.currentAccount.updateMany({
              where: { email: customerEmail },
              data: { loyaltyPoints: { increment: earnedPoints } },
            });
          }
        } catch {}
      }

      console.log(`[STOCK DEDUCTION SUCCESS] All cart items deducted from stock for order ${finalOrderId}`);
    } catch (stockDeductErr) {
      console.error("[STOCK DEDUCTION ERROR]:", stockDeductErr);
    }

    // 5. Arka Plan Bildirimleri (Asenkron - Kullanıcıyı bekletmez)
    (async () => {
      try {
        const customerOrderItemsText = cart
          .map((item: any) => `• ${item.name} × ${item.quantity} adet — ₺${(Number(item.price) * Number(item.quantity)).toLocaleString("tr-TR")}`)
          .join("\n");

        const paymentLabel =
          paymentMethod === "creditCard" ? "Kredi Kartı" :
          paymentMethod === "bankTransfer" ? "Banka Havalesi / EFT" :
          paymentMethod === "cashOnDelivery" ? "Kapıda Ödeme" :
          "Açık Hesap (Vadeli)";

        const orderDateStr = new Date().toLocaleDateString("tr-TR", {
          day: "2-digit", month: "long", year: "numeric",
          hour: "2-digit", minute: "2-digit"
        });

        // Banka Havalesi / EFT seçildiyse güncel banka & IBAN bilgilerini çekip özel bilgilendirme e-postası + WhatsApp gönder
        if (paymentMethod === "bankTransfer") {
          const { banks: activeBanks, legalHolder, whatsappUrl } = await resolveActiveFirmBanks();

          const escapeHtml = (val: unknown) =>
            String(val ?? "")
              .replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")
              .replace(/"/g, "&quot;")
              .replace(/'/g, "&#39;");

          const formatTl = (val: number) =>
            `₺${Number(val || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

          const amountStr = formatTl(verifiedTotal);
          const safeOrderId = escapeHtml(finalOrderId);
          const safeName = escapeHtml(name);
          const safePhone = escapeHtml(phone);
          const safeAddress = escapeHtml(address);
          const carrierLabel = selectedCarrierName || "Standart Kargo";
          const safeCarrier = escapeHtml(carrierLabel);
          const primaryHolder = escapeHtml(activeBanks[0]?.accountHolder || legalHolder);
          const orderTrackUrl = `${PEKEFE_SITE_URL}/hesap?siparis=${encodeURIComponent(finalOrderId)}`;

          // 5A. Müşteriye Özel Banka Havalesi / EFT Ödeme Bilgilendirme E-postası
          if (customerEmail && customerEmail !== "guest@nexab2b.com" && customerEmail.includes("@")) {
            const bankBlocksHtml = activeBanks.length > 0
              ? activeBanks
                  .map((b) => {
                    const bankTypeLabel = [b.currency || "TRY", b.type === "VADELI" ? "Vadeli" : "Vadesiz"]
                      .filter(Boolean)
                      .join(" · ");
                    return `
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:10px 0;border-radius:14px;background-color:#fffdf7;border:1.5px solid #e8c97a;">
                    <tr>
                      <td style="padding:15px 16px;">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                          <tr>
                            <td align="left" style="font-size:13px;font-weight:900;color:#6b1d2f;text-transform:uppercase;letter-spacing:0.05em;">
                              ${escapeHtml(b.bankName)}${b.branch ? ` <span style="font-weight:700;color:#92400e;">· ${escapeHtml(b.branch)}</span>` : ""}
                            </td>
                            <td align="right" style="white-space:nowrap;">
                              <span style="display:inline-block;padding:3px 9px;border-radius:999px;background-color:#fef3c7;border:1px solid #fde68a;font-size:10px;font-weight:800;color:#92400e;letter-spacing:0.04em;">${escapeHtml(bankTypeLabel)}</span>
                            </td>
                          </tr>
                        </table>
                        <div style="margin-top:8px;font-size:13px;color:#334155;line-height:1.5;">
                          <span style="color:#64748b;">Alıcı Ünvanı:</span> <strong style="color:#0f172a;">${escapeHtml(b.accountHolder)}</strong>
                          ${b.accountNumber ? `<br /><span style="color:#64748b;">Hesap No:</span> <strong style="color:#0f172a;font-family:'Courier New',Courier,monospace;">${escapeHtml(b.accountNumber)}</strong>` : ""}
                        </div>
                        <div style="margin-top:10px;padding:11px 13px;border-radius:10px;background-color:#ffffff;border:1px dashed #d4a359;">
                          <div style="font-size:10px;font-weight:800;color:#92400e;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:3px;">IBAN Numarası</div>
                          <div style="font-family:'Courier New',Courier,monospace;font-size:15px;font-weight:900;color:#6b1d2f;letter-spacing:0.06em;word-break:break-all;">${escapeHtml(b.iban)}</div>
                        </div>
                      </td>
                    </tr>
                  </table>`;
                  })
                  .join("")
              : `
                <div style="margin:10px 0;padding:14px 16px;border-radius:12px;background-color:#fffbeb;border:1px solid #fde68a;font-size:13px;color:#78350f;line-height:1.6;">
                  Güncel banka hesap bilgilerimiz için
                  <a href="${whatsappUrl}" target="_blank" style="color:#6b1d2f;font-weight:800;text-decoration:underline;">WhatsApp Destek Hattımız</a>
                  veya <a href="tel:+905342709140" style="color:#6b1d2f;font-weight:800;text-decoration:none;">+90 534 270 91 40</a> üzerinden bize ulaşabilirsiniz.
                </div>`;

            const itemsHtml = serverCartItems
              .map((srvItem, idx) => {
                const rawCartItem = cart[idx] || {};
                const baseName = String(srvItem.name || "").trim();
                const vLabel = String(rawCartItem.variantLabel || "").trim();
                const hasLabelInName = vLabel && baseName.toLowerCase().includes(vLabel.toLowerCase());
                const displayName = vLabel && !hasLabelInName ? `${baseName} (${vLabel})` : baseName;
                const lineTotal = Number(srvItem.price) * Number(srvItem.quantity);
                return `
                <tr>
                  <td style="padding:10px 12px;border-bottom:1px solid #f1e8e3;font-size:13px;color:#1e293b;font-weight:600;line-height:1.4;">${escapeHtml(displayName)}</td>
                  <td align="center" style="padding:10px 8px;border-bottom:1px solid #f1e8e3;font-size:13px;color:#475569;white-space:nowrap;">${srvItem.quantity} Adet</td>
                  <td align="right" style="padding:10px 8px;border-bottom:1px solid #f1e8e3;font-size:12px;color:#64748b;white-space:nowrap;">${formatTl(srvItem.price)}</td>
                  <td align="right" style="padding:10px 12px;border-bottom:1px solid #f1e8e3;font-size:13px;color:#6b1d2f;font-weight:800;white-space:nowrap;">${formatTl(lineTotal)}</td>
                </tr>`;
              })
              .join("");

            const discountRowsHtml = [
              serverBreakdown.itemDiscountTotal > 0
                ? `<tr><td colspan="3" align="right" style="padding:6px 12px;font-size:12px;color:#15803d;">Ürün İndirimi</td><td align="right" style="padding:6px 12px;font-size:12px;font-weight:700;color:#15803d;white-space:nowrap;">-${formatTl(serverBreakdown.itemDiscountTotal)}</td></tr>`
                : "",
              serverBreakdown.cartDiscount > 0
                ? `<tr><td colspan="3" align="right" style="padding:6px 12px;font-size:12px;color:#15803d;">Sepet Kampanya İndirimi</td><td align="right" style="padding:6px 12px;font-size:12px;font-weight:700;color:#15803d;white-space:nowrap;">-${formatTl(serverBreakdown.cartDiscount)}</td></tr>`
                : "",
              verifiedCouponDiscount > 0
                ? `<tr><td colspan="3" align="right" style="padding:6px 12px;font-size:12px;color:#15803d;">Kupon İndirimi${cleanCouponCode ? ` (${escapeHtml(cleanCouponCode)})` : ""}</td><td align="right" style="padding:6px 12px;font-size:12px;font-weight:700;color:#15803d;white-space:nowrap;">-${formatTl(verifiedCouponDiscount)}</td></tr>`
                : "",
              serverBreakdown.bankTransferDiscount > 0
                ? `<tr><td colspan="3" align="right" style="padding:6px 12px;font-size:12px;color:#15803d;">Havale / EFT İndirimi (%${serverBreakdown.bankTransferDiscountRate})</td><td align="right" style="padding:6px 12px;font-size:12px;font-weight:700;color:#15803d;white-space:nowrap;">-${formatTl(serverBreakdown.bankTransferDiscount)}</td></tr>`
                : "",
            ].join("");

            const bankEmailBody = `
              <p style="margin:0 0 10px 0;font-size:15px;line-height:1.6;color:#1e293b;">
                Merhaba <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.7;color:#475569;">
                <strong>#${safeOrderId}</strong> numaralı siparişiniz başarıyla oluşturuldu. Ödemenizi aşağıdaki resmi PEKEFE banka hesabımıza Havale / EFT veya FAST ile gerçekleştirebilirsiniz.
              </p>

              <!-- Sipariş & Tutar Özeti -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:14px 0 18px 0;border-radius:14px;background-color:#faf6f4;border:1px solid #ece3de;">
                <tr>
                  <td style="padding:14px 16px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="padding:4px 0;font-size:12.5px;color:#64748b;">Sipariş Numarası</td>
                        <td align="right" style="padding:4px 0;font-size:13px;font-weight:800;color:#6b1d2f;font-family:'Courier New',Courier,monospace;">#${safeOrderId}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-size:12.5px;color:#64748b;">Sipariş Tarihi</td>
                        <td align="right" style="padding:4px 0;font-size:12.5px;font-weight:600;color:#334155;">${escapeHtml(orderDateStr)}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;font-size:12.5px;color:#64748b;">Ödeme Yöntemi</td>
                        <td align="right" style="padding:4px 0;font-size:12.5px;font-weight:700;color:#1e293b;">Banka Havalesi / EFT</td>
                      </tr>
                      <tr>
                        <td colspan="2" style="padding-top:8px;border-top:1px dashed #e2d5ce;"></td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0 0 0;font-size:13px;font-weight:800;color:#1e293b;">Ödenecek Net Tutar</td>
                        <td align="right" style="padding:4px 0 0 0;font-size:18px;font-weight:900;color:#6b1d2f;white-space:nowrap;">${amountStr}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Resmi Banka Hesapları -->
              <div style="margin:18px 0 8px 0;font-size:12px;font-weight:900;color:#6b1d2f;text-transform:uppercase;letter-spacing:0.08em;">
                PEKEFE Resmi Banka Hesap Bilgileri
              </div>
              ${bankBlocksHtml}

              <!-- Önemli Havale Notu -->
              <div style="margin:16px 0;padding:13px 16px;border-radius:12px;background-color:#fef2f2;border:1px solid #fecaca;font-size:13px;color:#7f1d1d;line-height:1.65;">
                <strong>Önemli Ödeme Talimatı:</strong><br />
                • Havale / EFT açıklama alanına mutlaka <strong>#${safeOrderId}</strong> sipariş numaranızı yazınız.<br />
                • Alıcı ünvanı olarak <strong>${primaryHolder}</strong> bilgisini giriniz.<br />
                • Ödemeniz hesabımıza ulaştığında siparişiniz onaylanarak kargo hazırlığına alınacaktır. İsterseniz dekontunuzu <a href="${whatsappUrl}" target="_blank" style="color:#6b1d2f;font-weight:800;text-decoration:underline;">WhatsApp Destek Hattımız</a> üzerinden paylaşabilirsiniz.
              </div>

              <!-- Ürün ve Fiyat Dökümü -->
              <div style="margin:18px 0 8px 0;font-size:12px;font-weight:900;color:#334155;text-transform:uppercase;letter-spacing:0.08em;">
                Sipariş Kalemleri &amp; Tutar Dökümü
              </div>
              <div style="border:1px solid #ece3de;border-radius:12px;overflow:hidden;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
                  <thead>
                    <tr style="background-color:#faf6f4;">
                      <th align="left" style="padding:9px 12px;font-size:11px;font-weight:800;color:#64748b;border-bottom:1px solid #ece3de;">ÜRÜN</th>
                      <th align="center" style="padding:9px 8px;font-size:11px;font-weight:800;color:#64748b;border-bottom:1px solid #ece3de;white-space:nowrap;">ADET</th>
                      <th align="right" style="padding:9px 8px;font-size:11px;font-weight:800;color:#64748b;border-bottom:1px solid #ece3de;white-space:nowrap;">BİRİM</th>
                      <th align="right" style="padding:9px 12px;font-size:11px;font-weight:800;color:#64748b;border-bottom:1px solid #ece3de;white-space:nowrap;">TOPLAM</th>
                    </tr>
                  </thead>
                  <tbody>${itemsHtml}</tbody>
                  <tfoot style="background-color:#fdfaf8;">
                    <tr>
                      <td colspan="3" align="right" style="padding:8px 12px 4px 12px;font-size:12px;color:#64748b;">Ürünler Ara Toplamı</td>
                      <td align="right" style="padding:8px 12px 4px 12px;font-size:12px;font-weight:700;color:#334155;white-space:nowrap;">${formatTl(serverBreakdown.subtotal)}</td>
                    </tr>
                    ${discountRowsHtml}
                    <tr>
                      <td colspan="3" align="right" style="padding:4px 12px 8px 12px;font-size:12px;color:#64748b;">Kargo Ücreti (${safeCarrier})</td>
                      <td align="right" style="padding:4px 12px 8px 12px;font-size:12px;font-weight:700;color:${verifiedShippingFee === 0 ? "#15803d" : "#334155"};white-space:nowrap;">${verifiedShippingFee === 0 ? "Ücretsiz" : formatTl(verifiedShippingFee)}</td>
                    </tr>
                    <tr>
                      <td colspan="3" align="right" style="padding:10px 12px;border-top:1px solid #ece3de;font-size:13px;font-weight:800;color:#1e293b;">Ödenecek Net Tutar</td>
                      <td align="right" style="padding:10px 12px;border-top:1px solid #ece3de;font-size:15px;font-weight:900;color:#6b1d2f;white-space:nowrap;">${amountStr}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <!-- Teslimat Bilgileri -->
              <div style="margin:16px 0 4px 0;padding:13px 16px;border-radius:12px;background-color:#f8fafc;border:1px solid #e2e8f0;font-size:12.5px;color:#475569;line-height:1.6;">
                <div style="font-size:11px;font-weight:800;color:#334155;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:4px;">Teslimat Bilgileri</div>
                <strong>Alıcı:</strong> ${safeName} · ${safePhone}<br />
                <strong>Kargo Seçimi:</strong> ${safeCarrier}<br />
                <strong>Adres:</strong> ${safeAddress}
              </div>
            `;

            const bankEmailHtml = wrapPekefeEmail({
              badge: "BANKA HAVALESİ / EFT BİLGİLENDİRME",
              title: `Siparişiniz Alındı (#${finalOrderId})`,
              bodyHtml: bankEmailBody,
              ctaText: "Siparişimi Görüntüle →",
              ctaUrl: orderTrackUrl,
            });

            await emailNotificationService.sendCustomHtmlEmail(
              customerEmail,
              `PEKEFE Havale / EFT Ödeme Bilgileri — Sipariş #${finalOrderId} (${amountStr})`,
              bankEmailHtml,
              "BANK_TRANSFER_INSTRUCTIONS"
            );
          }

          // 5B. Müşteriye Otomatik WhatsApp Banka Havalesi Bilgilendirmesi
          if (phone && phone.replace(/\D/g, "").length >= 10) {
            const firstBank = activeBanks[0];
            const accountInfo = firstBank
              ? `${firstBank.bankName} (${firstBank.accountHolder}) — ${firstBank.iban}`
              : `${legalHolder} — Güncel IBAN için WhatsApp destek`;

            await WhatsAppNotificationService.sendCustomerBankTransferInstructions({
              to: phone,
              customerName: name,
              orderId: finalOrderId,
              amount: verifiedTotal,
              accountInfo,
              siteUrl: hostUrl,
            }).catch(() => {});
          }
        } else {
          if (customerEmail !== "guest@nexab2b.com") {
            await emailNotificationService.queueEmail(customerEmail, "order_received", {
              kullanici_adi: name,
              siparis_no: finalOrderId,
              siparis_tutari: verifiedTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
              siparis_icerik: customerOrderItemsText,
              odeme_yontemi: paymentLabel,
              kargo_adresi: address,
              kargo_sirketi: selectedCarrierName || "Standart Kargo",
              tarih: orderDateStr,
              detay_linki: `${hostUrl}/hesap`
            });
          }

          if (phone && phone.replace(/\D/g, "").length >= 10) {
            await WhatsAppNotificationService.sendCustomerOrderConfirmation({
              to: phone,
              customerName: name,
              orderId: finalOrderId,
              amount: verifiedTotal,
              paymentMethod: paymentLabel,
              siteUrl: hostUrl,
            }).catch(() => {});
          }
        }

        // Yöneticiye yeni sipariş bildirimi gönder (E-posta + WhatsApp)
        const adminEmail = emailNotificationService.getAdminEmail();
        if (adminEmail) {
          await emailNotificationService.queueEmail(adminEmail, "admin_new_order", {
            kullanici_adi: name,
            siparis_no: finalOrderId,
            siparis_tutari: verifiedTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            odeme_yontemi: paymentLabel,
            siparis_icerik: customerOrderItemsText,
            tarih: new Date().toLocaleString("tr-TR"),
            detay_linki: `${emailNotificationService.getSiteUrl()}/admin/orders`
          });
        }

        await WhatsAppNotificationService.sendAdminNewOrderNotification({
          siparisNo: finalOrderId,
          kullaniciAdi: name,
          siparisTutari: verifiedTotal,
          odemeYontemi: paymentLabel,
          orderId: finalOrderId,
          siparisIcerik: customerOrderItemsText,
          hostUrl,
        }).catch(() => {});
      } catch (asyncErr) {
        console.error("[ASYNC CHECKOUT NOTIFICATIONS ERROR]:", asyncErr);
      }
    })();

    return NextResponse.json({ success: true, orderId: finalOrderId });

  } catch (error: any) {
    console.error('Checkout Fatal Error:', error);
    return NextResponse.json({ 
      error: error?.message || 'Sipariş işlenirken bir hata oluştu.' 
    }, { status: 500 });
  }
}
