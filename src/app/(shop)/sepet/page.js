"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Toast } from "@/components/ui/Toast";
import { getCart, updateCartQty, removeFromCart, addToCart, clearAppliedCoupon } from "@/utils/cartStorage";
import { getSettings, fetchLiveSettings, DEFAULT_SETTINGS } from "@/utils/settingsStorage";
import { getProducts, fetchLiveProducts } from "@/utils/productsStorage";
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
    <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-12">
      {/* Breadcrumb */}
      <nav className="mb-8 flex items-center gap-2 text-on-surface-variant font-label-sm uppercase tracking-wider">
        <Link className="hover:text-primary" href="/">
          Anasayfa
        </Link>
        <span className="material-symbols-outlined text-sm">chevron_right</span>
        <span className="text-primary font-bold">Sepetim</span>
      </nav>
      <h1 className="font-headline-lg text-[32px] md:text-headline-lg mb-12 text-primary">
        Alışveriş Sepetim
      </h1>

      {cartItems.length === 0 ? (
        <div className="text-center py-16 bg-surface-container-lowest rounded-xl premium-shadow border border-outline-variant/10">
          <span className="material-symbols-outlined text-6xl text-secondary mb-4">shopping_bag</span>
          <h2 className="font-headline-md text-primary mb-4">Sepetiniz Boş</h2>
          <p className="font-body-md text-on-surface-variant mb-8 max-w-sm mx-auto">
            Sepetinizde henüz ürün bulunmuyor. Lezzet dolu ürünlerimizi keşfetmeye hemen başlayın!
          </p>
          <Link
            href="/"
            className="inline-flex bg-primary text-white px-8 py-3 rounded-lg font-label-md hover:bg-primary/95 transition-all"
          >
            Alışverişe Başla
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start">
          {/* Cart Items List */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-5">
            {/* Ücretsiz Kargo İlerleme Çubuğu (sadece ücretli kargo varsa göster) */}
            {!isReceiverPay && baseShippingFee > 0 && shippingThreshold > 0 && (
              <div
                className={`p-4 sm:p-5 rounded-2xl border shadow-2xs transition-all ${
                  isShippingFree
                    ? "bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                    : "bg-gradient-to-r from-amber-50/90 via-orange-50/50 to-white dark:from-slate-900 dark:to-slate-900 border-amber-200/80 dark:border-amber-900/50"
                }`}
              >
                <div className="flex items-center justify-between gap-3 flex-wrap mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`material-symbols-outlined text-xl ${
                        isShippingFree ? "text-emerald-600" : "text-[#b45309]"
                      }`}
                    >
                      {isShippingFree ? "verified" : "local_shipping"}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                      {isShippingFree ? (
                        <>Tebrikler! Siparişinizde <span className="text-emerald-700 dark:text-emerald-400">Ücretsiz Kargo</span> hakkı kazandınız.</>
                      ) : (
                        <>
                          Ücretsiz kargo için sepetinize{" "}
                          <span className="text-[#6b1d2f] dark:text-amber-400 font-black font-mono">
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
                      className="text-[11px] font-bold text-[#6b1d2f] hover:underline shrink-0"
                    >
                      Tamamlayıcı Ürünlere Göz At ↓
                    </a>
                  )}
                </div>
                <div className="w-full h-2.5 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isShippingFree
                        ? "bg-emerald-500"
                        : "bg-gradient-to-r from-[#6b1d2f] to-[#b45309]"
                    }`}
                    style={{ width: `${Math.max(4, progressPercent)}%` }}
                  />
                </div>
              </div>
            )}

            {cartItems.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col sm:flex-row gap-4 sm:gap-6 items-start sm:items-center justify-between"
              >
                {/* Sol Alan: Görsel & Bilgiler */}
                <div className="flex items-center gap-4 sm:gap-5 w-full sm:w-auto min-w-0">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 overflow-hidden flex-shrink-0 relative shadow-2xs">
                    <Image
                      className="object-cover"
                      alt={item.name || "Ürün"}
                      src={item.img || item.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                      fill
                      sizes="(max-width: 768px) 80px, 96px"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    {item.badge && (
                      <span className="inline-block text-[9px] sm:text-[10px] font-black tracking-widest uppercase bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    )}

                    <h3 className="font-display-lg text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {item.name}
                    </h3>

                    {item.variantLabel && (
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#6b1d2f] dark:bg-amber-400 flex-shrink-0" />
                          {item.variantLabel}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sağ Alan: Adet Stepper, Fiyat ve Sil Butonu */}
                <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 dark:border-slate-800">
                  {/* Adet Kontrolü */}
                  <div className="flex items-center bg-slate-50 dark:bg-slate-800/80 rounded-xl px-1.5 py-1 border border-slate-200/80 dark:border-slate-700 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, -1)}
                      className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#6b1d2f] hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-all cursor-pointer active:scale-90"
                      aria-label={`${item.name} adetini azalt`}
                      title="Adet Azalt"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-base font-bold">remove</span>
                    </button>

                    <span className="font-mono font-black text-sm sm:text-base min-w-[28px] text-center text-slate-900 dark:text-white">
                      {item.quantity}
                    </span>

                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 1)}
                      className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-[#6b1d2f] hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-all cursor-pointer active:scale-90"
                      aria-label={`${item.name} adetini artır`}
                      title="Adet Artır"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-base font-bold">add</span>
                    </button>
                  </div>

                  {/* Fiyat Alanı */}
                  <div className="text-right min-w-[90px] sm:min-w-[110px]">
                    <p className="text-lg sm:text-xl font-black text-[#6b1d2f] dark:text-amber-400 font-mono tracking-tight">
                      ₺{(item.price * item.quantity).toLocaleString("tr-TR")}
                    </p>
                    {item.quantity > 1 && (
                      <p className="text-[11px] text-slate-400 font-mono font-semibold">
                        (₺{item.price.toLocaleString("tr-TR")} / adet)
                      </p>
                    )}
                  </div>

                  {/* Silme Butonu */}
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-all cursor-pointer"
                    aria-label={`${item.name} ürününü sepetten çıkar`}
                    title="Ürünü Sepetten Kaldır"
                  >
                    <span aria-hidden="true" className="material-symbols-outlined text-xl">delete</span>
                  </button>
                </div>
              </div>
            ))}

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
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-6">
              <h2 className="font-display-lg text-lg sm:text-xl font-bold text-slate-900 dark:text-white pb-3.5 border-b border-slate-100 dark:border-slate-800">
                Sipariş Özeti
              </h2>

              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span>Ara Toplam</span>
                  <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                    ₺{subtotal.toLocaleString("tr-TR")}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <span>Kargo Ücreti</span>
                    <span>
                      {isReceiverPay ? (
                        <span className="text-amber-800 dark:text-amber-300 font-extrabold px-2.5 py-0.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/80 rounded-md text-[11px]">
                          Kapıda Alıcı Öder
                        </span>
                      ) : subtotal <= 0 ? (
                        <span className="font-mono font-bold text-slate-400">₺0</span>
                      ) : isShippingFree ? (
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold">Ücretsiz</span>
                      ) : (
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                          ₺{shippingCost.toLocaleString("tr-TR")}
                        </span>
                      )}
                    </span>
                  </div>
                  {isReceiverPay && (
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                      * Kargo bedeli teslimatta kuryeye ödenecektir.
                    </p>
                  )}
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/30 p-2.5 rounded-xl border border-emerald-200/60 dark:border-emerald-800/60 text-xs">
                    <span>Kupon İndirimi ({appliedCoupon?.code})</span>
                    <span className="font-mono font-black">-₺{discountAmount.toLocaleString("tr-TR")}</span>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-baseline">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">Genel Toplam</span>
                  <span className="font-mono font-black text-2xl text-[#6b1d2f] dark:text-amber-400 tracking-tight">
                    ₺{total.toLocaleString("tr-TR")}
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <Link
                  href="/sepet/odeme"
                  className="w-full bg-[#6b1d2f] hover:bg-[#541624] text-white py-4 rounded-xl font-black text-sm uppercase tracking-wider transition-all shadow-lg shadow-[#6b1d2f]/20 active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>ÖDEMEYE GEÇ</span>
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </Link>

                <div className="flex items-center gap-1.5 justify-center text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 select-none">
                  <span className="material-symbols-outlined text-xs text-emerald-600">lock</span>
                  <span>256-Bit SSL Güvenli Ödeme</span>
                </div>
              </div>

              {/* Coupon Code Section */}
              {appliedCoupon ? (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-lg">verified</span>
                    <div>
                      <span className="font-bold text-xs text-emerald-900 dark:text-emerald-200 block">
                        {appliedCoupon.code} İndirimi Aktif
                      </span>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">
                        -₺{discountAmount.toLocaleString("tr-TR")} uygulandı
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="text-xs text-red-600 hover:text-red-800 font-bold underline cursor-pointer px-1.5 py-0.5"
                  >
                    Kaldır
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
                    İndirim Kuponu
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold focus:border-amber-500 focus:bg-white outline-none transition-all"
                      placeholder="Kupon kodunuz..."
                      type="text"
                    />
                    <button
                      type="submit"
                      disabled={isApplyingPromo}
                      className="min-h-[42px] sm:min-h-[38px] bg-amber-800 hover:bg-amber-900 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1 shrink-0 shadow-xs"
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
            <div className="mt-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center shadow-xs space-y-1">
              <p className="text-xs font-medium text-slate-500">Siparişinizle ilgili yardıma mı ihtiyacınız var?</p>
              <a
                className="text-[#6b1d2f] dark:text-amber-400 font-bold text-sm hover:underline flex items-center justify-center gap-1.5 font-mono"
                href={`tel:${(settings?.phone || DEFAULT_SETTINGS.phone).replace(/[^0-9+]/g, "")}`}
              >
                <span className="material-symbols-outlined text-base">phone_in_talk</span>
                <span>{settings?.phone || DEFAULT_SETTINGS.phone}</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Catalog Recommendations Section ("Birlikte İyi Gider") */}
      {recommendations.length > 0 && (
        <section id="birlikte-iyi-gider" className="mt-section-gap scroll-mt-24">
          <div className="flex justify-between items-end mb-8">
            <div>
              <span className="text-secondary font-label-md uppercase tracking-[0.2em]">Sepetini Tamamla</span>
              <h2 className="font-headline-lg text-[28px] md:text-headline-lg text-primary mt-2">
                Birlikte İyi Gider
              </h2>
            </div>
            <div className="hidden md:flex gap-4">
              <button
                type="button"
                onClick={handlePrevRec}
                disabled={recIndex === 0}
                aria-label="Önceki ürünler"
                className={`w-12 h-12 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                  recIndex === 0
                    ? "border-outline-variant/30 text-outline-variant/40 cursor-not-allowed"
                    : "border-outline-variant hover:bg-primary hover:text-white hover:border-primary"
                }`}
              >
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <button
                type="button"
                onClick={handleNextRec}
                disabled={recIndex >= maxRecIndex}
                aria-label="Sonraki ürünler"
                className={`w-12 h-12 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                  recIndex >= maxRecIndex
                    ? "border-outline-variant/30 text-outline-variant/40 cursor-not-allowed"
                    : "border-outline-variant hover:bg-primary hover:text-white hover:border-primary"
                }`}
              >
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter">
            {visibleRecommendations.map((p) => {
              const tagLabel = p.tag || p.categoryDisplay || "Geleneksel Reçete";
              const formattedPrice = `₺${Number(p.price || 0).toLocaleString("tr-TR")}`;
              return (
                <div
                  key={p.id}
                  className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant/10 transition-all duration-300 hover:-translate-y-1 group flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-square rounded-xl overflow-hidden mb-4 bg-surface-container-low border border-outline-variant/10 flex items-center justify-center">
                      <Image
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        alt={p.name}
                        src={p.image || "/premium-pekefe-kavanoz.png"}
                        fill
                        sizes="(max-width: 768px) 50vw, 33vw"
                      />
                      <div className="absolute top-3 left-3 backdrop-blur-md bg-secondary/90 text-white font-label-sm text-[9px] px-2.5 py-1 rounded-full uppercase tracking-wider font-bold z-10 shadow-sm">
                        {tagLabel}
                      </div>
                    </div>
                    <Link href={`/urun/${p.slug || p.id}`} className="block">
                      <h4 className="font-display-lg text-primary text-base font-bold mb-1 hover:underline transition-colors line-clamp-1">
                        {p.name}
                      </h4>
                    </Link>
                    <p className="text-on-surface-variant text-xs mb-4 font-mono line-clamp-1">
                      {String(p.meta || p.shortDesc || p.desc || "Asırlık İspir Kalitesi").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-outline-variant/10">
                    <span className="font-bold text-lg text-primary font-mono">{formattedPrice}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const itemToAdd = {
                          id: p.id,
                          productId: p.id,
                          name: p.name,
                          price: Number(p.price || 0),
                          sku: p.sku || p.id,
                          image: p.image,
                          quantity: 1,
                        };
                        addToCart(itemToAdd);
                        setToast({
                          isOpen: true,
                          message: `${p.name} sepete eklendi!`,
                          type: "success",
                        });
                      }}
                      aria-label={`${p.name} sepete ekle`}
                      className="bg-primary/5 hover:bg-primary text-primary hover:text-white px-3.5 py-2 rounded-lg border border-primary/15 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold"
                    >
                      <span className="material-symbols-outlined text-sm">add_shopping_cart</span>
                      <span>Ekle</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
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
