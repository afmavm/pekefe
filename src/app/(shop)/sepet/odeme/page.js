"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Toast } from "@/components/ui/Toast";
import { getCart, saveCart, clearCart, addToCart, clearAppliedCoupon, buildRecommendedCartItem } from "@/utils/cartStorage";
import { trackBeginCheckout, trackAddShippingInfo, trackAddPaymentInfo, setEnhancedUserData } from "@/lib/gtm-ecommerce";
import { calculateShippingSummary } from "@/lib/shipping-calculator";
import { getProducts, fetchLiveProducts } from "@/utils/productsStorage";
import { turkeyLocations } from "@/data/turkey-locations";
import { CreditCard, Landmark, FileText, Truck, ShieldCheck, Check, Scale, Lock } from "lucide-react";

export default function Odeme() {
  const router = useRouter();
  const sessionResult = useSession() || {};
  const session = sessionResult.data;

  // Selected Options
  const [shippingMethod, setShippingMethod] = useState("standard"); // standard, express
  const [paymentMethod, setPaymentMethod] = useState("creditCard"); // creditCard, bankTransfer, openAccount
  const [selectedCarrier, setSelectedCarrier] = useState("");

  // Form Inputs
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    city: "İstanbul",
    district: "",
    address: "",
  });

  // Credit Card Inputs
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [nameOnCard, setNameOnCard] = useState("");

  // States
  const [subtotal, setSubtotal] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [serverQuote, setServerQuote] = useState(null);
  const [priceSyncNotice, setPriceSyncNotice] = useState("");
  const [toast, setToast] = useState({ isOpen: false, message: "", type: "info" });
  const errorBoxRef = useRef(null);

  const showInlineError = (msg) => {
    setErrorMsg(msg);
    if (typeof window !== "undefined") {
      setTimeout(() => {
        errorBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
    }
  };
  const [bankAccounts, setBankAccounts] = useState([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [siteSettings, setSiteSettings] = useState(null);
  const [paytrToken, setPaytrToken] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [isB2BCustomer, setIsB2BCustomer] = useState(false);
  const [copiedIban, setCopiedIban] = useState("");
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const trackedCheckoutRef = useRef(false);

  useEffect(() => {
    if (trackedCheckoutRef.current || !Array.isArray(cartItems) || cartItems.length === 0) return;
    trackedCheckoutRef.current = true;
    trackBeginCheckout(cartItems, subtotal, appliedCoupon?.code || null);
  }, [cartItems, subtotal, appliedCoupon]);

  const lastTrackedShippingRef = useRef("");
  useEffect(() => {
    if (!selectedCarrier || !Array.isArray(cartItems) || cartItems.length === 0) return;
    const key = `${selectedCarrier}:${shippingMethod}`;
    if (lastTrackedShippingRef.current === key) return;
    lastTrackedShippingRef.current = key;
    trackAddShippingInfo(cartItems, subtotal, `${selectedCarrier} (${shippingMethod})`, appliedCoupon?.code || null);
  }, [selectedCarrier, shippingMethod, cartItems, subtotal, appliedCoupon]);

  const lastTrackedPaymentRef = useRef("");
  useEffect(() => {
    if (!paymentMethod || !Array.isArray(cartItems) || cartItems.length === 0) return;
    if (lastTrackedPaymentRef.current === paymentMethod) return;
    lastTrackedPaymentRef.current = paymentMethod;
    trackAddPaymentInfo(cartItems, subtotal, paymentMethod, appliedCoupon?.code || null);
  }, [paymentMethod, cartItems, subtotal, appliedCoupon]);

  // Sessiz Terk Edilen Sepet Yakalama (Retention Engine — 2.5s debounce)
  useEffect(() => {
    if (!Array.isArray(cartItems) || cartItems.length === 0) return;
    const sessionRole = String(session?.user?.role || "").toUpperCase();
    const isStaff = ["ADMIN", "SUPER_ADMIN", "ORDER_MANAGER", "STOCK_MANAGER", "ACCOUNTANT", "PRODUCTION_MANAGER", "CONTENT_EDITOR", "SUPPORT_AGENT", "BRANCH_MANAGER", "WAREHOUSE_SUPERVISOR", "SALES_STAFF"].includes(sessionRole);
    const rawEmail = (formData.email || (!isStaff ? session?.user?.email : "") || "").trim().toLowerCase();
    const emailVal = (rawEmail === "admin@pekefe.com" || rawEmail === "guest@nexab2b.com") ? "" : rawEmail;
    const phoneVal = (formData.phone || "").trim();
    if ((!emailVal || !emailVal.includes("@")) && phoneVal.replace(/\D/g, "").length < 10) return;

    const timer = setTimeout(() => {
      const fullName = `${formData.firstName || ""} ${formData.lastName || ""}`.trim() || session?.user?.name || "";
      fetch("/api/retention/abandoned-cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fullName,
          email: emailVal,
          phone: phoneVal,
          items: cartItems,
          subtotal,
        }),
      }).catch(() => {});
    }, 2500);

    return () => clearTimeout(timer);
  }, [cartItems, subtotal, formData.email, formData.phone, formData.firstName, formData.lastName, session]);

  const formatIbanDisplay = (raw) => {
    const clean = String(raw || "").replace(/\s+/g, "").toUpperCase();
    return clean.replace(/(.{4})/g, "$1 ").trim();
  };

  const handleCopyIban = (iban, key = "default") => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText((iban || "").replace(/\s+/g, "").toUpperCase());
      setCopiedIban(key);
      setTimeout(() => setCopiedIban(""), 2500);
    }
  };

  // Load Applied Coupon from Cart & re-validate live against server
  useEffect(() => {
    try {
      const stored = localStorage.getItem("pekefe_applied_coupon");
      if (stored) {
        setAppliedCoupon(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Error loading applied coupon:", e);
    }
  }, []);

  useEffect(() => {
    if (cartItems.length === 0 || subtotal <= 0) {
      if (appliedCoupon) {
        setAppliedCoupon(null);
        clearAppliedCoupon();
      }
      return;
    }
    if (!appliedCoupon?.code) return;

    let cancelled = false;
    const recoverCartId = (() => {
      try {
        return sessionStorage.getItem("pekefe_recovery_cart_id") || undefined;
      } catch {
        return undefined;
      }
    })();

    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: appliedCoupon.code,
        cartTotal: subtotal,
        recoverCartId,
      }),
    })
      .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => null) }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok || !data?.success) {
          // Geçersiz, süresi dolmuş, başka kullanıcıya ait veya daha önce kullanılmış kuponu temizle
          setAppliedCoupon(null);
          clearAppliedCoupon();
          return;
        }
        const freshDiscount = Number(data.discountAmount || 0);
        if (Math.abs(freshDiscount - Number(appliedCoupon.discountAmount || 0)) > 0.01) {
          const updated = {
            ...appliedCoupon,
            discountAmount: freshDiscount,
            type: data.coupon?.type || appliedCoupon.type,
            value: data.coupon?.value ?? appliedCoupon.value,
          };
          setAppliedCoupon(updated);
          localStorage.setItem("pekefe_applied_coupon", JSON.stringify(updated));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [cartItems.length, subtotal, appliedCoupon?.code, session?.user?.email]);

  // Fetch Bank Accounts and CMS Settings live (no-store + refresh on tab focus)
  useEffect(() => {
    const loadLiveFinanceData = () => {
      const ts = Date.now();
      fetch(`/api/settings?t=${ts}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) setSiteSettings(data);
        })
        .catch((e) => console.error("Error loading settings:", e));

      fetch(`/api/accounting/banks?t=${ts}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const list = Array.isArray(data) ? data : (data?.data || []);
          setBankAccounts(list);
        })
        .catch((e) => console.error("Error loading bank accounts:", e))
        .finally(() => setBanksLoading(false));
    };

    loadLiveFinanceData();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") loadLiveFinanceData();
    };
    window.addEventListener("focus", loadLiveFinanceData);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", loadLiveFinanceData);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const [allProducts, setAllProducts] = useState([]);
  useEffect(() => {
    setAllProducts(getProducts());
    fetchLiveProducts().then((live) => {
      if (live && live.length > 0) {
        setAllProducts(live);
      }
    });
  }, []);

  const recommendations = useMemo(() => {
    if (!Array.isArray(allProducts) || allProducts.length === 0) return [];
    const cartIds = new Set((cartItems || []).map((item) => String(item.productId || item.id)));
    const available = allProducts.filter((p) => !cartIds.has(String(p.id)));
    return (available.length > 0 ? available : allProducts).slice(0, 4);
  }, [allProducts, cartItems]);

  // Misafir Ödeme (Guest Checkout) Aktif: Üye olmadan da doğrudan sipariş verilebilir.
  const isGuestCheckout = sessionResult.status === "unauthenticated";

  // Pre-fill user data if logged in
  useEffect(() => {
    if (session?.user) {
      const fullName = session.user.name || "";
      const nameParts = fullName.split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";

      setFormData((prev) => ({
        ...prev,
        firstName: prev.firstName || firstName,
        lastName: prev.lastName || lastName,
        email: session.user.email || prev.email,
      }));

      // Set default name on card
      if (!nameOnCard && fullName) {
        setNameOnCard(fullName.toUpperCase());
      }

      // Kullanıcının onaylı B2B müşterisi olup olmadığını sunucudan canlı doğrula
      fetch(`/api/b2b/limits?t=${Date.now()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          setIsB2BCustomer(Boolean(data?.isB2B));
        })
        .catch(() => setIsB2BCustomer(false));
    } else {
      setIsB2BCustomer(false);
    }
  }, [session]);

  // Load Cart & Handle PayTR return error query param
  useEffect(() => {
    const items = getCart();
    setCartItems(items);
    const sum = items.reduce((acc, item) => acc + Number(item.price || 0) * Number(item.quantity || 1), 0);
    setSubtotal(sum);

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("error") === "paytr") {
        setErrorMsg("Ödeme işlemi tamamlanamadı veya bankanız tarafından onaylanmadı. Kart bilgilerinizi kontrol ederek tekrar deneyebilirsiniz.");
        params.delete("error");
        const nextUrl = params.toString()
          ? `${window.location.pathname}?${params.toString()}`
          : window.location.pathname;
        window.history.replaceState({}, "", nextUrl);
      }
    }

    if (items.length === 0) {
      setErrorMsg("Sepetiniz boş. Lütfen alışverişe devam edin.");
    }
  }, []);

  const applyServerQuote = (quote) => {
    if (!quote || typeof quote !== "object") return;
    setServerQuote(quote);

    if (Array.isArray(quote.items) && quote.items.length > 0) {
      setCartItems((prevItems) => {
        if (!Array.isArray(prevItems) || prevItems.length === 0) return prevItems;
        let hasPriceChange = false;
        const nextItems = prevItems.map((prevIt) => {
          const matched =
            quote.items.find((qi) => String(qi.id) === String(prevIt.id)) ||
            quote.items.find(
              (qi) =>
                String(qi.productId) === String(prevIt.productId || prevIt.id) &&
                String(qi.variantId || "") === String(prevIt.variantId || "")
            );
          if (!matched) return prevIt;
          const nextPrice = Number(matched.unitPrice);
          const nextReason = matched.discountReason || "";
          const prevReason = prevIt.discountReason || "";
          const priceDiff =
            Number.isFinite(nextPrice) &&
            nextPrice > 0 &&
            Math.abs(nextPrice - Number(prevIt.price || 0)) > 0.01;
          if (priceDiff || nextReason !== prevReason) {
            hasPriceChange = true;
          }
          return {
            ...prevIt,
            price: Number.isFinite(nextPrice) && nextPrice > 0 ? nextPrice : prevIt.price,
            discountReason: nextReason || prevIt.discountReason,
            weight: matched.weight ?? prevIt.weight,
            kg: matched.kg ?? prevIt.kg,
            gram: matched.gram ?? prevIt.gram,
          };
        });
        if (hasPriceChange) {
          saveCart(nextItems);
          const nextSum = nextItems.reduce(
            (acc, it) => acc + Number(it.price || 0) * Number(it.quantity || 1),
            0
          );
          setSubtotal(nextSum);
          return nextItems;
        }
        return prevItems;
      });
    }

    if (Number.isFinite(Number(quote.itemsSubtotal))) {
      setSubtotal(Number(quote.itemsSubtotal));
    }

    if (Array.isArray(quote.priceAdjustments) && quote.priceAdjustments.length > 0) {
      setPriceSyncNotice("Güncel katalog ve paket fiyatları sepetinize yansıtıldı.");
    } else if (quote.couponWarning) {
      setPriceSyncNotice(String(quote.couponWarning));
    } else {
      setPriceSyncNotice("");
    }
  };

  const cartPayloadForQuote = useMemo(
    () =>
      cartItems.map((item) => ({
        id: String(item.id),
        productId: String(item.productId || item.id),
        variantId: item.variantId ? String(item.variantId) : undefined,
        variantLabel: item.variantLabel || "",
        sku: item.sku || item.id,
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity),
        bundleId: item.bundleId || undefined,
        tastingBoxSize: item.tastingBoxSize || undefined,
        weight: item.weight || "",
      })),
    [cartItems]
  );

  const cartSyncSignature = useMemo(
    () =>
      cartPayloadForQuote
        .map((i) => `${i.id}:${i.quantity}:${i.bundleId || ""}:${i.tastingBoxSize || ""}`)
        .join("|"),
    [cartPayloadForQuote]
  );

  const cartPayloadRef = useRef([]);
  useEffect(() => {
    cartPayloadRef.current = cartPayloadForQuote;
  }, [cartPayloadForQuote]);

  useEffect(() => {
    if (!cartSyncSignature) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            cart: cartPayloadRef.current,
            email: formData.email || session?.user?.email || "",
            paymentMethod,
            selectedCarrierName: selectedCarrier,
            couponCode: appliedCoupon?.code || "",
          }),
        });
        const text = await res.text();
        let data = null;
        try {
          data = JSON.parse(text);
        } catch {}
        if (!cancelled && res.ok && data?.success) {
          applyServerQuote(data);
        }
      } catch (e) {
        if (e?.name !== "AbortError") {
          console.warn("[QUOTE_SYNC_WARN]:", e);
        }
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [cartSyncSignature, selectedCarrier, paymentMethod, appliedCoupon?.code, formData.email, session?.user?.email]);

  const activeServerQuote = cartItems.length > 0 ? serverQuote : null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === "city") {
      setFormData((prev) => ({
        ...prev,
        city: value,
        district: "", // Reset district when city changes
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCardNumberChange = (e) => {
    let value = e.target.value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    let matches = value.match(/\d{1,16}/g);
    let match = (matches && matches[0]) || "";
    let parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    setCardNumber(parts.join(" "));
  };

  const handleExpiryChange = (e) => {
    let value = e.target.value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    if (value.length > 2) {
      setExpiry(value.substring(0, 2) + "/" + value.substring(2, 4));
    } else {
      setExpiry(value);
    }
  };

  const handleCvvChange = (e) => {
    let value = e.target.value.replace(/[^0-9]/gi, "").substring(0, 3);
    setCvv(value);
  };

  // Extract true physical weight in Kg from variant label, name, or metadata
  const extractItemWeightInKg = (item) => {
    if (!item) return 0.5;
    
    // 1. Direct numeric properties
    if (item.weight && !isNaN(Number(item.weight))) {
      const w = Number(item.weight);
      return w >= 50 ? w / 1000 : w;
    }
    if (item.kg && !isNaN(Number(item.kg))) {
      return Number(item.kg);
    }
    if (item.gram && !isNaN(Number(item.gram))) {
      return Number(item.gram) / 1000;
    }

    // 2. Parse from variantLabel, name or description
    const text = `${item.variantLabel || ""} ${item.name || ""} ${item.desc || ""}`.toLowerCase();
    
    // e.g. "1.5 kg", "1 kg", "2.5kg", "5 kg teneke"
    const kgMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|kilo|kilogram)\b/);
    if (kgMatch) {
      const val = parseFloat(kgMatch[1].replace(",", "."));
      if (!isNaN(val) && val > 0) return val;
    }

    // e.g. "400g", "500 gr", "850 gr", "1000 g"
    const grMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:gr|g|gram)\b/);
    if (grMatch) {
      const val = parseFloat(grMatch[1].replace(",", "."));
      if (!isNaN(val) && val > 0) return val / 1000;
    }

    // e.g. "500 ml", "1 lt"
    const ltMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:lt|litre|l)\b/);
    if (ltMatch) {
      const val = parseFloat(ltMatch[1].replace(",", "."));
      if (!isNaN(val) && val > 0) return val;
    }
    const mlMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:ml)\b/);
    if (mlMatch) {
      const val = parseFloat(mlMatch[1].replace(",", "."));
      if (!isNaN(val) && val > 0) return val / 1000;
    }

    // Fallback: 500g standard jar
    return 0.5;
  };

  // Calculate True Total Cart Weight in Kilograms
  const totalCartWeightKg = useMemo(() => {
    return cartItems.reduce((acc, item) => {
      const itemKg = extractItemWeightInKg(item);
      return acc + itemKg * (item.quantity || 1);
    }, 0);
  }, [cartItems]);

  // Calculate Accurate Volumetric Desi (Cam ambalaj koruma kutusu payı dahil standart desi)
  const totalCartDesi = useMemo(() => {
    if (totalCartWeightKg <= 0) return 1;
    // 1 kg pekmez kavanozu koruma paketiyle ~1.5 desi hacmindedir
    const calculatedDesi = Math.ceil(totalCartWeightKg * 1.5);
    return Math.max(1, calculatedDesi);
  }, [totalCartWeightKg]);

  // Helper function to match Desi/Weight Tiers configured in Admin Panel
  const getCarrierTierFee = (carrierObj, totalDesi) => {
    if (!carrierObj) return 150;
    if (carrierObj.pricingType === "flat") {
      return Number(carrierObj.fallbackFee ?? 150);
    }
    const tiers = carrierObj.tiers;
    if (Array.isArray(tiers) && tiers.length > 0) {
      const match = tiers.find(
        (t) => totalDesi >= Number(t.minDesi) && totalDesi <= Number(t.maxDesi)
      );
      if (match) return Number(match.price);

      // If totalDesi exceeds all defined maxDesi tiers
      const sorted = [...tiers].sort((a, b) => Number(b.maxDesi) - Number(a.maxDesi));
      if (sorted[0] && totalDesi > Number(sorted[0].maxDesi)) {
        if (carrierObj.outOfRangeBehavior === "highest" || !carrierObj.outOfRangeBehavior) {
          return Number(sorted[0].price);
        }
      }
    }
    return Number(carrierObj.fallbackFee ?? 150);
  };

  // Live Dynamic Shipping calculations from Management / CMS Settings per Selected Carrier
  const getCarrierLogo = (carrier) => {
    if (carrier.logoUrl && typeof carrier.logoUrl === "string" && carrier.logoUrl.trim()) {
      return carrier.logoUrl.trim();
    }
    const nameLower = (carrier.name || "").toLowerCase();
    if (nameLower.includes("yurtiçi") || nameLower.includes("yurtici") || nameLower.includes("yurt i̇çi") || nameLower.includes("yurt ici")) return "/logos/yurtici.svg";
    if (nameLower.includes("aras")) return "/logos/aras.svg";
    if (nameLower.includes("mng")) return "/logos/mng.svg";
    if (nameLower.includes("dhl")) return "/logos/dhl.svg";
    if (nameLower.includes("ptt")) return "/logos/ptt.svg";
    if (nameLower.includes("sürat") || nameLower.includes("surat")) return "/logos/surat.svg";
    if (nameLower.includes("jet") || nameLower.includes("hepsi")) return "/logos/hepsijet.svg";
    return null;
  };

  const parsedShippingCarriers = useMemo(() => {
    if (!siteSettings?.shippingCarriers) return [];
    let list = siteSettings.shippingCarriers;
    if (typeof list === "string") {
      try {
        list = JSON.parse(list);
      } catch (e) {
        list = [];
      }
    }
    if (Array.isArray(list) && list.length > 0) {
      return list.filter((c) => c.isActive !== false);
    }
    return [];
  }, [siteSettings]);

  const activeCarriers = parsedShippingCarriers;

  // Auto select first active carrier if current selection is empty or not in active list
  useEffect(() => {
    if (activeCarriers.length > 0) {
      const exists =
        selectedCarrier &&
        activeCarriers.some(
          (c) =>
            c.name.toLocaleLowerCase("tr").includes(selectedCarrier.toLocaleLowerCase("tr")) ||
            selectedCarrier.toLocaleLowerCase("tr").includes(c.name.toLocaleLowerCase("tr"))
        );
      if (!exists) {
        setSelectedCarrier(activeCarriers[0].name);
      }
    }
  }, [activeCarriers, selectedCarrier]);

  const currentCarrierObj = activeCarriers.find(
    c => c.name.toLocaleLowerCase('tr').includes(selectedCarrier.toLocaleLowerCase('tr')) ||
         selectedCarrier.toLocaleLowerCase('tr').includes(c.name.toLocaleLowerCase('tr'))
  ) || activeCarriers[0];

  const isCouponFreeShipping = appliedCoupon?.type === "free_shipping";
  const currentShippingSummary = useMemo(
    () =>
      calculateShippingSummary({
        carrier: currentCarrierObj,
        subtotal,
        cartItems,
        siteSettings,
        isCouponFreeShipping,
      }),
    [currentCarrierObj, subtotal, cartItems, siteSettings, isCouponFreeShipping]
  );

  const isCurrentCarrierAlwaysFree = currentShippingSummary.isCarrierAlwaysFree;
  const isCurrentCarrierReceiverPay = activeServerQuote
    ? Boolean(activeServerQuote.isReceiverPay)
    : currentShippingSummary.isReceiverPay;
  const carrierFreeThreshold = activeServerQuote
    ? Number(activeServerQuote.freeThreshold ?? currentShippingSummary.freeThreshold)
    : currentShippingSummary.freeThreshold;
  const carrierFee = activeServerQuote
    ? Number(activeServerQuote.carrierBaseFee ?? currentShippingSummary.carrierBaseFee)
    : currentShippingSummary.carrierBaseFee;
  const isShippingFree = activeServerQuote
    ? Boolean(activeServerQuote.isFreeShipping)
    : currentShippingSummary.isShippingFree;
  const shippingCost = activeServerQuote
    ? Number(activeServerQuote.shippingFee ?? 0)
    : currentShippingSummary.shippingCost;

  // Coupon Discount (Prefer authoritative serverQuote, fallback to dynamic calc)
  const localCouponDiscount = useMemo(() => {
    if (!appliedCoupon || subtotal <= 0 || cartItems.length === 0) return 0;
    if (appliedCoupon.type === "percentage" && Number(appliedCoupon.value) > 0) {
      return Math.min(subtotal, Math.round(((subtotal * Number(appliedCoupon.value)) / 100) * 100) / 100);
    }
    if (appliedCoupon.type === "fixed" && Number(appliedCoupon.value) > 0) {
      return Math.min(subtotal, Number(appliedCoupon.value));
    }
    return Math.min(subtotal, Number(appliedCoupon.discountAmount || 0));
  }, [appliedCoupon, subtotal, cartItems.length]);

  const couponDiscount = activeServerQuote ? Number(activeServerQuote.couponDiscount || 0) : localCouponDiscount;
  const cartCampaignDiscount = activeServerQuote ? Number(activeServerQuote.cartDiscount || 0) : 0;

  // Bank Transfer Extra Discount (Dynamic from Management Settings — never hardcode phantom 2%)
  const bankDiscountRate = activeServerQuote
    ? Number(activeServerQuote.bankTransferDiscountRate ?? 0)
    : Number(siteSettings?.bankTransferDiscountRate ?? 0);
  const bankDiscount = activeServerQuote
    ? Number(activeServerQuote.bankTransferDiscount || 0)
    : (paymentMethod === "bankTransfer" ? Math.max(0, subtotal - couponDiscount) * (bankDiscountRate / 100) : 0);

  // Cash on Delivery Fee (Dynamic from Management Settings)
  const codFee = activeServerQuote
    ? Number(activeServerQuote.codFee || 0)
    : (paymentMethod === "cashOnDelivery" ? Number(siteSettings?.cashOnDeliveryFee ?? 25) : 0);
  const grandTotal = activeServerQuote
    ? Number(activeServerQuote.grandTotal ?? 0)
    : Math.max(0, subtotal - couponDiscount - bankDiscount + shippingCost + codFee);

  // Parse dynamic payment methods from Admin / Settings
  const activePaymentMethods = useMemo(() => {
    let configMap = null;
    if (siteSettings?.paymentMethodsConfig) {
      try {
        const parsed = typeof siteSettings.paymentMethodsConfig === "string"
          ? JSON.parse(siteSettings.paymentMethodsConfig)
          : siteSettings.paymentMethodsConfig;
        if (Array.isArray(parsed)) {
          configMap = {};
          parsed.forEach((m) => { configMap[m.id] = m.enabled; });
        }
      } catch (e) {}
    }

    const allMethods = [
      {
        id: "creditCard",
        label: "Kredi / Banka Kartı",
        iconType: "creditCard",
        badge: null,
        desc: "3D Secure Güvenli Ödeme",
        enabled: configMap ? configMap.creditCard !== false : true,
      },
      {
        id: "bankTransfer",
        label: "Banka Havalesi / EFT",
        iconType: "bankTransfer",
        badge: (siteSettings?.bankTransferDiscountRate ?? 0) > 0 ? `%${siteSettings.bankTransferDiscountRate} İndirimli` : null,
        desc: "Anında FAST / Havale",
        enabled: configMap ? configMap.bankTransfer !== false : true,
      },
      {
        id: "openAccount",
        label: "B2B Vadeli Açık Hesap",
        iconType: "openAccount",
        badge: "Kurumsal",
        desc: "Anlaşmalı Bayiler",
        enabled: isB2BCustomer && (configMap ? configMap.openAccount !== false : true),
      },
      {
        id: "cashOnDelivery",
        label: "Kapıda Ödeme",
        iconType: "cashOnDelivery",
        badge: (siteSettings?.cashOnDeliveryFee ?? 0) > 0 ? `+₺${siteSettings.cashOnDeliveryFee}` : null,
        desc: "Teslimatta Kapıda Öde",
        enabled: configMap ? configMap.cashOnDelivery === true : (siteSettings?.cashOnDeliveryEnabled ?? false),
      },
    ];

    return allMethods.filter((m) => m.enabled);
  }, [siteSettings, isB2BCustomer]);

  // Keep paymentMethod selection valid if settings change
  useEffect(() => {
    if (activePaymentMethods.length > 0) {
      const isCurrentValid = activePaymentMethods.some((m) => m.id === paymentMethod);
      if (!isCurrentValid) {
        setPaymentMethod(activePaymentMethods[0].id);
      }
    }
  }, [activePaymentMethods, paymentMethod]);

  // Card brand icon check
  const getCardBrand = () => {
    const cleanNum = cardNumber.replace(/\s+/g, "");
    if (cleanNum.startsWith("4")) return "VISA";
    if (/^5[1-5]/.test(cleanNum) || /^2[2-7]/.test(cleanNum)) return "MASTERCARD";
    if (/^9792/.test(cleanNum) || /^65/.test(cleanNum)) return "TROY";
    return null;
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    // Validate Required Fields
    if (!formData.firstName || !formData.lastName || !formData.address || !formData.phone || !formData.city) {
      showInlineError("Lütfen teslimat adresi ve iletişim bilgilerini eksiksiz doldurunuz.");
      return;
    }

    if (formData.phone.replace(/\D/g, "").length < 10) {
      showInlineError("Lütfen geçerli bir telefon numarası giriniz.");
      return;
    }

    if (!formData.email || !formData.email.includes("@")) {
      showInlineError("Sipariş onayı ve kargo takibi için lütfen geçerli bir e-posta adresi giriniz.");
      return;
    }

    if (cartItems.length === 0) {
      showInlineError("Sepetinizde ürün bulunmuyor. Lütfen mağazamızdan ürün ekleyin.");
      return;
    }

    // Payment-Specific Validations
    // Not: PayTR iFrame entegrasyonunda kart bilgileri PayTR'in BDDK/PCI-DSS onayli guvenli iframe formunda girilir.
    setIsSubmitting(true);

    const resolvedCheckoutEmail = String(formData.email || session?.user?.email || "").trim();
    const resolvedFullName = `${formData.firstName} ${formData.lastName}`.trim();

    // Google Ads Gelişmiş Dönüşümler: PayTR yönlendirmesinden önce erken user_data kaydı
    setEnhancedUserData({
      email: resolvedCheckoutEmail,
      phone: formData.phone,
      firstName: formData.firstName,
      lastName: formData.lastName,
      customerName: resolvedFullName,
      city: formData.city,
      district: formData.district || "",
      address: formData.address,
      fullAddress: formData.address,
    });

    const instantOrderObj = {
      orderId: `PKF-${Math.floor(100000 + Math.random() * 900000)}`,
      date: new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }),
      items: cartItems.map((item) => ({
        id: item.id,
        productId: item.productId || item.id,
        variantId: item.variantId || null,
        variantLabel: item.variantLabel || "",
        weight: item.weight || "",
        name: item.name,
        desc: item.variantLabel || item.desc || item.shortDesc || `${item.quantity} Adet`,
        price: Number(item.price),
        quantity: Number(item.quantity),
        img: item.img || item.image || "/premium-pekefe-kavanoz.png"
      })),
      subtotal: subtotal,
      shippingCost: shippingCost,
      total: grandTotal,
      paymentMethod: paymentMethod,
      email: resolvedCheckoutEmail,
      couponCode: appliedCoupon?.code || null,
      shippingAddress: {
        name: resolvedFullName,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: resolvedCheckoutEmail,
        address: formData.address,
        fullAddress: formData.address,
        district: formData.district || "",
        city: `${formData.district ? `${formData.district} / ` : ""}${formData.city}`,
        phone: formData.phone,
      }
    };

    try {
      const jsonStr = JSON.stringify(instantOrderObj);
      localStorage.setItem("pekefe_completed_order", jsonStr);
      sessionStorage.setItem("pekefe_completed_order", jsonStr);
      document.cookie = `pekefe_completed_order=${encodeURIComponent(jsonStr)}; path=/; max-age=3600`;
    } catch (e) {}

    // PayTR Credit Card Flow
    if (paymentMethod === "creditCard") {
      try {
        let detectedClientIp = "";
        try {
          const ipFetch = await fetch("https://api.ipify.org?format=json", { signal: AbortSignal.timeout(1500) });
          if (ipFetch.ok) {
            const ipJson = await ipFetch.json();
            detectedClientIp = ipJson.ip;
          }
        } catch (e) {}

        const paytrPayload = {
          clientIp: detectedClientIp,
          name: `${formData.firstName} ${formData.lastName}`.trim(),
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          district: formData.district || "",
          cart: cartItems.map((item) => ({
            id: String(item.id),
            productId: String(item.productId || item.id),
            variantId: item.variantId ? String(item.variantId) : undefined,
            variantLabel: item.variantLabel || "",
            weight: item.weight || "",
            sku: item.sku || item.id,
            name: item.name,
            price: Number(item.price),
            quantity: Number(item.quantity),
            bundleId: item.bundleId || undefined,
            tastingBoxSize: item.tastingBoxSize || undefined,
          })),
          cartTotal: grandTotal,
          couponCode: appliedCoupon?.code || undefined,
          shippingFee: shippingCost,
          selectedCarrierName: selectedCarrier,
          shippingAddress: {
            addressTitle: "Teslimat Adresi",
            firstName: formData.firstName,
            lastName: formData.lastName,
            phone: formData.phone,
            city: formData.city,
            district: formData.district || "",
            fullAddress: formData.address,
          },
          billingAddress: {
            addressTitle: "Fatura Adresi",
            firstName: formData.firstName,
            lastName: formData.lastName,
            phone: formData.phone,
            city: formData.city,
            district: formData.district || "",
            fullAddress: formData.address,
          },
        };

        const res = await fetch("/api/checkout/paytr-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(paytrPayload),
        });

        const rawText = await res.text();
        let data = {};
        try {
          data = JSON.parse(rawText);
        } catch {
          showInlineError("PayTR ödeme servisi geçici olarak yanıt veremedi. Lütfen birkaç saniye sonra tekrar deneyiniz.");
          setIsSubmitting(false);
          return;
        }

        if (res.status === 409 && data?.code === "PRICE_MISMATCH" && data?.quote) {
          applyServerQuote(data.quote);
          showInlineError(
            data.error ||
              "Sepet tutarınız güncel fiyat/kargo hesaplamasına göre yenilendi. Güncel tutarı kontrol edip tekrar deneyin."
          );
          setIsSubmitting(false);
          return;
        }

        if (!res.ok || !data.token) {
          const errMsg = data.error || "PayTR ödeme jetonu üretilemedi. Lütfen bilgilerinizi kontrol ediniz.";
          showInlineError(errMsg);
          setIsSubmitting(false);
          return;
        }

        const completedOrderObject = {
          orderId: data.orderId || `PKF-${Date.now()}`,
          date: new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }),
          items: cartItems.map((item) => ({
            id: item.id,
            productId: item.productId || item.id,
            variantId: item.variantId || null,
            variantLabel: item.variantLabel || "",
            weight: item.weight || "",
            name: item.name,
            desc: item.variantLabel || item.desc || item.shortDesc || `${item.quantity} Adet`,
            price: Number(item.price),
            quantity: Number(item.quantity),
            img: item.img || item.image || "/pekefe-dut-pekmezi-kavanoz.jpg"
          })),
          subtotal: subtotal,
          shippingCost: shippingCost,
          total: grandTotal,
          paymentMethod: "creditCard",
          email: resolvedCheckoutEmail,
          couponCode: appliedCoupon?.code || null,
          shippingAddress: {
            name: resolvedFullName,
            firstName: formData.firstName,
            lastName: formData.lastName,
            email: resolvedCheckoutEmail,
            phone: formData.phone,
            city: `${formData.district ? `${formData.district} / ` : ""}${formData.city}`,
            district: formData.district || "",
            address: formData.address,
            fullAddress: formData.address
          }
        };
        try {
          const paytrJsonStr = JSON.stringify(completedOrderObject);
          localStorage.setItem("pekefe_completed_order", paytrJsonStr);
          sessionStorage.setItem("pekefe_completed_order", paytrJsonStr);
          document.cookie = `pekefe_completed_order=${encodeURIComponent(paytrJsonStr)}; path=/; max-age=3600`;
        } catch (e) {}

        // 🛡️ PEKEFE UX BIBLE v1.0 Chapter 09: Doğrudan 3D Secure Güvenli PayTR Ödeme Sayfasına Yönlendir
        // iframe kısıtlamalarını, tarayıcı güvenlik eklentilerini ve token tükenme sorununu %100 çözer.
        if (typeof window !== "undefined") {
          window.location.href = `https://www.paytr.com/odeme/guvenli/${data.token}`;
        }
        return;
      } catch (paytrErr) {
        console.error("PayTR Token Error:", paytrErr);
        setIsSubmitting(false);
        showInlineError("PayTR ödeme servisine bağlanırken bir sorun oluştu. İnternet bağlantınızı kontrol edip tekrar deneyiniz.");
        return;
      }
    }

    try {
      const payload = {
        cart: cartItems.map((item) => ({
          id: String(item.id),
          productId: String(item.productId || item.id),
          variantId: item.variantId ? String(item.variantId) : undefined,
          variantLabel: item.variantLabel || "",
          weight: item.weight || "",
          sku: item.sku || item.id,
          name: item.name,
          price: Number(item.price),
          quantity: Number(item.quantity),
          bundleId: item.bundleId || undefined,
          tastingBoxSize: item.tastingBoxSize || undefined,
        })),
        cartTotal: grandTotal,
        paymentMethod: paymentMethod, // bankTransfer, openAccount
        name: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email || session?.user?.email || "",
        phone: formData.phone,
        address: `${formData.address}${formData.district ? `, ${formData.district}` : ""} / ${formData.city}`,
        shippingFee: shippingCost,
        selectedCarrierName: selectedCarrier,
        shippingAddress: {
          addressTitle: "Teslimat Adresi",
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: formData.phone,
          city: formData.city,
          district: formData.district || "",
          fullAddress: formData.address,
        },
        billingAddress: {
          addressTitle: "Fatura Adresi",
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: formData.phone,
          city: formData.city,
          district: formData.district || "",
          fullAddress: formData.address,
        },
      };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setIsSubmitting(false);
        setErrorMsg(data.error || "Sipariş işlenirken bir hata oluştu. Lütfen tekrar deneyiniz.");
        return;
      }

      // Successful Order Creation
      const completedOrder = {
        orderId: data.orderId || `PKF-${Math.floor(100000 + Math.random() * 900000)}`,
        date: new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }),
        items: cartItems,
        subtotal,
        shippingCost,
        bankDiscount,
        total: grandTotal,
        paymentMethod,
        email: resolvedCheckoutEmail,
        couponCode: appliedCoupon?.code || null,
        shippingAddress: {
          name: resolvedFullName,
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: resolvedCheckoutEmail,
          address: formData.address,
          fullAddress: formData.address,
          district: formData.district || "",
          city: `${formData.district ? `${formData.district} / ` : ""}${formData.city}`,
          phone: formData.phone,
        },
      };

      try {
        const directJsonStr = JSON.stringify(completedOrder);
        localStorage.setItem("pekefe_completed_order", directJsonStr);
        sessionStorage.setItem("pekefe_completed_order", directJsonStr);
        document.cookie = `pekefe_completed_order=${encodeURIComponent(directJsonStr)}; path=/; max-age=3600`;
      } catch (e) {}
      clearCart();
      clearAppliedCoupon();

      setToast({
        isOpen: true,
        message: "Siparişiniz başarıyla alındı! Onay sayfasına yönlendiriliyorsunuz.",
        type: "success",
      });

      setTimeout(() => {
        router.push("/sepet/onay");
      }, 1000);
    } catch (err) {
      console.error("Checkout submission error:", err);
      setIsSubmitting(false);
      setErrorMsg("Sunucuyla iletişim kurulurken bir bağlantı hatası oluştu. Lütfen tekrar deneyiniz.");
    }
  };

  return (
    <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop pt-8 sm:pt-12 pb-28 lg:pb-12">
      {/* Progress Steps (Synced with /sepet) */}
      <div className="flex flex-wrap items-center justify-center mb-8 md:mb-12 gap-2 sm:gap-4 md:gap-6">
        <Link href="/sepet" className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap group">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#234232] text-[#F2EBDD] flex items-center justify-center font-bold text-xs shrink-0">✓</div>
          <span className="font-sans text-[#234232] dark:text-emerald-300 font-bold text-xs md:text-sm group-hover:underline">Sepetim</span>
        </Link>
        <div className="w-6 sm:w-10 md:w-16 h-[2px] bg-[#234232]" />
        <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#493326] text-[#F2EBDD] ring-2 ring-[#C58B32]/45 flex items-center justify-center font-bold text-xs shadow-sm shrink-0">2</div>
          <span className="font-sans text-[#493326] dark:text-[#F2EBDD] font-bold text-xs md:text-sm">Teslimat &amp; Ödeme</span>
        </div>
        <div className="w-6 sm:w-10 md:w-16 h-[2px] bg-[#B69A76]/40" />
        <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F2EBDD] dark:bg-[#2C1D15] border border-[#B69A76]/45 text-[#493326]/65 flex items-center justify-center font-bold text-xs shrink-0">3</div>
          <span className="font-sans text-[#493326]/60 text-xs md:text-sm font-medium">Sipariş Onayı</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form Area */}
        <div className="lg:col-span-8 space-y-8">

          {/* Guest Checkout Friendly Banner */}
          {isGuestCheckout && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#faf6f2] via-amber-50/60 to-white border border-amber-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-lg">bolt</span>
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                    Üye Olmadan Hızlı Sipariş (Misafir Ödeme)
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                    Kayıt gerekmeden 30 saniyede sipariş verebilirsiniz. Onay ve kargo bilgileri e-postanıza iletilir.
                  </p>
                </div>
              </div>
              <Link
                href="/giris?redirect=/sepet/odeme"
                className="min-h-[40px] sm:min-h-[34px] inline-flex items-center px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#6b1d2f] text-xs font-bold whitespace-nowrap self-start sm:self-center transition shadow-2xs"
              >
                Üyeyim, Giriş Yap →
              </Link>
            </div>
          )}

          {/* Section 1: Delivery Address */}
          <section className="bg-white p-6 md:p-8 rounded-3xl border border-outline-variant/20 shadow-xl">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-outline-variant/20">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-xl">local_shipping</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-on-surface">Teslimat & İletişim Bilgileri</h2>
                <p className="text-xs text-on-surface-variant mt-0.5">Siparişinizin ulaştırılacağı adresi ve iletişim bilgilerini giriniz.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest">ADINIZ *</label>
                <input
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  autoComplete="given-name"
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest focus:bg-surface focus:border-primary focus:ring-2 focus:ring-[#6b1d2f]/10 transition-all text-sm outline-none"
                  placeholder="Ahmet"
                  type="text"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest">SOYADINIZ *</label>
                <input
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  autoComplete="family-name"
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest focus:bg-surface focus:border-primary focus:ring-2 focus:ring-[#6b1d2f]/10 transition-all text-sm outline-none"
                  placeholder="Yılmaz"
                  type="text"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest">TELEFON *</label>
                <input
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  autoComplete="tel"
                  inputMode="tel"
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest focus:bg-surface focus:border-primary focus:ring-2 focus:ring-[#6b1d2f]/10 transition-all text-sm outline-none"
                  placeholder="05XX XXX XX XX"
                  type="tel"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest">E-POSTA ADRESİ *</label>
                <input
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  autoComplete="email"
                  inputMode="email"
                  spellCheck={false}
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest focus:bg-surface focus:border-primary focus:ring-2 focus:ring-[#6b1d2f]/10 transition-all text-sm outline-none"
                  placeholder="ahmet@example.com"
                  type="email"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest">ŞEHİR *</label>
                <select
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  autoComplete="address-level1"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest focus:bg-surface focus:border-primary focus:ring-2 focus:ring-[#6b1d2f]/10 transition-all text-sm outline-none cursor-pointer"
                >
                  <option value="" disabled>İl Seçiniz</option>
                  {Object.keys(turkeyLocations)
                    .sort((a, b) => a.localeCompare(b, "tr"))
                    .map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest">İLÇE *</label>
                {formData.city && turkeyLocations[formData.city]?.length > 0 ? (
                  <select
                    name="district"
                    value={formData.district}
                    onChange={handleInputChange}
                    autoComplete="address-level2"
                    required
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest focus:bg-surface focus:border-primary focus:ring-2 focus:ring-[#6b1d2f]/10 transition-all text-sm outline-none cursor-pointer"
                  >
                    <option value="" disabled>İlçe Seçiniz</option>
                    {turkeyLocations[formData.city].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    name="district"
                    value={formData.district}
                    onChange={handleInputChange}
                    autoComplete="address-level2"
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest focus:bg-surface focus:border-primary focus:ring-2 focus:ring-[#6b1d2f]/10 transition-all text-sm outline-none"
                    placeholder="İlçe giriniz"
                    type="text"
                    required
                  />
                )}
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest">AÇIK ADRES *</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  autoComplete="street-address"
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant/30 bg-surface-container-lowest focus:bg-surface focus:border-primary focus:ring-2 focus:ring-[#6b1d2f]/10 transition-all text-sm outline-none resize-none"
                  placeholder="Mahalle, Sokak, Bina No, Daire No..."
                  rows={3}
                  required
                />
              </div>
            </div>
          </section>

          {/* Section 2: Shipping Method & Cargo Carrier */}
          <section className="bg-white p-6 md:p-8 rounded-3xl border border-outline-variant/20 shadow-xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-outline-variant/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">package_2</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-on-surface">Kargo & Gönderim Seçenekleri</h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">Teslimat hızınızı ve kargo firmanızı belirleyin.</p>
                </div>
              </div>
              {totalCartWeightKg > 0 && (
                <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs">
                  <Scale className="w-3.5 h-3.5 text-[#6b1d2f] dark:text-amber-400" />
                  <span>
                    Sepet Hacmi:{" "}
                    <strong className="text-[#6b1d2f] dark:text-amber-400 font-mono">
                      {totalCartWeightKg < 1 ? `${Math.round(totalCartWeightKg * 1000)} Gr` : `${totalCartWeightKg.toFixed(2)} Kg`}
                    </strong>
                    {" "}({totalCartDesi} Desi)
                  </span>
                </div>
              )}
            </div>

            {/* Carrier Selection */}
            <div>
              <div className="flex sm:hidden justify-between items-center mb-3">
                <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-widest">Kargo Firması Tercihi</label>
                {totalCartWeightKg > 0 && (
                  <span className="text-[11px] font-semibold text-[#6b1d2f] dark:text-amber-400 bg-amber-50 dark:bg-slate-800 px-2.5 py-1 rounded-full border border-amber-200/60 dark:border-slate-700 flex items-center gap-1">
                    <Scale className="w-3 h-3" />
                    <span>{totalCartWeightKg < 1 ? `${Math.round(totalCartWeightKg * 1000)} Gr` : `${totalCartWeightKg.toFixed(2)} Kg`} · {totalCartDesi} Desi</span>
                  </span>
                )}
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeCarriers.map((c) => {
                  const summary = calculateShippingSummary({
                    carrier: c,
                    subtotal,
                    cartItems,
                    siteSettings,
                    isCouponFreeShipping,
                  });
                  const fee = summary.carrierBaseFee;
                  const isReceiverPay = summary.isReceiverPay;
                  const isFree = summary.isShippingFree;
                  const isSelected = selectedCarrier.toLocaleLowerCase('tr').includes(c.name.toLocaleLowerCase('tr')) || c.name.toLocaleLowerCase('tr').includes(selectedCarrier.toLocaleLowerCase('tr'));
                  const logo = getCarrierLogo(c);

                  return (
                    <button
                      key={c.id || c.name}
                      type="button"
                      onClick={() => setSelectedCarrier(c.name)}
                      className={`p-4 sm:p-5 rounded-2xl border-2 text-xs font-bold transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 relative group overflow-hidden ${
                        isSelected
                          ? "border-[#6b1d2f] dark:border-amber-400 bg-amber-50/20 dark:bg-slate-800/80 shadow-md ring-2 ring-[#6b1d2f]/15"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50"
                      }`}
                    >
                      {/* Selection Checkmark Badge */}
                      {isSelected && (
                        <div className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#6b1d2f] text-white flex items-center justify-center shadow-xs z-10">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}

                      {/* Logo Container with generous height & centered crisp display */}
                      <div className="h-16 md:h-18 w-full flex items-center justify-center p-3 bg-white rounded-xl border border-slate-100 dark:border-slate-800 shadow-2xs overflow-hidden">
                        {logo ? (
                          <img
                            src={logo}
                            alt={c.name}
                            className="h-9 md:h-11 w-auto max-w-[90%] object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <span className="text-base font-black text-slate-800">{c.name}</span>
                        )}
                      </div>

                      {/* Footer Info & Fee Pill - NO TRUNCATE */}
                      <div className="flex items-center justify-between w-full pt-3 border-t border-slate-100 dark:border-slate-800 gap-2">
                        <span className="text-xs font-black text-slate-900 dark:text-white leading-tight">
                          {c.name}
                        </span>
                        <span className={`text-[10px] sm:text-[11px] font-black px-2.5 py-0.5 rounded-full transition-colors shrink-0 ${
                          subtotal === 0 ? "hidden" : isReceiverPay
                            ? "bg-amber-500 text-white shadow-2xs"
                            : isFree
                            ? "bg-emerald-600 text-white shadow-2xs"
                            : isSelected
                            ? "bg-[#6b1d2f] text-white shadow-2xs"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        }`}>
                          {subtotal === 0 ? "" : isReceiverPay ? "Kapıda Alıcı Öder" : isFree ? "ÜCRETSİZ" : `+₺${fee}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Carrier Information Banner according to Pricing Type */}
              <div className="mt-5">
                {isCurrentCarrierReceiverPay ? (
                  <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/30 text-amber-950 dark:text-amber-200 flex items-start sm:items-center gap-3.5 shadow-xs animate-in fade-in duration-300">
                    <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                      <span className="material-symbols-outlined text-2xl">local_shipping</span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-black text-sm text-amber-900 dark:text-amber-200">
                          Ücret Alıcı Ödemeli Teslimat ({selectedCarrier})
                        </h4>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500 text-white shadow-2xs">
                          Kapıda Ödeme
                        </span>
                      </div>
                      <p className="text-xs text-amber-800/95 dark:text-amber-300 font-medium leading-relaxed">
                        Bu siparişte kargo bedeli sepet tutarınıza <strong>eklenmemiştir (0 TL)</strong>. Kargo taşıma ücreti, siparişiniz adresinize ulaştığında <strong>kargo kuryesine kapıda doğrudan ödenecektir</strong>.
                      </p>
                    </div>
                  </div>
                ) : isShippingFree ? (
                  <div className="p-4 sm:p-4.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-950 dark:text-emerald-200 flex items-center gap-3.5 shadow-xs animate-in fade-in duration-300">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <span className="material-symbols-outlined text-2xl">redeem</span>
                    </div>
                    <div>
                      <h4 className="font-black text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
                        Tebrikler! Ücretsiz Kargo Ayrıcalığından Yararlanıyorsunuz
                      </h4>
                      <p className="text-xs text-emerald-800/90 dark:text-emerald-300 font-medium mt-0.5">
                        Siparişiniz <strong>{selectedCarrier}</strong> ile adresinize tamamen ücretsiz olarak ulaştırılacaktır.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 flex items-center gap-3 shadow-xs animate-in fade-in duration-300">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-xl">schedule</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                        Standart Güvenli Teslimat ({selectedCarrier})
                      </h4>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Kargo ücreti sipariş toplamına dâhil edilmiştir. Teslimat sırasında kapıda herhangi bir ek ücret ödemezsiniz.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Section 3: Payment Method Tabs */}
          <section className="bg-white p-6 md:p-8 rounded-3xl border border-outline-variant/20 shadow-xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-outline-variant/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-xl">payments</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-on-surface">Ödeme Yöntemi Seçimi</h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">Tercih ettiğiniz güvenli ödeme yöntemini belirleyin.</p>
                </div>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-3 py-1 text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>256-bit SSL Güvenlik</span>
              </div>
            </div>

            {/* Payment Method Selector Tabs */}
            <div className={`grid grid-cols-1 ${activePaymentMethods.length === 2 ? 'sm:grid-cols-2' : activePaymentMethods.length >= 4 ? 'sm:grid-cols-2 md:grid-cols-4' : 'sm:grid-cols-3'} gap-3.5`}>
              {activePaymentMethods.map((method) => {
                const isSelected = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`p-4 sm:p-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2.5 transition-all duration-200 cursor-pointer relative group text-center ${
                      isSelected
                        ? "border-[#6b1d2f] dark:border-amber-400 bg-amber-50/25 dark:bg-slate-800 shadow-md ring-2 ring-[#6b1d2f]/15"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/50"
                    }`}
                  >
                    {method.badge && (
                      <span className="absolute -top-2.5 right-3 bg-amber-600 text-white text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                        {method.badge}
                      </span>
                    )}

                    {/* Modern Icon Box */}
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                      isSelected
                        ? "bg-[#6b1d2f] text-white shadow-md shadow-[#6b1d2f]/20 scale-105"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:scale-105"
                    }`}>
                      {method.iconType === "creditCard" && <CreditCard className="w-6 h-6" />}
                      {method.iconType === "bankTransfer" && <Landmark className="w-6 h-6" />}
                      {method.iconType === "openAccount" && <FileText className="w-6 h-6" />}
                      {method.iconType === "cashOnDelivery" && <Truck className="w-6 h-6" />}
                    </div>

                    <div className="space-y-0.5">
                      <span className={`block font-extrabold text-xs sm:text-sm leading-tight ${
                        isSelected ? "text-[#6b1d2f] dark:text-amber-400 font-black" : "text-slate-900 dark:text-white"
                      }`}>
                        {method.label}
                      </span>
                      {method.desc && (
                        <span className="block text-[10px] text-slate-400 font-medium leading-tight">
                          {method.desc}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: CREDIT CARD / PAYTR */}
            {paymentMethod === "creditCard" && (
              <div className="space-y-5 pt-2 animate-in fade-in duration-200">
                {paytrToken ? (
                  <div id="paytr-iframe-container" className="bg-slate-50 p-4 md:p-6 rounded-2xl border-2 border-emerald-500 shadow-xl space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <div className="flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-emerald-600 text-2xl">verified_user</span>
                        <div>
                          <h3 className="font-bold text-sm text-slate-800">PayTR 3D Secure Güvenli Ödeme</h3>
                          <p className="text-[11px] text-slate-500">Kart bilgileriniz PayTR 256-Bit SSL şifreli korumalı alanda işlenmektedir.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPaytrToken(null)}
                        className="text-[11px] font-bold text-rose-600 hover:text-rose-800 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 transition-all cursor-pointer"
                      >
                        ← Kapat / Yeniden Dene
                      </button>
                    </div>

                    <div className="w-full min-h-[600px] rounded-xl overflow-hidden bg-white shadow-inner">
                      <iframe
                        src={`https://www.paytr.com/odeme/guvenli/${paytrToken}`}
                        id="paytriframe"
                        style={{ width: '100%', minHeight: '650px', border: 'none' }}
                        allow="payment"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Modern Quiet Luxury PayTR 3D Secure Info Banner */}
                    <div className="p-6 sm:p-8 bg-gradient-to-br from-slate-50 to-amber-50/30 dark:from-slate-800/80 dark:to-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl space-y-5 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-[#6b1d2f]/10 text-[#6b1d2f] dark:text-amber-400 flex items-center justify-center mx-auto shadow-inner">
                        <ShieldCheck className="w-8 h-8" />
                      </div>

                      <div className="space-y-2 max-w-md mx-auto">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                          PayTR 3D Secure ile %100 Güvenli Ödeme
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          Tüm bankaların kredi kartları ve banka kartları ile peşin veya taksitli ödeme yapabilirsiniz. Kart bilgileriniz <strong>256-bit SSL</strong> ile doğrudan PayTR güvenli ödeme ekranında işlenir.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 shadow-xs"><CreditCard className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" /> Troy</span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 shadow-xs"><CreditCard className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" /> Visa</span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 shadow-xs"><CreditCard className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" /> Mastercard</span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-300 shadow-xs"><Lock className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" /> 3D Secure</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: BANK TRANSFER */}
            {paymentMethod === "bankTransfer" && (
              <div className="p-5 sm:p-6 rounded-3xl bg-amber-50/60 dark:bg-slate-800/60 border border-amber-200/80 dark:border-amber-900/40 space-y-4 animate-in fade-in duration-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-[#6b1d2f] dark:text-amber-400 font-extrabold text-sm sm:text-base">
                    <Landmark className="w-5 h-5 text-amber-700 dark:text-amber-400" />
                    <span>Pekefe Resmi Banka Hesap Bilgileri</span>
                  </div>
                  {bankDiscountRate > 0 && (
                    <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-600 text-white shadow-2xs">
                      %{bankDiscountRate} İndirim Uygulandı
                    </span>
                  )}
                </div>
                
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-amber-200/60 dark:border-slate-700 shadow-2xs space-y-4">
                  {(() => {
                    const ownerFullName = [siteSettings?.companyOwnerName, siteSettings?.companyOwnerSurname]
                      .filter(Boolean)
                      .join(" ")
                      .trim();
                    const legalRecipient =
                      ownerFullName ||
                      siteSettings?.companyName ||
                      siteSettings?.companyNameField ||
                      "PEKEFE İSPİR YÖRESEL ÜRÜNLER";

                    if (banksLoading) {
                      return (
                        <div className="animate-pulse space-y-3 py-2">
                          <div className="h-4 bg-slate-100 rounded w-1/2" />
                          <div className="h-12 bg-slate-100 rounded-xl w-full" />
                        </div>
                      );
                    }

                    if (bankAccounts && bankAccounts.length > 0) {
                      return bankAccounts.map((bank, idx) => {
                        const rowKey = String(bank.id || idx);
                        const rawIban = bank.iban || siteSettings?.bankIban || "";
                        const recipientName = bank.accountHolder || legalRecipient;
                        return (
                          <div key={rowKey} className={`space-y-3 ${idx > 0 ? "pt-4 border-t border-slate-100 dark:border-slate-800" : ""}`}>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-slate-400 text-[10px] block uppercase font-bold">Banka / Şube</span>
                                <span className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">
                                  {bank.name}{bank.branch ? ` - ${bank.branch}` : ""}
                                  {bank.currency && bank.currency !== "TRY" ? ` (${bank.currency})` : ""}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-400 text-[10px] block uppercase font-bold">Alıcı Ünvanı</span>
                                <span className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">
                                  {recipientName}
                                </span>
                              </div>
                            </div>

                            {rawIban && (
                              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="min-w-0">
                                  <span className="text-[10px] text-slate-400 block uppercase font-bold">IBAN Numarası</span>
                                  <span className="font-mono font-black text-sm sm:text-base text-[#6b1d2f] dark:text-amber-400 tracking-wider select-all break-all">
                                    {formatIbanDisplay(rawIban)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleCopyIban(rawIban, rowKey)}
                                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1 shrink-0 shadow-2xs active:scale-95"
                                >
                                  {copiedIban === rowKey ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      <span className="text-emerald-600 font-black">Kopyalandı!</span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="material-symbols-outlined text-sm">content_copy</span>
                                      <span>Kopyala</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      });
                    }

                    const fallbackIban = siteSettings?.bankIban || "";
                    return (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-slate-400 text-[10px] block uppercase font-bold">Banka / Şube</span>
                            <span className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">
                              {siteSettings?.bankName || "Banka bilgisi tanımlanmadı"}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[10px] block uppercase font-bold">Alıcı Ünvanı</span>
                            <span className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">
                              {legalRecipient}
                            </span>
                          </div>
                        </div>

                        {fallbackIban && (
                          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="min-w-0">
                              <span className="text-[10px] text-slate-400 block uppercase font-bold">IBAN Numarası</span>
                              <span className="font-mono font-black text-sm sm:text-base text-[#6b1d2f] dark:text-amber-400 tracking-wider select-all break-all">
                                {formatIbanDisplay(fallbackIban)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyIban(fallbackIban, "fallback")}
                              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1 shrink-0 shadow-2xs active:scale-95"
                            >
                              {copiedIban === "fallback" ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-600 font-black">Kopyalandı!</span>
                                </>
                              ) : (
                                <>
                                  <span className="material-symbols-outlined text-sm">content_copy</span>
                                  <span>Kopyala</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex items-start gap-2 text-xs text-amber-900/90 dark:text-amber-300 font-medium">
                  <span className="material-symbols-outlined text-base text-amber-700 shrink-0">info</span>
                  <p>
                    Siparişinizi tamamladıktan sonra ekranda oluşacak <strong>Sipariş Numaranızı</strong> havale açıklamasına ekleyiniz. Ödeme teyidinin ardından siparişiniz aynı gün kargoya hazırlanır.
                  </p>
                </div>
              </div>
            )}

            {/* TAB 3: B2B OPEN ACCOUNT */}
            {paymentMethod === "openAccount" && (
              <div className="p-5 sm:p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center gap-2.5 text-[#6b1d2f] dark:text-amber-400 font-extrabold text-sm sm:text-base">
                  <ShieldCheck className="w-5 h-5 text-amber-600" />
                  <span>B2B Kurumsal Bayi Vadeli Cari Ödeme</span>
                </div>
                
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                  Bu ödeme yöntemi anlaşmalı ve cari hesabı onaylı <strong>B2B kurumsal bayilerimiz</strong> için geçerlidir. Sipariş tutarı kurumsal cari hesabınıza borç olarak işlenir ve mutabık kalınan vadede faturalandırılır.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">İşlem Türü</span>
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100">Cari Hesap Vadeli Borçlandırma</span>
                  </div>
                  <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Onay Statüsü</span>
                    <span className="text-xs font-black text-emerald-600 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Yetkili Bayi Hesabı
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: CASH ON DELIVERY */}
            {paymentMethod === "cashOnDelivery" && (
              <div className="p-5 sm:p-6 rounded-3xl bg-amber-50/50 dark:bg-slate-800/60 border border-amber-200/80 dark:border-slate-700 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-md">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">Kapıda Ödeme (Kargo Teslimatı)</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Siparişiniz kurye tarafından teslim edilirken ödeme yapın.</p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                  Kargonuz adresinize ulaştığında nakit veya POS cihazı ile banka/kredi kartınızla kapıda güvenle ödeyebilirsiniz.
                  {codFee > 0 && ` Kapıda ödeme hizmet bedeli (+₺${codFee}) sipariş toplamına dâhildir.`}
                </p>

                <div className="p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-500">Ödeme Türü:</span>
                  <span className="font-bold text-[#6b1d2f] dark:text-amber-400">Kapıda Nakit / Kredi Kartı POS</span>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Order Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          <div className="bg-white p-6 md:p-8 rounded-3xl border border-outline-variant/20 shadow-xl space-y-6">
            <h3 className="text-xl font-bold text-on-surface pb-4 border-b border-outline-variant/20">
              Sipariş Özeti ({cartItems.length} Kalem)
            </h3>

            {/* Cart Items Thumbnails */}
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <div key={item.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FDFAF5] border border-[#B69A76]/30">
                  <div className="w-12 h-12 rounded-lg bg-[#EFE7DA] relative overflow-hidden flex-shrink-0 border border-[#B69A76]/30">
                    <Image src={item.img || item.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"} alt={item.name} fill sizes="48px" className="object-contain p-1 mix-blend-multiply" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-[#493326] truncate">{item.name}</div>
                    {item.variantLabel && (
                      <div className="text-[10px] text-[#493326]/70 mt-0.5 flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-[#C58B32] flex-shrink-0" />
                        {item.variantLabel}
                      </div>
                    )}
                    {item.discountReason && (
                      <div className="text-[10px] text-[#234232] font-semibold mt-0.5">
                        {item.discountReason}
                      </div>
                    )}
                    <div className="text-[10px] text-[#493326]/65 font-mono">{item.quantity} Adet</div>
                  </div>
                  <div className="text-xs font-bold text-[#493326] font-mono tabular-nums">₺{(item.price * item.quantity).toLocaleString("tr-TR")}</div>
                </div>
              ))}
            </div>

            {/* Cost Breakdown */}
            <div className="space-y-3 pt-4 border-t border-outline-variant/20 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Ürünler Ara Toplamı</span>
                <span className="font-bold text-on-surface">₺{subtotal.toLocaleString("tr-TR")}</span>
              </div>

              {cartCampaignDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold bg-emerald-50/60 p-2 rounded-lg border border-emerald-200/60">
                  <span>Sepet Kampanya İndirimi</span>
                  <span>-₺{(cartCampaignDiscount % 1 === 0 ? cartCampaignDiscount.toLocaleString("tr-TR") : cartCampaignDiscount.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</span>
                </div>
              )}

              {priceSyncNotice && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium flex items-start gap-2">
                  <span className="material-symbols-outlined text-sm text-amber-700 shrink-0 mt-0.5">sync_alt</span>
                  <span>{priceSyncNotice}</span>
                </div>
              )}

              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold bg-emerald-50/60 p-2 rounded-lg border border-emerald-200/60">
                  <span>Kupon İndirimi ({appliedCoupon?.code})</span>
                  <span>-₺{(couponDiscount % 1 === 0 ? couponDiscount.toLocaleString("tr-TR") : couponDiscount.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</span>
                </div>
              )}

              {bankDiscount > 0 && (
                <div className="flex justify-between text-amber-700 font-semibold">
                  <span>Havale / EFT İndirimi (%{bankDiscountRate})</span>
                  <span>-₺{(bankDiscount % 1 === 0 ? bankDiscount.toLocaleString("tr-TR") : bankDiscount.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}</span>
                </div>
              )}

              {codFee > 0 && (
                <div className="flex justify-between text-purple-700 font-semibold">
                  <span>Kapıda Ödeme Bedeli</span>
                  <span>+₺{codFee.toLocaleString("tr-TR")}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-gray-600">
                  <span>Kargo Bedeli ({selectedCarrier})</span>
                  <span className="font-bold text-on-surface">
                    {isCurrentCarrierReceiverPay ? (
                      <span className="text-amber-700 font-bold px-2 py-0.5 bg-amber-50 border border-amber-200 rounded-md text-xs">
                        Kapıda Alıcı Öder
                      </span>
                    ) : subtotal <= 0 || cartItems.length === 0 ? (
                      <span className="text-slate-400 font-bold">₺0</span>
                    ) : isShippingFree ? (
                      <span className="text-emerald-600 font-bold">ÜCRETSİZ</span>
                    ) : (
                      `₺${shippingCost.toLocaleString("tr-TR")}`
                    )}
                  </span>
                </div>
                {isCurrentCarrierReceiverPay && (
                  <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2 animate-in fade-in duration-200">
                    <span className="material-symbols-outlined text-sm text-amber-600 shrink-0">info</span>
                    <span>Kargo bedeli sipariş teslimatında doğrudan kargo firmasına ödenecektir.</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-outline-variant/20 flex justify-between items-baseline">
                <span className="text-base font-bold text-on-surface">Genel Toplam</span>
                <span className="text-2xl font-bold text-primary">
                  ₺{(grandTotal % 1 === 0 ? grandTotal.toLocaleString("tr-TR") : grandTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-surface-container-lowest text-[10px] text-on-surface-variant text-center font-semibold border border-outline-variant/30/80">
                {shippingCost > 0
                  ? `Ürünlerde %${siteSettings?.companyDefaultKdv ?? 1} Gıda KDV'si, Kargoda %20 KDV Dâhildir`
                  : `Tüm Fiyatlara %${siteSettings?.companyDefaultKdv ?? 1} Gıda KDV'si Dâhildir`}
              </div>
            </div>

            {/* Tek Tık Order Bump (BOFU AOV Artırıcı — Sepette Olmayan Tamamlayıcı Ürün) */}
            {!paytrToken && recommendations && recommendations.length > 0 && (() => {
              const bumpItem = recommendations.find((p) => Number(p?.stock ?? p?.stock_quantity ?? 1) > 0) || recommendations[0];
              const bumpPayload = buildRecommendedCartItem(bumpItem);
              if (!bumpItem || !bumpPayload || bumpPayload.price <= 0) return null;
              const bumpPrice = bumpPayload.price;
              return (
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#FAF3E6] to-[#FDFAF5] border border-dashed border-[#C58B32]/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#493326] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px] text-[#C58B32]">bolt</span>
                      Siparişinize Tek Tıkla Ekleyin
                    </span>
                    {!isShippingFree && (
                      <span className="text-[10px] font-bold text-[#234232] bg-[#234232]/10 px-2 py-0.5 rounded-full border border-[#234232]/25">
                        Tek Kargoda Birleştir
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-[#EFE7DA] border border-[#B69A76]/35 shrink-0">
                      <Image
                        src={bumpItem.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                        alt={bumpItem.name}
                        fill
                        sizes="48px"
                        className="object-contain p-1 mix-blend-multiply"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#493326] line-clamp-1">{bumpItem.name}</p>
                      <p className="text-xs font-extrabold text-[#C58B32] font-mono mt-0.5">
                        {bumpPayload.variantLabel ? `${bumpPayload.variantLabel} · ` : ""}+₺{bumpPrice.toLocaleString("tr-TR")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const ok = addToCart(bumpPayload, 1);
                        if (ok !== false) {
                          const updated = getCart();
                          setCartItems(updated);
                          setSubtotal(updated.reduce((acc, i) => acc + Number(i.price || 0) * Number(i.quantity || 1), 0));
                          setToast({
                            isOpen: true,
                            message: `"${bumpItem.name}" siparişinize eklendi!`,
                            type: "success",
                          });
                        }
                      }}
                      className="shrink-0 min-h-[40px] sm:min-h-[34px] px-3.5 py-2 rounded-xl bg-[#493326] hover:bg-[#3A281D] text-[#F2EBDD] text-[11px] font-bold transition-colors cursor-pointer shadow-xs"
                    >
                      + Ekle
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Error Message Box */}
            {errorMsg && (
              <div
                ref={errorBoxRef}
                role="alert"
                className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-start gap-2 animate-in fade-in duration-200"
              >
                <span className="material-symbols-outlined text-sm flex-shrink-0 mt-0.5">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Submit Order Button */}
            {!paytrToken && (
              <button
                onClick={handleSubmitOrder}
                disabled={isSubmitting || cartItems.length === 0}
                className="w-full py-4 bg-gradient-to-r from-[#6b1d2f] to-[#8b2d3f] text-white font-bold rounded-xl shadow-lg shadow-[#6b1d2f]/20 hover:opacity-95 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-lg">progress_activity</span>
                    <span>
                      {paymentMethod === "creditCard"
                        ? "PayTR 3D Secure Ekranına Yönlendiriliyorsunuz..."
                        : paymentMethod === "bankTransfer"
                        ? "Banka Havalesi Siparişiniz Oluşturuluyor..."
                        : paymentMethod === "cashOnDelivery"
                        ? "Kapıda Ödeme Siparişiniz Oluşturuluyor..."
                        : "Siparişiniz Oluşturuluyor..."}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-lg">verified</span>
                    <span>
                      {paymentMethod === "creditCard"
                        ? "PayTR ile Güvenli Öde (3D Secure)"
                        : paymentMethod === "cashOnDelivery"
                        ? "Kapıda Ödemeli Siparişi Onayla"
                        : "Siparişi Onayla ve Öde"}
                    </span>
                  </>
                )}
              </button>
            )}

            {/* Security Badges */}
            <div className="pt-2 space-y-2 text-[11px] text-on-surface-variant">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-base">verified_user</span>
                <span>256-bit SSL şifreleme ile verileriniz %100 güvendedir.</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-base">assignment_return</span>
                <span>Kusurlu veya kargoda hasarlı ürünlerde {siteSettings?.companyDefaultReturnDays ?? 14} gün içinde ücretsiz iade ve değişim garantisi.</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Dynamic Cross-Sell Recommendations Section ("Bu Ürünleri Alanlar Bunları da Tercih Etti") */}
      {recommendations.length > 0 && (
        <section className="mt-12 pt-8 border-t border-outline-variant/20">
          <div className="flex justify-between items-end mb-6">
            <div>
              <span className="text-secondary font-bold text-xs uppercase tracking-[0.2em] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm">verified</span>
                Müşterilerin Tercihi
              </span>
              <h2 className="text-xl md:text-2xl font-bold text-primary mt-1">
                Bu Ürünleri Alanlar Bunları da Tercih Etti
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {recommendations.map((p) => {
              const recPayload = buildRecommendedCartItem(p);
              const unitPrice = recPayload?.price || 0;
              const isOutOfStock = Number(recPayload?.stock ?? p.stock ?? 1) <= 0;
              const formattedPrice = `₺${Number(unitPrice).toLocaleString("tr-TR")}`;
              const tagLabel = p.tag || p.category || "Yöresel Lezzet";
              return (
                <div
                  key={p.id}
                  className="bg-[#FDFAF5] p-4 rounded-2xl border border-[#B69A76]/35 shadow-xs hover:border-[#C58B32]/65 transition-colors group flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-square rounded-xl overflow-hidden mb-3 bg-[#EFE7DA] flex items-center justify-center border border-[#B69A76]/25">
                      <Image
                        className="object-contain p-2.5 mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                        alt={p.name}
                        src={p.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                        fill
                        sizes="(max-width: 768px) 50vw, 25vw"
                      />
                      <div className="absolute top-2 left-2 bg-[#493326] text-[#F2EBDD] border border-[#C58B32]/40 text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold z-10">
                        {tagLabel}
                      </div>
                    </div>
                    <h3 className="font-display font-bold text-sm text-[#493326] mb-1 group-hover:text-[#C58B32] transition-colors line-clamp-1">
                      {p.name}
                    </h3>
                    <p className="text-xs text-[#493326]/70 line-clamp-1 mb-2">
                      {recPayload?.variantLabel ? `${recPayload.variantLabel} · ` : ""}
                      {String(p.shortDesc || p.desc || "Geleneksel İspir Lezzeti").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#B69A76]/20 flex items-center justify-between">
                    <span className="font-bold text-sm text-[#493326] font-mono tabular-nums">{formattedPrice}</span>
                    <button
                      type="button"
                      disabled={isOutOfStock || unitPrice <= 0}
                      onClick={() => {
                        if (!recPayload) return;
                        const ok = addToCart(recPayload, 1);
                        if (ok !== false) {
                          const updated = getCart();
                          setCartItems(updated);
                          setSubtotal(
                            updated.reduce(
                              (acc, i) => acc + Number(i.price || 0) * Number(i.quantity || 1),
                              0
                            )
                          );
                          setToast({ isOpen: true, message: `${p.name} sepete eklendi!`, type: "success" });
                        }
                      }}
                      className="min-h-[40px] sm:min-h-[34px] px-3.5 py-2 bg-[#493326]/10 hover:bg-[#493326] text-[#493326] hover:text-[#F2EBDD] disabled:opacity-45 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-xs">{isOutOfStock ? "block" : "add_shopping_cart"}</span>
                      <span>{isOutOfStock ? "Tükendi" : "Ekle"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Checkout Bar */}
      {!paytrToken && cartItems.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden px-3 pb-2.5 pt-2 bg-[#FDFAF5]/96 backdrop-blur-md border-t border-[#B69A76]/45 shadow-[0_-8px_24px_rgba(36,23,16,0.12)]">
          <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#C58B32]">
                Genel Toplam
              </span>
              <span className="font-mono font-black text-lg text-[#493326] tabular-nums">
                ₺{(grandTotal % 1 === 0 ? grandTotal.toLocaleString("tr-TR") : grandTotal.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSubmitOrder}
              disabled={isSubmitting || cartItems.length === 0}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#493326] hover:bg-[#3A281D] text-[#F2EBDD] border border-[#C58B32]/40 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shrink-0 shadow-sm active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base text-[#C58B32]">verified</span>
              <span>
                {isSubmitting
                  ? "İşleniyor..."
                  : paymentMethod === "creditCard"
                  ? "PayTR ile Öde"
                  : paymentMethod === "cashOnDelivery"
                  ? "Kapıda Ödemeli Onayla"
                  : "Siparişi Onayla"}
              </span>
            </button>
          </div>
        </div>
      )}



      <Toast
        isOpen={toast.isOpen}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ ...toast, isOpen: false })}
      />
    </div>
  );
}

