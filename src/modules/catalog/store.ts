import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  id: string;
  productId?: string;
  variantId?: string;
  name: string;
  price: number;
  originalPrice?: number;
  cartDiscountRate?: number;
  bundleId?: string;
  bundleTitle?: string;
  tastingBoxSize?: 4 | 6;
  quantity: number; // Normalized field
  qty: number;      // Landing page fallback
  stock?: number;
  stock_quantity?: number;
  image: string;
  img?: string;     // B2C fallback
  desc?: string;    // B2C item description
  badge?: string;   // B2C tag badge
  variantLabel?: string; // e.g. "500g · Cam Kavanoz"
  sku?: string;
}

interface CartStore {
  items: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (isOpen: boolean) => void;
  addItem: (item: Omit<CartItem, "qty">) => void;
  removeItem: (id: string | number) => void;
  updateQuantity: (id: string | number, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  discountedTotal: number;
  totalItemDiscount: number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isCartOpen: false,
      cartTotal: 0,
      discountedTotal: 0,
      totalItemDiscount: 0,

      setIsCartOpen: (isOpen) => set({ isCartOpen: isOpen }),

      addItem: (newItem) => {
        const itemPrice = Number(newItem.price) || 0;
        if (itemPrice <= 0) {
          console.warn("Attempted to add 0 TL product to cart:", newItem);
          return;
        }

        const rawStock = newItem.stock ?? newItem.stock_quantity;
        const maxStock = rawStock !== undefined && rawStock !== null ? Number(rawStock) : null;
        if (maxStock !== null && maxStock <= 0) {
          console.warn("Attempted to add out-of-stock product to cart:", newItem);
          return;
        }

        let finalItems: CartItem[] = [];
        set((state) => {
          const itemId = String(newItem.id);
          const existingIndex = state.items.findIndex((item) => String(item.id) === itemId);
          const updatedItems = [...state.items];

          if (existingIndex > -1) {
            const currentItem = updatedItems[existingIndex];
            const itemCap = maxStock ?? (currentItem.stock != null ? Number(currentItem.stock) : null);
            const desiredQty = (currentItem.quantity || 1) + (newItem.quantity || 1);
            const newQty = itemCap !== null ? Math.min(desiredQty, itemCap) : desiredQty;
            updatedItems[existingIndex] = {
              ...currentItem,
              stock: itemCap ?? currentItem.stock,
              quantity: newQty,
              qty: newQty,
              ...(newItem.bundleId ? { bundleId: newItem.bundleId } : {}),
              ...(newItem.bundleTitle ? { bundleTitle: newItem.bundleTitle } : {}),
              ...(newItem.tastingBoxSize ? { tastingBoxSize: newItem.tastingBoxSize } : {}),
            };
          } else {
            const desiredQty = newItem.quantity || 1;
            const safeQty = maxStock !== null ? Math.min(desiredQty, maxStock) : desiredQty;
            updatedItems.push({
              ...newItem,
              id: itemId,
              quantity: safeQty,
              qty: safeQty,
            });
          }

          finalItems = updatedItems;
          const cartTotal = updatedItems.reduce((total, item) => total + item.price * item.quantity, 0);
          const totalItemDiscount = updatedItems.reduce((total, item) => {
            const rate = item.cartDiscountRate ?? 0;
            if (rate > 0) {
              return total + item.price * item.quantity * (rate / 100);
            }
            return total;
          }, 0);
          const discountedTotal = Math.max(0, cartTotal - totalItemDiscount);

          return {
            items: updatedItems,
            cartTotal,
            totalItemDiscount,
            discountedTotal,
          };
        });

        // Dispatch AFTER Zustand state is committed so listeners reading getCart() see the updated state immediately
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("pekefe_cart", JSON.stringify(finalItems));
            window.dispatchEvent(new Event("pekefe_cart_changed"));
          } catch {}
        }
      },

      removeItem: (id) => {
        let finalItems: CartItem[] = [];
        set((state) => {
          const targetId = String(id);
          const updatedItems = state.items.filter((item) => String(item.id) !== targetId);
          finalItems = updatedItems;

          const cartTotal = updatedItems.reduce((total, item) => total + item.price * item.quantity, 0);
          const totalItemDiscount = updatedItems.reduce((total, item) => {
            const rate = item.cartDiscountRate ?? 0;
            if (rate > 0) {
              return total + item.price * item.quantity * (rate / 100);
            }
            return total;
          }, 0);
          const discountedTotal = Math.max(0, cartTotal - totalItemDiscount);

          return {
            items: updatedItems,
            cartTotal,
            totalItemDiscount,
            discountedTotal,
          };
        });

        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("pekefe_cart", JSON.stringify(finalItems));
            window.dispatchEvent(new Event("pekefe_cart_changed"));
          } catch {}
        }
      },

      updateQuantity: (id, quantity) => {
        const targetId = String(id);
        if (quantity < 1) {
          get().removeItem(targetId);
          return;
        }

        let finalItems: CartItem[] = [];
        set((state) => {
          const updatedItems = state.items.map((item) => {
            if (String(item.id) !== targetId) return item;
            const rawStock = item.stock ?? item.stock_quantity;
            const maxStock = rawStock !== undefined && rawStock !== null ? Number(rawStock) : null;
            const safeQty = maxStock !== null && maxStock > 0 ? Math.min(quantity, maxStock) : quantity;
            return { ...item, quantity: safeQty, qty: safeQty };
          });
          finalItems = updatedItems;

          const cartTotal = updatedItems.reduce((total, item) => total + item.price * item.quantity, 0);
          const totalItemDiscount = updatedItems.reduce((total, item) => {
            const rate = item.cartDiscountRate ?? 0;
            if (rate > 0) {
              return total + item.price * item.quantity * (rate / 100);
            }
            return total;
          }, 0);
          const discountedTotal = Math.max(0, cartTotal - totalItemDiscount);

          return {
            items: updatedItems,
            cartTotal,
            totalItemDiscount,
            discountedTotal,
          };
        });

        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("pekefe_cart", JSON.stringify(finalItems));
            window.dispatchEvent(new Event("pekefe_cart_changed"));
          } catch {}
        }
      },

      clearCart: () => {
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("pekefe_cart", JSON.stringify([]));
            window.dispatchEvent(new Event("pekefe_cart_changed"));
          } catch (e) {}
        }
        set({
          items: [],
          cartTotal: 0,
          discountedTotal: 0,
          totalItemDiscount: 0,
        });
      },
    }),
    {
      name: "pekefe_cart", // Standardized localStorage key
      partialize: (state) => ({
        items: state.items,
      }),
      merge: (persistedState: any, currentState) => {
        const items = persistedState?.items || [];
        const mappedItems = items.map((item: any) => {
          const quantity = item.quantity || item.qty || 1;
          return {
            id: String(item.id),
            name: item.name || "",
            price: Number(item.price) || 0,
            originalPrice: item.originalPrice ? Number(item.originalPrice) : undefined,
            cartDiscountRate: item.cartDiscountRate ? Number(item.cartDiscountRate) : undefined,
            quantity,
            qty: quantity,
            image: item.image || item.img || "/premium-pekefe-kavanoz.png",
            img: item.img || item.image || "/premium-pekefe-kavanoz.png",
            desc: item.desc || "Özel Cam Kavanoz",
            badge: item.badge || "Geleneksel",
            variantLabel: item.variantLabel || "",
            sku: item.sku || "",
          };
        });

        const cartTotal = mappedItems.reduce((total: number, item: any) => total + item.price * item.quantity, 0);
        const totalItemDiscount = mappedItems.reduce((total: number, item: any) => {
          const rate = item.cartDiscountRate ?? 0;
          if (rate > 0) {
            return total + item.price * item.quantity * (rate / 100);
          }
          return total;
        }, 0);
        const discountedTotal = Math.max(0, cartTotal - totalItemDiscount);

        return {
          ...currentState,
          items: mappedItems,
          cartTotal,
          totalItemDiscount,
          discountedTotal,
        };
      },
    }
  )
);
