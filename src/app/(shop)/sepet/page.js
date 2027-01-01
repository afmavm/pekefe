"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Toast } from "@/components/ui/Toast";
import { getCart, updateCartQty, removeFromCart, addToCart, clearAppliedCoupon, buildRecommendedCartItem } from "@/utils/cartStorage";
import { getSettings, fetchLiveSettings, DEFAULT_SETTINGS, formatWhatsAppUrl } from "@/utils/settingsStorage";
import { getProducts, fetchLiveProducts, parseNumericPrice } from "@/utils/productsStorage";
import { parseActiveShippingCarriers, calculateShippingSummary } from "@/lib/shipping-calculator";

export default function Sepet() {
  const [cartItems, setCartItems] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [allProducts, setAllProducts] = useState([]);
  const [recIndex, setRecIndex] = useState(0);

  useEffect(() => {
    setSettings(getSettings());
    fetchLiveSettings().then((live) => {
      if (live) setSettings(live);
    });
    const handleSettingsChange = () => {
      setSettings(getSettings());
    };
    window.addEventListener("pekefe_settings_changed", handleSettingsChange);
    return () => {
      window.removeEventListener("pekefe_settings_changed", handleSettingsChange);
    };
  }, []);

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
    return available.length > 0 ? available : allProducts;
  }, [allProducts, cartItems]);

  const maxRecIndex = Math.max(0, recommendations.length - 3);

  const handlePrevRec = () => {
    setRecIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextRec = () => {
    setRecIndex((prev) => Math.min(maxRecIndex, prev + 1));
  };

  const visibleRecommendations = recommendations.slice(recIndex, recIndex + 3);

  useEffect(() => {
    setCartItems(getCart());
    const handleCartChange = () => {
      setCartItems(getCart());
    };
    window.addEventListener("pekefe_cart_changed", handleCartChange);
    return () => {
      window.removeEventListener("pekefe_cart_changed", handleCartChange);
    };
  }, []);

  // Sihirli Sepet Kurtarma (?recover=<cartId>&coupon=<CODE>)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const recoverId = params.get("recover");
    const couponParam = params.get("coupon");

    if (couponParam) {
      setPromoCode(couponParam.trim().toUpperCase());
    }

    if (!recoverId) return;

    try {
      sessionStorage.setItem("pekefe_recovery_cart_id", recoverId);
    } catch {}

    fetch(`/api/retention/abandoned-cart?recover=${encodeURIComponent(recoverId)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.found || !Array.isArray(data.items) || data.items.length === 0) return;
        const existingIds = new Set(getCart().map((i) => String(i.id)));
        let addedAny = false;
        for (const item of data.items) {
          if (!existingIds.has(String(item.id))) {
            addToCart(item, Number(item.quantity || 1));
            addedAny = true;
          }
        }
        setCartItems(getCart());
        if (addedAny) {
          setToast({
            isOpen: true,
            message: "Sepetinizdeki ürünler sizin için otomatik geri yüklendi!",
            type: "success",
          });
        }
        // URL'deki recover parametresini temizle (sayfa yenilenince tekrar eklemesin)
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("recover");
        window.history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search);
      })
      .catch(() => {});
  }, []);

  const [promoCode, setPromoCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  useEffect(() => {
    const loadCoupon = () => {
      try {
        const stored = localStorage.getItem("pekefe_applied_coupon");
        if (stored) {
          setAppliedCoupon(JSON.parse(stored));
        } else {
          setAppliedCoupon(null);
        }
      } catch (e) {
        setAppliedCoupon(null);
      }
    };

    loadCoupon();
    window.addEventListener("pekefe_coupon_changed", loadCoupon);
    window.addEventListener("storage", loadCoupon);

    return () => {
      window.removeEventListener("pekefe_coupon_changed", loadCoupon);
      window.removeEventListener("storage", loadCoupon);
    };
  }, []);

  const updateQuantity = (id, delta) => {
    updateCartQty(id, delta);
    setCartItems(getCart());
  };

  const removeItem = (id) => {
    removeFromCart(id);
    setCartItems(getCart());
  };

  const [toast, setToast] = useState({ isOpen: false, message: "", type: "info" });

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Sepet boşaldığında veya kupon/tutar değiştiğinde kuponu canlı doğrula ve geçersizse temizle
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
            isRetention: Boolean(data.coupon?.isRetention),
          };
          setAppliedCoupon(updated);
          localStorage.setItem("pekefe_applied_coupon", JSON.stringify(updated));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [cartItems.length, subtotal, appliedCoupon?.code]);

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    const codeToTest = promoCode.trim();
    if (!codeToTest) return;

    setIsApplyingPromo(true);
    try {
      const recoverCartId = (() => {
        try {
          return sessionStorage.getItem("pekefe_recovery_cart_id") || undefined;
        } catch {
          return undefined;
        }
      })();

      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: codeToTest,
          cartTotal: subtotal,
          recoverCartId,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const couponObj = {
          code: data.coupon.code,
          discountAmount: data.discountAmount,
          type: data.coupon.type,
          value: data.coupon.value,
          isRetention: Boolean(data.coupon.isRetention),
          ownerEmail: data.coupon.ownerEmail || null,
          cartId: data.coupon.cartId || null,
        };
        setAppliedCoupon(couponObj);
        localStorage.setItem("pekefe_applied_coupon", JSON.stringify(couponObj));
        setToast({
          isOpen: true,
          message: `"${data.coupon.code}" indirim kodu başarıyla uygulandı! ₺${data.discountAmount.toLocaleString("tr-TR")} indirim kazandınız.`,
          type: "success",
        });
      } else {
        setToast({
          isOpen: true,
          message: data.error || "Geçersiz veya süresi dolmuş kupon kodu.",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Coupon error:", err);
      setToast({
        isOpen: true,
        message: "Kupon doğrulanırken bir hata oluştu.",
        type: "error",
      });
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedCoupon(null);
    setPromoCode("");
    clearAppliedCoupon();
    setToast({
      isOpen: true,
      message: "İndirim kodu kaldırıldı.",
      type: "info",
    });
  };

  const parsedCarriers = useMemo(
    () => parseActiveShippingCarriers(settings?.shippingCarriers),
    [settings]
  );

  const defaultCarrier = parsedCarriers[0] || null;

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal <= 0) return 0;
    if (appliedCoupon.type === "percentage" && Number(appliedCoupon.value) > 0) {
      return Math.min(subtotal, Math.round(((subtotal * Number(appliedCoupon.value)) / 100) * 100) / 100);
    }
    if (appliedCoupon.type === "fixed" && Number(appliedCoupon.value) > 0) {
      return Math.min(subtotal, Number(appliedCoupon.value));
    }
    return Math.min(subtotal, Number(appliedCoupon.discountAmount || 0));
  }, [appliedCoupon, subtotal]);

  const isCouponFreeShipping = appliedCoupon?.type === "free_shipping";
  const shippingSummary = useMemo(
    () =>
      calculateShippingSummary({
        carrier: defaultCarrier,
        subtotal,
        cartItems,
        siteSettings: settings,
        isCouponFreeShipping,
      }),
    [defaultCarrier, subtotal, cartItems, settings, isCouponFreeShipping]
  );

  const isReceiverPay = shippingSummary.isReceiverPay;
  const shippingThreshold = shippingSummary.freeThreshold;
  const baseShippingFee = shippingSummary.carrierBaseFee;
  const isShippingFree = shippingSummary.isShippingFree;
  const shippingCost = shippingSummary.shippingCost;
  const total = Math.max(0, subtotal - discountAmount + shippingCost);
  const remainingForFreeShipping = shippingSummary.remainingForFreeShipping;
  const progressPercent = shippingSummary.progressPercent;

  return (
    <MotionConfig reducedMotion="user">
    <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop pt-8 sm:pt-12 pb-36 lg:pb-14">
      {/* 3-Step Checkout Journey Bar (Synced with /sepet/odeme & /sepet/onay) */}
      <div className="flex flex-wrap items-center justify-center mb-6 sm:mb-10 gap-2 sm:gap-4 md:gap-6">
        <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#493326] text-[#F2EBDD] ring-2 ring-[#C58B32]/45 flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
            1
          </div>
          <span className="font-sans text-[#493326] dark:text-[#F2EBDD] font-bold text-xs md:text-sm">
            Sepetim
          </span>
        </div>
        <div className="w-6 sm:w-10 md:w-16 h-[2px] bg-[#B69A76]/40" />
        <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F2EBDD] dark:bg-[#2C1D15] border border-[#B69A76]/45 text-[#493326]/65 dark:text-[#E9DECA]/65 flex items-center justify-center font-bold text-xs shrink-0">
            2
          </div>
          <span className="font-sans text-[#493326]/60 dark:text-[#E9DECA]/60 text-xs md:text-sm font-medium">
            Teslimat &amp; Ödeme
          </span>
        </div>
        <div className="w-6 sm:w-10 md:w-16 h-[2px] bg-[#B69A76]/40" />
        <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#F2EBDD] dark:bg-[#2C1D15] border border-[#B69A76]/45 text-[#493326]/65 dark:text-[#E9DECA]/65 flex items-center justify-center font-bold text-xs shrink-0">
            3
          </div>
          <span className="font-sans text-[#493326]/60 dark:text-[#E9DECA]/60 text-xs md:text-sm font-medium">
            Sipariş Onayı
          </span>
        </div>
      </div>

      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-2 text-[#493326]/70 dark:text-[#E9DECA]/70 font-sans text-[11px] uppercase tracking-wider font-semibold">
        <Link className="hover:text-[#C58B32] transition-colors" href="/">
          Anasayfa
        </Link>
        <span className="material-symbols-outlined text-sm text-[#B69A76]">chevron_right</span>
        <span className="text-[#493326] dark:text-[#F2EBDD] font-bold">Sepetim</span>
      </nav>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-8">
        <h1 className="font-display text-[28px] md:text-4xl font-bold text-[#493326] dark:text-[#F2EBDD] tracking-tight">
          Alışveriş Sepetim
        </h1>
        {cartItems.length > 0 && (
          <span className="text-xs font-mono font-bold text-[#493326]/75 dark:text-[#E9DECA]/75 bg-[#F2EBDD] dark:bg-[#2C1D15] px-3 py-1 rounded-full border border-[#B69A76]/40">
            {cartItems.reduce((sum, it) => sum + Number(it.quantity || 1), 0)} Ürün Seçili
          </span>
        )}
      </div>

      {cartItems.length === 0 ? (
        <div className="text-center py-16 px-6 bg-[#FDFAF5] dark:bg-[#241B15] rounded-3xl border border-[#B69A76]/35 shadow-xs">
          <span className="material-symbols-outlined text-6xl text-[#C58B32] mb-4">shopping_bag</span>
          <h2 className="font-display text-2xl font-bold text-[#493326] dark:text-[#F2EBDD] mb-3">
            Sepetiniz Boş
          </h2>
          <p className="font-sans text-sm text-[#292A28]/75 dark:text-[#E9DECA]/80 mb-8 max-w-sm mx-auto leading-relaxed">
            Sepetinizde henüz ürün bulunmuyor. İspir yaylalarından gelen katkısız yöresel lezzetlerimizi keşfetmeye hemen başlayın.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-[#493326] hover:bg-[#3A281D] text-[#F2EBDD] border border-[#C58B32]/40 px-8 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
          >
            <span>Alışverişe Başla</span>
            <span className="material-symbols-outlined text-base text-[#C58B32]">arrow_forward</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start">
          {/* Cart Items List */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-5">
            {/* Ücretsiz Kargo İlerleme Çubuğu (sadece ücretli kargo varsa göster) */}
            {!isReceiverPay && baseShippingFee > 0 && shippingThreshold > 0 && (
              <div
                className={`p-4 sm:p-5 rounded-2xl border shadow-xs transition-colors ${
                  isShippingFree
                    ? "bg-[#234232]/10 dark:bg-[#234232]/30 border-[#234232]/35"
                    : "bg-[#FDFAF5] dark:bg-[#241B15] border-[#B69A76]/45"
                }`}
              >
                <div className="flex items-center justify-between gap-3 flex-wrap mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`material-symbols-outlined text-xl ${
                        isShippingFree ? "text-[#234232] dark:text-emerald-400" : "text-[#C58B32]"
                      }`}
                    >
                      {isShippingFree ? "verified" : "local_shipping"}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-[#493326] dark:text-[#F2EBDD]">
                      {isShippingFree ? (
                        <>Tebrikler! Siparişinizde <span className="text-[#234232] dark:text-emerald-300">Ücretsiz Kargo</span> hakkı kazandınız.</>
                      ) : (
                        <>
                          Ücretsiz kargo için sepetinize{" "}
                          <span className="text-[#493326] dark:text-[#C58B32] font-black font-mono">
                            ₺{remainingForFreeShipping.toLocaleString("tr-TR")}
                          </span>{" "}
                          daha ekleyin!
                        </>
                      )}
                    </p>
                  </div>
                  {!isShippingFree && recommendations.length > 0 && (
                    <a
                      href="#birlikte-iyi-gider"
                      className="text-[11px] font-bold text-[#C58B32] hover:underline shrink-0"
                    >
                      Tamamlayıcı Ürünlere Göz At ↓
                    </a>
                  )}
                </div>
                <div className="w-full h-2.5 bg-[#EFE7DA] dark:bg-[#1E150F] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isShippingFree
                        ? "bg-[#234232]"
                        : "bg-gradient-to-r from-[#493326] to-[#C58B32]"
                    }`}
                    style={{ width: `${Math.max(4, progressPercent)}%` }}
                  />
                </div>
              </div>
            )}

            <AnimatePresence initial={false}>
            {cartItems.map((item) => {
              const itemHref = `/urun/${item.slug || item.productId || item.id}`;
              return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="bg-[#FDFAF5] dark:bg-[#241B15] p-4 sm:p-5 rounded-2xl border border-[#B69A76]/35 shadow-xs hover:border-[#C58B32]/60 transition-[border-color,box-shadow] duration-200 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center justify-between"
              >
                {/* Sol Alan: Görsel & Bilgiler */}
                <div className="flex items-center gap-4 sm:gap-5 w-full sm:w-auto min-w-0">
                  <Link
                    href={itemHref}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#EFE7DA] dark:bg-[#1E150F] border border-[#B69A76]/35 overflow-hidden flex-shrink-0 relative group"
                    aria-label={item.name || "Ürün detayına git"}
                  >
                    <Image
                      className="object-contain p-1.5 mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
                      alt={item.name || "Ürün"}
                      src={item.img || item.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                      fill
                      sizes="(max-width: 768px) 80px, 96px"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    {item.badge && (
                      <span className="inline-block text-[9px] sm:text-[10px] font-extrabold tracking-widest uppercase bg-[#F2EBDD] dark:bg-[#2C1D15] text-[#493326] dark:text-[#C58B32] border border-[#B69A76]/45 px-2.5 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}

                    <Link href={itemHref} className="block">
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#493326] dark:text-[#F2EBDD] hover:text-[#C58B32] transition-colors leading-snug line-clamp-2">
                        {item.name}
                      </h3>
                    </Link>

                    {item.variantLabel && (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F7F1E5] dark:bg-[#1E150F] border border-[#B69A76]/40 text-[#493326] dark:text-[#E9DECA] text-xs font-bold font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C58B32] flex-shrink-0" />
                          {item.variantLabel}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sağ Alan: Adet Stepper, Fiyat ve Sil Butonu */}
                <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-[#B69A76]/20">
                  {/* Adet Kontrolü */}
                  <div className="flex items-center bg-[#F7F1E5] dark:bg-[#1E150F] rounded-xl px-1.5 py-1 border border-[#B69A76]/40">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, -1)}
                      className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center text-[#493326] dark:text-[#E9DECA] hover:bg-[#493326] hover:text-[#F2EBDD] rounded-lg transition-colors cursor-pointer active:scale-90"
                      aria-label={`${item.name} adetini azalt`}
                      title="Adet Azalt"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-base font-bold">remove</span>
                    </button>

                    <span className="font-mono font-black text-sm sm:text-base min-w-[28px] text-center text-[#493326] dark:text-[#F2EBDD] tabular-nums">
                      {item.quantity}
                    </span>

                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 1)}
                      className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center text-[#493326] dark:text-[#E9DECA] hover:bg-[#493326] hover:text-[#F2EBDD] rounded-lg transition-colors cursor-pointer active:scale-90"
                      aria-label={`${item.name} adetini artır`}
                      title="Adet Artır"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-base font-bold">add</span>
                    </button>
                  </div>

                  {/* Fiyat Alanı */}
                  <div className="text-right min-w-[90px] sm:min-w-[110px]">
                    <p className="text-lg sm:text-xl font-black text-[#493326] dark:text-[#C58B32] font-mono tracking-tight tabular-nums">
                      ₺{(item.price * item.quantity).toLocaleString("tr-TR")}
                    </p>
                    {item.quantity > 1 && (
                      <p className="text-[11px] text-[#493326]/60 dark:text-[#E9DECA]/65 font-mono font-semibold tabular-nums">
                        (₺{item.price.toLocaleString("tr-TR")} / adet)
                      </p>
                    )}
                  </div>

                  {/* Silme Butonu */}
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center p-2 text-[#493326]/55 hover:text-red-700 hover:bg-red-50 dark:text-[#E9DECA]/60 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
                    aria-label={`${item.name} ürününü sepetten çıkar`}
                    title="Ürünü Sepetten Kaldır"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-xl">delete</span>
                  </button>
                </div>
              </motion.div>
              );
            })}
            </AnimatePresence>

            {/* Receiver Pay Information (if applicable) */}
            {isReceiverPay && (
              <div className="bg-amber-500/10 p-5 rounded-2xl border-2 border-amber-500/30 flex items-start sm:items-center gap-3.5 shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                  <span className="material-symbols-outlined text-2xl">local_shipping</span>
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-amber-900 dark:text-amber-200">
                      📦 Ücret Alıcı Ödemeli Kargo
                    </span>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500 text-white shadow-2xs">
                      Kapıda Ödeme
                    </span>
                  </div>
                  <p className="text-xs text-amber-800/95 dark:text-amber-300 font-medium leading-relaxed">
                    Kargo taşıma bedeli sepet tutarınıza <strong>eklenmez (0 TL)</strong>; teslimat anında kapıda doğrudan kuryeye ödenir.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Section */}
          <div className="lg:col-span-4 sticky top-28">
            <div className="bg-[#FDFAF5] dark:bg-[#241B15] p-6 sm:p-7 rounded-2xl border border-[#B69A76]/35 shadow-xs space-y-6">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#493326] dark:text-[#F2EBDD] pb-3.5 border-b border-[#B69A76]/25">
                Sipariş Özeti
              </h2>

              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-xs font-semibold text-[#493326]/75 dark:text-[#E9DECA]/80">
                  <span>Ara Toplam</span>
                  <span className="font-mono font-bold text-sm text-[#493326] dark:text-[#F2EBDD] tabular-nums">
                    ₺{subtotal.toLocaleString("tr-TR")}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs font-semibold text-[#493326]/75 dark:text-[#E9DECA]/80">
                    <span>Kargo Ücreti</span>
                    <span>
                      {isReceiverPay ? (
                        <span className="text-[#493326] dark:text-[#F2EBDD] font-extrabold px-2.5 py-0.5 bg-[#F2EBDD] dark:bg-[#2C1D15] border border-[#C58B32]/40 rounded-md text-[11px]">
                          Kapıda Alıcı Öder
                        </span>
                      ) : subtotal <= 0 ? (
                        <span className="font-mono font-bold text-[#493326]/40">₺0</span>
                      ) : isShippingFree ? (
                        <span className="text-[#234232] dark:text-emerald-400 font-bold">Ücretsiz</span>
                      ) : (
                        <span className="font-mono font-bold text-[#493326] dark:text-[#F2EBDD] tabular-nums">
                          ₺{shippingCost.toLocaleString("tr-TR")}
                        </span>
                      )}
                    </span>
                  </div>
                  {isReceiverPay && (
                    <p className="text-[10px] text-[#493326]/65 dark:text-[#E9DECA]/65 font-medium">
                      * Kargo bedeli teslimatta kuryeye ödenecektir.
                    </p>
                  )}
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between items-center text-[#234232] dark:text-emerald-300 font-bold bg-[#234232]/10 dark:bg-[#234232]/30 p-2.5 rounded-xl border border-[#234232]/25 text-xs">
                    <span>Kupon İndirimi ({appliedCoupon?.code})</span>
                    <span className="font-mono font-black tabular-nums">-₺{discountAmount.toLocaleString("tr-TR")}</span>
                  </div>
                )}

                <div className="pt-4 border-t border-[#B69A76]/25 flex justify-between items-baseline">
                  <span className="font-bold text-sm text-[#493326] dark:text-[#F2EBDD]">Genel Toplam</span>
                  <span className="font-mono font-black text-2xl text-[#493326] dark:text-[#C58B32] tracking-tight tabular-nums">
                    ₺{total.toLocaleString("tr-TR")}
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <Link
                  href="/sepet/odeme"
                  className="w-full bg-[#493326] hover:bg-[#3A281D] text-[#F2EBDD] border border-[#C58B32]/40 py-4 rounded-xl font-black text-sm uppercase tracking-wider transition-colors shadow-sm active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>ÖDEMEYE GEÇ</span>
                  <span className="material-symbols-outlined text-lg text-[#C58B32]">arrow_forward</span>
                </Link>

                <div className="flex items-center gap-1.5 justify-center text-[10px] font-bold uppercase tracking-widest text-[#493326]/60 dark:text-[#E9DECA]/65 select-none">
                  <span className="material-symbols-outlined text-xs text-[#234232] dark:text-emerald-400">lock</span>
                  <span>256-Bit SSL Güvenli Ödeme</span>
                </div>
                <div className="flex items-center justify-center gap-2 text-[10px] font-semibold text-[#493326]/70 dark:text-[#E9DECA]/70">
                  <span>Kırılmaya Karşı Korumalı Paket · TR-25-K-006126</span>
                </div>
              </div>

              {/* Coupon Code Section */}
              {appliedCoupon ? (
                <div className="p-3 bg-[#234232]/10 dark:bg-[#234232]/30 border border-[#234232]/30 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#234232] dark:text-emerald-400 text-lg">verified</span>
                    <div>
                      <span className="font-bold text-xs text-[#234232] dark:text-emerald-200 block">
                        {appliedCoupon.code} İndirimi Aktif
                      </span>
                      <span className="text-[10px] text-[#234232]/85 dark:text-emerald-300 font-medium">
                        -₺{discountAmount.toLocaleString("tr-TR")} uygulandı
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="text-xs text-red-700 hover:text-red-900 font-bold underline cursor-pointer px-1.5 py-0.5"
                  >
                    Kaldır
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="pt-3 border-t border-[#B69A76]/25 space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-[#C58B32]">
                    İndirim Kuponu
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      className="flex-1 bg-[#F7F1E5] dark:bg-[#1E150F] border border-[#B69A76]/45 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#493326] dark:text-[#F2EBDD] focus:border-[#C58B32] focus:bg-[#FDFAF5] outline-none transition-colors"
                      placeholder="Kupon kodunuz..."
                      type="text"
                    />
                    <button
                      type="submit"
                      disabled={isApplyingPromo}
                      className="min-h-[42px] sm:min-h-[38px] bg-[#C58B32] hover:bg-[#b07b28] text-[#241710] px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1 shrink-0"
                    >
                      {isApplyingPromo ? (
                        <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                      ) : (
                        "Uygula"
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Quick Help Box */}
            <div className="mt-4 p-4 rounded-2xl bg-[#FDFAF5] dark:bg-[#241B15] border border-[#B69A76]/35 text-center shadow-xs space-y-2.5">
              <p className="text-xs font-medium text-[#292A28]/75 dark:text-[#E9DECA]/80">Siparişinizle ilgili sorunuz mu var?</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <a
                  className="text-[#493326] dark:text-[#C58B32] font-bold text-xs px-3 py-1.5 rounded-lg border border-[#B69A76]/40 hover:bg-[#F2EBDD] transition-colors flex items-center gap-1.5 font-mono"
                  href={`tel:${(settings?.phone || DEFAULT_SETTINGS.phone).replace(/[^0-9+]/g, "")}`}
                >
                  <span className="material-symbols-outlined text-sm text-[#C58B32]">phone_in_talk</span>
                  <span>{settings?.phone || DEFAULT_SETTINGS.phone}</span>
                </a>
                <a
                  className="bg-[#234232] hover:bg-[#1a3326] text-[#F2EBDD] font-bold text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                  href={formatWhatsAppUrl(settings?.whatsapp, "905374408570")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="material-symbols-outlined text-sm">chat</span>
                  <span>WhatsApp Destek</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Catalog Recommendations Section ("Birlikte İyi Gider") */}
      {recommendations.length > 0 && (
        <section id="birlikte-iyi-gider" className="mt-14 scroll-mt-24">
          <div className="flex justify-between items-end mb-8">
            <div>
              <span className="text-[#C58B32] font-sans text-[11px] font-extrabold uppercase tracking-[0.2em]">Sepetini Tamamla</span>
              <h2 className="font-display text-[28px] md:text-3xl font-bold text-[#493326] dark:text-[#F2EBDD] mt-1.5">
                Birlikte İyi Gider
              </h2>
            </div>
            <div className="hidden md:flex gap-3">
              <button
                type="button"
                onClick={handlePrevRec}
                disabled={recIndex === 0}
                aria-label="Önceki ürünler"
                className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                  recIndex === 0
                    ? "border-[#B69A76]/25 text-[#B69A76]/40 cursor-not-allowed"
                    : "border-[#B69A76]/55 text-[#493326] dark:text-[#F2EBDD] hover:bg-[#493326] hover:text-[#F2EBDD]"
                }`}
              >
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={handleNextRec}
                disabled={recIndex >= maxRecIndex}
                aria-label="Sonraki ürünler"
                className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                  recIndex >= maxRecIndex
                    ? "border-[#B69A76]/25 text-[#B69A76]/40 cursor-not-allowed"
                    : "border-[#B69A76]/55 text-[#493326] dark:text-[#F2EBDD] hover:bg-[#493326] hover:text-[#F2EBDD]"
                }`}
              >
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter">
            {visibleRecommendations.map((p) => {
              const recPayload = buildRecommendedCartItem(p);
              const unitPrice = recPayload?.price || parseNumericPrice(p.price || 0);
              const isOutOfStock = Number(recPayload?.stock ?? p.stock ?? 1) <= 0;
              const tagLabel = p.tag || p.categoryDisplay || "Geleneksel Reçete";
              const formattedPrice = `₺${Number(unitPrice || 0).toLocaleString("tr-TR")}`;
              return (
                <div
                  key={p.id}
                  className="bg-[#FDFAF5] dark:bg-[#241B15] p-5 rounded-2xl border border-[#B69A76]/35 hover:border-[#C58B32]/65 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 group flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <Link
                      href={`/urun/${p.slug || p.id}`}
                      className="relative aspect-square rounded-xl overflow-hidden mb-4 bg-[#EFE7DA] dark:bg-[#1E150F] border border-[#B69A76]/25 flex items-center justify-center"
                    >
                      <Image
                        className="object-contain p-3 mix-blend-multiply dark:mix-blend-normal transition-transform duration-500 group-hover:scale-105"
                        alt={p.name}
                        src={p.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                        fill
                        sizes="(max-width: 768px) 50vw, 33vw"
                      />
                      <div className="absolute top-3 left-3 bg-[#493326] text-[#F2EBDD] border border-[#C58B32]/40 text-[9px] px-2.5 py-1 rounded-full uppercase tracking-wider font-bold z-10">
                        {tagLabel}
                      </div>
                    </Link>
                    <Link href={`/urun/${p.slug || p.id}`} className="block">
                      <h4 className="font-display text-[#493326] dark:text-[#F2EBDD] text-base font-bold mb-1 group-hover:text-[#C58B32] transition-colors line-clamp-1">
                        {p.name}
                      </h4>
                    </Link>
                    <p className="text-[#493326]/70 dark:text-[#E9DECA]/70 text-xs mb-4 font-mono line-clamp-1">
                      {recPayload?.variantLabel
                        ? `${recPayload.variantLabel} · `
                        : ""}
                      {String(p.meta || p.shortDesc || p.desc || "Asırlık İspir Kalitesi").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#B69A76]/20">
                    <span className="font-bold text-lg text-[#493326] dark:text-[#C58B32] font-mono tabular-nums">{formattedPrice}</span>
                    <button
                      type="button"
                      disabled={isOutOfStock || unitPrice <= 0}
                      onClick={() => {
                        if (!recPayload) return;
                        const ok = addToCart(recPayload, 1);
                        if (ok !== false) {
                          setCartItems(getCart());
                          setToast({
                            isOpen: true,
                            message: `${p.name} sepete eklendi!`,
                            type: "success",
                          });
                        }
                      }}
                      aria-label={`${p.name} sepete ekle`}
                      className="min-h-[40px] bg-[#493326]/10 hover:bg-[#493326] text-[#493326] hover:text-[#F2EBDD] dark:text-[#F2EBDD] disabled:opacity-45 px-3.5 py-2 rounded-xl border border-[#B69A76]/40 transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5 text-xs font-bold"
                    >
                      <span className="material-symbols-outlined text-sm">{isOutOfStock ? "block" : "add_shopping_cart"}</span>
                      <span>{isOutOfStock ? "Tükendi" : "Ekle"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Checkout Dock above MobileGlassBottomNav */}
      {cartItems.length > 0 && (
        <div className="fixed bottom-[76px] md:bottom-0 inset-x-0 z-30 lg:hidden px-3 pb-2 pointer-events-none">
          <div className="max-w-lg mx-auto rounded-2xl bg-[#FDFAF5]/96 dark:bg-[#241B15]/96 backdrop-blur-md border border-[#B69A76]/50 shadow-[0_10px_28px_rgba(36,23,16,0.18)] p-3 flex items-center justify-between gap-3 pointer-events-auto">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#C58B32]">
                Genel Toplam
              </span>
              <span className="font-mono font-black text-lg text-[#493326] dark:text-[#F2EBDD] tabular-nums">
                ₺{total.toLocaleString("tr-TR")}
              </span>
            </div>
            <Link
              href="/sepet/odeme"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#493326] hover:bg-[#3A281D] text-[#F2EBDD] border border-[#C58B32]/40 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shrink-0 shadow-sm active:scale-[0.98]"
            >
              <span>ÖDEMEYE GEÇ</span>
              <span className="material-symbols-outlined text-base text-[#C58B32]">arrow_forward</span>
            </Link>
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
    </MotionConfig>
  );
}
