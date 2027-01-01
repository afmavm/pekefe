import { useCartStore } from "@/modules/catalog/store";
import { trackAddToCart, trackRemoveFromCart } from "@/lib/gtm-ecommerce";

const CART_KEY = "pekefe_cart";
const COUPON_KEY = "pekefe_applied_coupon";
const RECOVERY_KEY = "pekefe_recovery_cart_id";

export function clearAppliedCoupon() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(COUPON_KEY);
    sessionStorage.removeItem(RECOVERY_KEY);
    window.dispatchEvent(new Event("pekefe_coupon_changed"));
  } catch {}
}

/**
 * Safely extracts an array from any stored cart format:
 * - Zustand persist format: { state: { items: [...] } }
 * - Plain array: [...]
 * - Object with items key: { items: [...] }
 */
function parseStoredCart(stored) {
  try {
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed)) return parsed;
    // Zustand persist format: { state: { items: [...] } }
    if (parsed?.state?.items && Array.isArray(parsed.state.items)) return parsed.state.items;
    // Simple object with items key
    if (parsed?.items && Array.isArray(parsed.items)) return parsed.items;
    return [];
  } catch {
    return [];
  }
}

function stripHtml(str) {
  if (!str || typeof str !== "string") return "";
  return str
    .replace(/<[^>]*>?/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeItems(items) {
  if (!Array.isArray(items)) return [];
  return items.map(item => {
    const rawName = item.name ? String(item.name).replace(/\s*\(\s*undefined\s*\)/gi, "").trim() : "";
    const cleanName = stripHtml(rawName);
    const rawDesc = item.shortDesc || item.meta || item.desc || "";
    const cleanDesc = stripHtml(rawDesc);
    const shortText = cleanDesc.length > 80 ? cleanDesc.substring(0, 80) + "..." : cleanDesc;
    
    return {
      ...item,
      id: String(item.id),
      name: cleanName,
      quantity: item.quantity || item.qty || 1,
      variantLabel: item.variantLabel ? stripHtml(item.variantLabel) : "",
      desc: shortText || (cleanName ? `${cleanName} · İspir` : "Premium Mahsul"),
      badge: item.badge || "Geleneksel",
      img: item.img || item.image || "/premium-pekefe-kavanoz.png",
      image: item.image || item.img || "/premium-pekefe-kavanoz.png",
    };
  });
}

export function getCart() {
  if (typeof window === "undefined") return [];

  try {
    const state = useCartStore.getState();
    if (state?.items && Array.isArray(state.items) && state.items.length > 0) {
      return normalizeItems(state.items);
    }
  } catch {}

  // Fallback to localStorage
  try {
    const stored = localStorage.getItem(CART_KEY);
    const items = parseStoredCart(stored);
    return normalizeItems(items);
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  if (typeof window === "undefined") return;
  try {
    const safeCart = Array.isArray(cart) ? cart : [];
    localStorage.setItem(CART_KEY, JSON.stringify(safeCart));
    if (safeCart.length === 0) {
      clearAppliedCoupon();
    }
    window.dispatchEvent(new Event("pekefe_cart_changed"));
  } catch (e) {
    console.error("Error saving cart", e);
  }
}

export function addToCart(product, quantity = 1) {
  try {
    const price = Number(product.price ?? product.sale_price ?? product.list_price ?? product.oldPrice ?? 0);
    if (price <= 0) {
      if (typeof window !== "undefined") {
        import("sonner").then(({ toast }) => {
          toast.error("Fiyatı 0 TL olan ürünler sepete eklenemez.", {
            description: "Lütfen yetkili tarafından fiyat tanımlanmasını bekleyin."
          });
        });
      }
      return false;
    }

    // Build variant label & variantId FIRST so different variants (e.g. 500g vs 1kg) NEVER merge into one cart row
    const chosenVariant = product.selectedVariant || product.variant || null;
    let variantLabel = product.variantLabel || "";
    if (!variantLabel && chosenVariant) {
      let attrs = chosenVariant.attributes;
      if (typeof attrs === "string") { try { attrs = JSON.parse(attrs); } catch {} }
      const size  = (attrs?.size || chosenVariant.size || "").trim();
      const color = (attrs?.color || chosenVariant.color || "").trim();
      if (size && color && size !== color) variantLabel = `${size} · ${color}`;
      else variantLabel = size || color || (attrs?.name || chosenVariant.name || "").trim();
    }
    variantLabel = stripHtml(variantLabel);

    const baseProductId = String(product.productId || product.id || "");
    const variantId = product.variantId
      ? String(product.variantId)
      : (chosenVariant?.id && String(chosenVariant.id) !== baseProductId ? String(chosenVariant.id) : "");

    let targetId = String(product.id);
    if (variantId && !targetId.includes(variantId)) {
      targetId = `${baseProductId}__${variantId}`;
    } else if (variantLabel && targetId === baseProductId) {
      const safeVarKey = variantLabel.toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, "-").replace(/^-|-$/g, "");
      if (safeVarKey) targetId = `${baseProductId}__${safeVarKey}`;
    }

    const store = useCartStore.getState();
    const existingItem = (store.items || []).find(item => String(item.id) === targetId);
    const currentQty = existingItem ? Number(existingItem.quantity || 1) : 0;

    const mainStock =
      product.stock != null
        ? Number(product.stock)
        : product.stock_quantity != null
        ? Number(product.stock_quantity)
        : existingItem?.stock != null
        ? Number(existingItem.stock)
        : null;
    const variantStock =
      chosenVariant?.stock != null ? Number(chosenVariant.stock) : null;

    const maxStock =
      mainStock !== null && variantStock !== null
        ? Math.min(mainStock, variantStock)
        : variantStock !== null
        ? variantStock
        : mainStock !== null
        ? mainStock
        : 0;

    if (maxStock <= 0) {
      if (typeof window !== "undefined") {
        import("sonner").then(({ toast }) => {
          toast.error("Stokta Tükendi!", {
            description: "Üzgünüz, bu ürün şu an stokta bulunmamaktadır."
          });
        });
      }
      return false;
    }

    if (currentQty + quantity > maxStock) {
      if (typeof window !== "undefined") {
        import("sonner").then(({ toast }) => {
          toast.error("Stok Sınırı Aşıldı!", {
            description: `Üzgünüz, stokta bu üründen sadece ${maxStock} adet bulunmaktadır.`
          });
        });
      }
      return false;
    }

    const image = product.images && product.images[0]
      ? product.images[0]
      : (product.image || product.img || "/premium-pekefe-kavanoz.png");

    const cleanName = stripHtml(product.name || "");
    const rawDesc = product.shortDesc || product.meta || product.desc || "";
    const cleanDesc = stripHtml(rawDesc);
    const shortText = cleanDesc.length > 80 ? cleanDesc.substring(0, 80) + "..." : cleanDesc;
    const resolvedSku = chosenVariant?.sku || product.sku || targetId;

    store.addItem({
      id: targetId,
      productId: baseProductId,
      variantId: variantId || undefined,
      sku: resolvedSku,
      name: cleanName,
      price: price,
      quantity,
      stock: maxStock,
      stock_quantity: maxStock,
      image,
      img: image,
      variantLabel,
      desc: shortText || "Premium Mahsul",
      badge: product.tag || product.badge || "Doğal",
      ...(product.bundleId ? { bundleId: String(product.bundleId) } : {}),
      ...(product.bundleTitle ? { bundleTitle: String(product.bundleTitle) } : {}),
      ...(product.tastingBoxSize === 4 || product.tastingBoxSize === 6
        ? { tastingBoxSize: product.tastingBoxSize }
        : {}),
    });

    saveCart(getCart());
    trackAddToCart(
      {
        id: targetId,
        sku: product.sku || targetId,
        name: cleanName,
        category: product.categoryDisplay || product.category || "",
        variantLabel: stripHtml(variantLabel),
        price,
      },
      quantity
    );
    return true;
  } catch (e) {
    console.error("Error adding to cart", e);
    return false;
  }
}

export function updateCartQty(id, delta) {
  try {
    const targetId = String(id);
    const currentItems = getCart();
    const existing = currentItems.find(item => String(item.id) === targetId);

    if (existing) {
      const nextQty = Number(existing.quantity || 1) + delta;
      const maxStock = existing.stock != null 
        ? Number(existing.stock) 
        : (existing.stock_quantity != null ? Number(existing.stock_quantity) : 999);

      if (delta > 0 && nextQty > maxStock) {
        if (typeof window !== "undefined") {
          import("sonner").then(({ toast }) => {
            toast.error("Stok Sınırı Aşıldı!", {
              description: `Mevcut stok sınırı nedeniyle en fazla ${maxStock} adet alabilirsiniz.`
            });
          });
        }
        return false;
      }

      let updatedList = [];
      if (nextQty <= 0) {
        updatedList = currentItems.filter(item => String(item.id) !== targetId);
      } else {
        updatedList = currentItems.map(item =>
          String(item.id) === targetId ? { ...item, quantity: nextQty, qty: nextQty } : item
        );
      }

      // Update Zustand store FIRST so getCart() immediately reflects the new state when saveCart dispatches pekefe_cart_changed
      try {
        const store = useCartStore.getState();
        if (store) {
          if (nextQty <= 0) store.removeItem(targetId);
          else store.updateQuantity(targetId, nextQty);
        }
      } catch {}

      saveCart(updatedList);
      return true;
    }
  } catch (e) {
    console.error("Error updating cart qty", e);
  }
  return false;
}

export function removeFromCart(id) {
  try {
    const targetId = String(id);
    const currentItems = getCart();
    const removedItem = currentItems.find(item => String(item.id) === targetId);
    const updatedList = currentItems.filter(item => String(item.id) !== targetId);

    // Update Zustand store FIRST before dispatching pekefe_cart_changed
    try {
      const store = useCartStore.getState();
      if (store?.removeItem) {
        store.removeItem(targetId);
      }
    } catch {}

    saveCart(updatedList);
    if (removedItem) trackRemoveFromCart(removedItem);
  } catch (e) {
    console.error("Error removing from cart", e);
  }
}

export function clearCart() {
  try {
    saveCart([]);
    clearAppliedCoupon();
    try {
      const store = useCartStore.getState();
      if (store?.clearCart) {
        store.clearCart();
      }
    } catch {}
  } catch (e) {
    console.error("Error clearing cart", e);
  }
}

export function parseCartMoney(raw) {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  if (typeof raw !== "string") return 0;
  const cleaned = raw.replace(/[^\d.,-]/g, "").trim();
  if (!cleaned) return 0;
  const normalized =
    cleaned.includes(",") && cleaned.includes(".")
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.includes(",")
      ? cleaned.replace(",", ".")
      : /^\d{1,3}(\.\d{3})+$/.test(cleaned)
      ? cleaned.replace(/\./g, "")
      : cleaned;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Resolves a catalog product (including formatted string prices and variants)
 * into a ready-to-add cart item payload for upsell & recommendation cards.
 */
export function buildRecommendedCartItem(product) {
  if (!product) return null;
  const rawVars = Array.isArray(product.variants) ? product.variants : [];
  const chosenVariant =
    rawVars.find((v) => Number(v?.stock ?? product.stock ?? 1) > 0) || rawVars[0] || null;

  let vAttrs = chosenVariant?.attributes;
  if (typeof vAttrs === "string") {
    try {
      vAttrs = JSON.parse(vAttrs);
    } catch {
      vAttrs = {};
    }
  }
  const variantLabel = String(
    vAttrs?.size || chosenVariant?.size || vAttrs?.name || chosenVariant?.name || ""
  ).trim();

  const resolvedPrice =
    parseCartMoney(chosenVariant?.price) ||
    parseCartMoney(chosenVariant?.sale_price) ||
    parseCartMoney(product.numericPrice) ||
    parseCartMoney(product.sale_price) ||
    parseCartMoney(product.price) ||
    parseCartMoney(product.list_price) ||
    0;

  return {
    id: String(product.id),
    productId: String(product.id),
    slug: product.slug || undefined,
    sku: chosenVariant?.sku || product.sku || String(product.id),
    name: product.name || "PEKEFE Ürünü",
    price: resolvedPrice,
    stock: chosenVariant?.stock ?? product.stock ?? product.stock_quantity ?? 50,
    selectedVariant: chosenVariant || undefined,
    variantLabel: variantLabel || undefined,
    image: product.image || product.img || "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
    category: product.categoryDisplay || product.category || "Yöresel Ürünler",
  };
}
