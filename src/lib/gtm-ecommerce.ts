"use client";

export interface GtmProductInput {
  id?: string | number;
  sku?: string;
  name?: string;
  title?: string;
  category?: string;
  categoryDisplay?: string;
  variantLabel?: string;
  price?: number | string;
  sale_price?: number | string;
  list_price?: number | string;
  quantity?: number | string;
  qty?: number | string;
}

export interface GtmItem {
  item_id: string;
  item_name: string;
  item_brand: string;
  item_category?: string;
  item_variant?: string;
  price: number;
  quantity: number;
}

function toSafeNumber(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? Number(n.toFixed(2)) : fallback;
}

export function normalizeGtmItem(p: GtmProductInput, overrideQty?: number): GtmItem {
  const price = toSafeNumber(p.price ?? p.sale_price ?? p.list_price ?? 0);
  const quantity = Math.max(1, Math.round(toSafeNumber(overrideQty ?? p.quantity ?? p.qty ?? 1, 1)));
  return {
    item_id: String(p.sku || p.id || "unknown"),
    item_name: String(p.name || p.title || "PEKEFE Ürün").replace(/<[^>]+>/g, "").trim(),
    item_brand: "PEKEFE",
    ...(p.categoryDisplay || p.category ? { item_category: String(p.categoryDisplay || p.category) } : {}),
    ...(p.variantLabel ? { item_variant: String(p.variantLabel) } : {}),
    price,
    quantity,
  };
}

function pushDataLayer(eventName: string, ecommerce: Record<string, any>) {
  if (typeof window === "undefined") return;
  try {
    const w = window as any;
    w.dataLayer = w.dataLayer || [];
    // Official GA4/GTM spec: clear previous ecommerce object before pushing
    w.dataLayer.push({ ecommerce: null });
    w.dataLayer.push({
      event: eventName,
      ecommerce,
    });
  } catch (err) {
    console.warn(`[GTM] ${eventName} push error:`, err);
  }
}

export function trackViewItem(product: GtmProductInput) {
  if (!product || (!product.id && !product.name)) return;
  const item = normalizeGtmItem(product, 1);
  pushDataLayer("view_item", {
    currency: "TRY",
    value: item.price,
    items: [item],
  });
}

export function trackAddToCart(product: GtmProductInput, quantity = 1) {
  if (!product) return;
  const item = normalizeGtmItem(product, quantity);
  pushDataLayer("add_to_cart", {
    currency: "TRY",
    value: toSafeNumber(item.price * item.quantity),
    items: [item],
  });
}

export function trackRemoveFromCart(product: GtmProductInput) {
  if (!product) return;
  const item = normalizeGtmItem(product);
  pushDataLayer("remove_from_cart", {
    currency: "TRY",
    value: toSafeNumber(item.price * item.quantity),
    items: [item],
  });
}

export function trackBeginCheckout(
  items: GtmProductInput[],
  subtotal?: number,
  coupon?: string | null
) {
  if (!Array.isArray(items) || items.length === 0) return;
  const normalized = items.map((i) => normalizeGtmItem(i));
  const value =
    subtotal != null && subtotal > 0
      ? toSafeNumber(subtotal)
      : toSafeNumber(normalized.reduce((acc, i) => acc + i.price * i.quantity, 0));

  pushDataLayer("begin_checkout", {
    currency: "TRY",
    value,
    ...(coupon ? { coupon } : {}),
    items: normalized,
  });
}

function formatPhoneE164Tr(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  let digits = String(raw).replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) digits = "90" + digits.slice(1);
  else if (digits.length === 10 && digits.startsWith("5")) digits = "90" + digits;
  if (digits.length < 11) return undefined;
  return `+${digits}`;
}

export function trackPurchase(order: {
  orderId?: string;
  total?: number | string;
  subtotal?: number | string;
  shippingCost?: number | string;
  coupon?: string | null;
  items?: GtmProductInput[];
  email?: string | null;
  phone?: string | null;
  customerName?: string | null;
  city?: string | null;
  address?: string | null;
}) {
  if (typeof window === "undefined" || !order) return;
  const transactionId = String(order.orderId || "").trim();
  if (!transactionId) return;

  const items = Array.isArray(order.items) ? order.items.map((i) => normalizeGtmItem(i)) : [];
  const shipping = toSafeNumber(order.shippingCost ?? 0);
  const value = toSafeNumber(
    order.total ??
      order.subtotal ??
      items.reduce((acc, i) => acc + i.price * i.quantity, 0) + shipping
  );

  // Dönüşüm değeri 0 veya henüz yüklenmediyse ateşleme & kilitleme (PayTR dönüşünde geç gelen tutarı bekle)
  if (!Number.isFinite(value) || value <= 0) return;

  // Idempotency guard so page refresh on /sepet/onay never double-counts conversion
  const guardKey = `pekefe_gtm_purchase_${transactionId}`;
  try {
    if (sessionStorage.getItem(guardKey) === "1") return;
    sessionStorage.setItem(guardKey, "1");
  } catch {}

  // Google Ads Gelişmiş Dönüşümler (Enhanced Conversions) — standart user_data nesnesi
  const cleanEmail = String(order.email || "").trim().toLowerCase();
  const cleanPhone = formatPhoneE164Tr(order.phone);
  const fullName = String(order.customerName || "").trim();
  const nameParts = fullName ? fullName.split(/\s+/) : [];
  const firstName = nameParts.length > 0 ? nameParts[0] : undefined;
  const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : undefined;
  const cleanCity = String(order.city || "").trim() || undefined;
  const cleanStreet = String(order.address || "").trim() || undefined;

  const userData: Record<string, any> = {};
  if (cleanEmail && cleanEmail.includes("@") && cleanEmail !== "guest@nexab2b.com") {
    userData.email = cleanEmail;
  }
  if (cleanPhone) {
    userData.phone_number = cleanPhone;
  }
  if (firstName || lastName || cleanCity || cleanStreet) {
    userData.address = {
      ...(firstName ? { first_name: firstName } : {}),
      ...(lastName ? { last_name: lastName } : {}),
      ...(cleanStreet ? { street: cleanStreet } : {}),
      ...(cleanCity ? { city: cleanCity } : {}),
      country: "TR",
    };
  }

  const w = window as any;
  w.dataLayer = w.dataLayer || [];

  try {
    if (Object.keys(userData).length > 0) {
      if (typeof w.gtag !== "function") {
        w.gtag = function gtag() {
          // eslint-disable-next-line prefer-rest-params
          w.dataLayer.push(arguments);
        };
      }
      w.gtag("set", "user_data", userData);
    }
  } catch {}

  try {
    w.dataLayer.push({ ecommerce: null });
    w.dataLayer.push({
      event: "purchase",
      ecommerce: {
        transaction_id: transactionId,
        currency: "TRY",
        value,
        shipping,
        ...(order.coupon ? { coupon: order.coupon } : {}),
        items,
      },
      ...(Object.keys(userData).length > 0 ? { user_data: userData } : {}),
      // GTM Değişkenleri için düz alanlar (Enhanced Conversions kolay eşleme)
      ...(userData.email ? { customer_email: userData.email } : {}),
      ...(userData.phone_number ? { customer_phone: userData.phone_number } : {}),
      transaction_id: transactionId,
      conversion_value: value,
      conversion_currency: "TRY",
    });
  } catch (err) {
    console.warn("[GTM] purchase push error:", err);
  }
}

export function trackAddShippingInfo(
  items: GtmProductInput[],
  subtotal?: number,
  shippingTier?: string,
  coupon?: string | null
) {
  if (!Array.isArray(items) || items.length === 0) return;
  const normalized = items.map((i) => normalizeGtmItem(i));
  const value =
    subtotal != null && subtotal > 0
      ? toSafeNumber(subtotal)
      : toSafeNumber(normalized.reduce((acc, i) => acc + i.price * i.quantity, 0));

  pushDataLayer("add_shipping_info", {
    currency: "TRY",
    value,
    ...(shippingTier ? { shipping_tier: shippingTier } : {}),
    ...(coupon ? { coupon } : {}),
    items: normalized,
  });
}

export function trackAddPaymentInfo(
  items: GtmProductInput[],
  subtotal?: number,
  paymentType?: string,
  coupon?: string | null
) {
  if (!Array.isArray(items) || items.length === 0) return;
  const normalized = items.map((i) => normalizeGtmItem(i));
  const value =
    subtotal != null && subtotal > 0
      ? toSafeNumber(subtotal)
      : toSafeNumber(normalized.reduce((acc, i) => acc + i.price * i.quantity, 0));

  const utm = getUtmAttribution();
  pushDataLayer("add_payment_info", {
    currency: "TRY",
    value,
    ...(paymentType ? { payment_type: paymentType } : {}),
    ...(coupon ? { coupon } : {}),
    ...(utm?.lastTouch?.utm_source ? { utm_source: utm.lastTouch.utm_source } : {}),
    ...(utm?.lastTouch?.utm_campaign ? { utm_campaign: utm.lastTouch.utm_campaign } : {}),
    items: normalized,
  });
}

const UTM_STORAGE_KEY = "pekefe_utm_attribution_v1";

export interface UtmTouch {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  fbclid?: string;
  landingPage?: string;
  capturedAt: string;
}

export interface UtmAttribution {
  firstTouch?: UtmTouch;
  lastTouch?: UtmTouch;
}

export function captureUtmAttribution(): UtmAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const;
    const found: Partial<UtmTouch> = {};
    let hasAny = false;
    for (const k of keys) {
      const v = params.get(k);
      if (v && v.trim()) {
        found[k] = v.trim().slice(0, 120);
        hasAny = true;
      }
    }
    const existingRaw = localStorage.getItem(UTM_STORAGE_KEY);
    const existing: UtmAttribution = existingRaw ? JSON.parse(existingRaw) : {};
    if (!hasAny) return existing;

    const touch: UtmTouch = {
      ...found,
      landingPage: window.location.pathname,
      capturedAt: new Date().toISOString(),
    };
    const next: UtmAttribution = {
      firstTouch: existing.firstTouch || touch,
      lastTouch: touch,
    };
    localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

export function getUtmAttribution(): UtmAttribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(UTM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
