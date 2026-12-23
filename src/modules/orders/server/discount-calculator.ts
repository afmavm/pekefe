/**
 * PEKEFE Geleneksel & Doğal Lezzetler Sepet İndirim Hesaplama Motoru
 * Hem client-side (CartContext, Checkout UI) hem server-side (api/checkout) kullanılır.
 * Bu sayede fiyat tutarsızlığı ve manipülasyon girişimleri önlenir.
 */

export interface CartDiscountSettings {
  cartDiscountType: "none" | "percentage" | "fixed";
  cartDiscountValue: number;
  cartDiscountMinAmount: number;
  bankTransferDiscountRate: number;
}

export interface CartItemForCalc {
  id: string | number;
  name: string;
  price: number;
  quantity: number;
  cartDiscountRate?: number; // Ürün bazlı sepette indirim oranı (%)
}

export interface DiscountBreakdown {
  subtotal: number;           // Ham toplam (indirim öncesi)
  itemDiscountTotal: number;  // Ürün bazlı indirimler toplamı
  cartDiscount: number;       // Genel kampanya indirimi
  bankTransferDiscount: number; // Havale indirimi
  totalDiscount: number;      // Tüm indirimler
  discountedSubtotal: number; // İndirimlerin uygulandığı subtotal
  shipping: number;           // Kargo ücreti
  grandTotal: number;         // Ödenecek nihai tutar
  bankTransferDiscountRate: number; // Uygulanan havale indirim oranı (%)
  cartDiscountApplied: boolean; // Genel kampanya uygulandı mı?
}

export function calculateCartDiscounts(
  items: CartItemForCalc[],
  settings: CartDiscountSettings,
  paymentMethod: "creditCard" | "bankTransfer",
  shippingFee: number,
  couponDiscount: number = 0
): DiscountBreakdown {
  // Kuruş tutarlılığı: her basamakta 2 haneye yuvarla (0.01 TL sapmasını önler)
  const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

  // 1. Ham Toplam
  const subtotal = r2(
    items.reduce((acc, item) => acc + r2(item.price * item.quantity), 0)
  );

  // 2. Ürün bazlı indirimler
  let itemDiscountTotal = 0;
  for (const item of items) {
    const rate = item.cartDiscountRate ?? 0;
    if (rate > 0) {
      const lineTotal = r2(item.price * item.quantity);
      itemDiscountTotal = r2(itemDiscountTotal + r2(lineTotal * (rate / 100)));
    }
  }
  itemDiscountTotal = Math.min(itemDiscountTotal, subtotal);

  // 3. Genel kampanya indirimi
  let cartDiscount = 0;
  let cartDiscountApplied = false;
  const { cartDiscountType, cartDiscountValue, cartDiscountMinAmount } = settings;
  const afterItemDiscounts = r2(Math.max(0, subtotal - itemDiscountTotal));

  if (cartDiscountType !== "none" && cartDiscountValue > 0) {
    if (afterItemDiscounts >= cartDiscountMinAmount) {
      if (cartDiscountType === "percentage") {
        cartDiscount = r2(afterItemDiscounts * (cartDiscountValue / 100));
      } else if (cartDiscountType === "fixed") {
        cartDiscount = r2(Math.min(cartDiscountValue, afterItemDiscounts));
      }
      cartDiscount = Math.min(cartDiscount, afterItemDiscounts);
      cartDiscountApplied = true;
    }
  }

  // 4. Kupon indirimi (kalan ara toplamı aşamaz)
  const afterCartDiscount = r2(Math.max(0, afterItemDiscounts - cartDiscount));
  const appliedCoupon = Math.min(r2(Math.max(0, couponDiscount)), afterCartDiscount);
  const discountedSubtotalBeforeBank = r2(Math.max(0, afterCartDiscount - appliedCoupon));

  // 5. Banka havalesi indirimi (kupon + ürün + kampanya sonrası)
  let bankTransferDiscount = 0;
  const bankRate = settings.bankTransferDiscountRate ?? 0;
  if (paymentMethod === "bankTransfer" && bankRate > 0) {
    bankTransferDiscount = r2(discountedSubtotalBeforeBank * (bankRate / 100));
    bankTransferDiscount = Math.min(bankTransferDiscount, discountedSubtotalBeforeBank);
  }

  // 6. Sonuçlar: tüm indirim kalemlerinin toplamı ve net ara toplam kuruşu kuruşuna tutarlı
  const totalDiscount = r2(
    itemDiscountTotal + cartDiscount + appliedCoupon + bankTransferDiscount
  );
  const discountedSubtotal = r2(Math.max(0, subtotal - totalDiscount));
  const shipping = r2(Math.max(0, shippingFee));
  const grandTotal = r2(Math.max(0, discountedSubtotal + shipping));

  return {
    subtotal,
    itemDiscountTotal,
    cartDiscount,
    bankTransferDiscount,
    totalDiscount,
    discountedSubtotal,
    shipping,
    grandTotal,
    bankTransferDiscountRate: bankRate,
    cartDiscountApplied,
  };
}

/**
 * Ürünün sepette indirimli fiyatını hesaplar
 */
export function getDiscountedItemPrice(price: number, cartDiscountRate: number): number {
  if (!cartDiscountRate || cartDiscountRate <= 0) return price;
  return Math.round(price * (1 - cartDiscountRate / 100) * 100) / 100;
}
