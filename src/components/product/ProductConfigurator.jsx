"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { getProductDetailProfile } from "@/lib/product-detail-pillars";

function CampaignCountdownTimer({ endDate }) {
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!endDate) return;
    const calculateTime = () => {
      const difference = new Date(endDate).getTime() - new Date().getTime();
      if (difference <= 0) {
        setTimeLeft(null);
        return;
      }
      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((difference / 1000 / 60) % 60);
      const seconds = Math.floor((difference / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [endDate]);

  if (!timeLeft) return null;

  return (
    <div className="bg-rose-50/60 dark:bg-slate-900 border-2 border-rose-200 dark:border-rose-900/60 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 border-b border-rose-200/60 dark:border-rose-900/40 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-80"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
          </span>
          <span className="text-xs sm:text-sm font-black text-[#6b1d2f] dark:text-rose-300 uppercase tracking-wide truncate">
            Sınırlı Süreli Kampanya Fırsatı
          </span>
        </div>
        <span className="bg-red-600 text-white text-[10px] sm:text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider shrink-0 shadow-xs">
          Canlı İndirim
        </span>
      </div>

      {/* Big High-Contrast Digital Countdown Boxes */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3 items-center">
        {/* GÜN */}
        <div className="flex flex-col items-center justify-center bg-white dark:bg-slate-800 border-2 border-rose-200/80 dark:border-slate-700 py-2 sm:py-2.5 rounded-xl shadow-xs">
          <span className="text-2xl sm:text-3xl font-black text-[#6b1d2f] dark:text-amber-400 leading-none font-mono">
            {String(timeLeft.days).padStart(2, '0')}
          </span>
          <span className="text-[10px] sm:text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
            GÜN
          </span>
        </div>

        {/* SAAT */}
        <div className="flex flex-col items-center justify-center bg-white dark:bg-slate-800 border-2 border-rose-200/80 dark:border-slate-700 py-2 sm:py-2.5 rounded-xl shadow-xs">
          <span className="text-2xl sm:text-3xl font-black text-[#6b1d2f] dark:text-amber-400 leading-none font-mono">
            {String(timeLeft.hours).padStart(2, '0')}
          </span>
          <span className="text-[10px] sm:text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
            SAAT
          </span>
        </div>

        {/* DAKİKA */}
        <div className="flex flex-col items-center justify-center bg-white dark:bg-slate-800 border-2 border-rose-200/80 dark:border-slate-700 py-2 sm:py-2.5 rounded-xl shadow-xs">
          <span className="text-2xl sm:text-3xl font-black text-[#6b1d2f] dark:text-amber-400 leading-none font-mono">
            {String(timeLeft.minutes).padStart(2, '0')}
          </span>
          <span className="text-[10px] sm:text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wider mt-1">
            DAKİKA
          </span>
        </div>

        {/* SANİYE */}
        <div className="flex flex-col items-center justify-center bg-red-600 text-white border-2 border-red-700 py-2 sm:py-2.5 rounded-xl shadow-md animate-pulse motion-reduce:animate-none">
          <span className="text-2xl sm:text-3xl font-black text-white leading-none font-mono">
            {String(timeLeft.seconds).padStart(2, '0')}
          </span>
          <span className="text-[10px] sm:text-xs font-black text-red-100 uppercase tracking-wider mt-1">
            SANİYE
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * ProductConfigurator
 * Right column of the product detail showcase grid.
 * Includes: variant pills, price, quantity stepper, CTA buttons, trust metrics.
 *
 * Extracted from urun/[slug]/page.js (lines 628-789).
 */
export function ProductConfigurator({
  product,
  variantsList,
  selectedVariant,
  setSelectedVariant,
  getVariantLabel,
  displayPrice,
  displayOldPrice,
  discountPercent,
  summaryDescription,
  quantity,
  handleQuantityChange,
  handleAddToCart,
  isFavorite,
  handleFavoriteToggle,
  handleShareClick,
  reviewsList = [],
  onReviewsClick,
  onReportClick,
}) {
  const mainStock = Number(product?.stock ?? product?.stock_quantity ?? 0);
  const reviewsCount = Array.isArray(reviewsList) ? reviewsList.length : 0;
  const avgRating = reviewsCount > 0
    ? Number((reviewsList.reduce((acc, r) => acc + Number(r.rating || 5), 0) / reviewsCount).toFixed(1))
    : 0;
  const variantStock =
    selectedVariant && selectedVariant.stock !== undefined && selectedVariant.stock !== null
      ? Number(selectedVariant.stock)
      : null;
  const currentStock = variantStock !== null ? Math.min(mainStock, variantStock) : mainStock;
  const isOutOfStock = currentStock <= 0;
  const detailProfile = getProductDetailProfile(product);

  return (
    <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
      {/* Provenance & Title */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/10 border border-secondary/20 text-[10px] sm:text-[11px] font-extrabold text-secondary uppercase font-mono tracking-wider">
            <span className="material-symbols-outlined text-[14px]">terrain</span>
            Rakım: {product?.altitude || product?.attributes?.altitude || "2200 Metre"} · Hasat: {product?.harvestSeason || product?.attributes?.harvestSeason || "Temmuz - Ağustos"}
          </span>
          {isOutOfStock && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">error</span>
              Stokta Tükenmiştir
            </span>
          )}
        </div>

        <h1 className="font-display-lg text-primary dark:text-amber-400 text-2xl sm:text-3xl lg:text-[30px] font-extrabold leading-snug tracking-tight text-slate-900">
          {product?.name}
        </h1>

        <div className="flex flex-wrap items-center gap-3 pt-0.5">
          <button
            type="button"
            onClick={onReviewsClick}
            className="inline-flex items-center gap-2 cursor-pointer hover:opacity-85 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-lg px-1 -ml-1"
            aria-label={reviewsCount > 0 ? `${avgRating} puan, ${reviewsCount} müşteri yorumu` : "Müşteri yorumlarını incele veya yaz"}
          >
            <div className="flex text-amber-500">
              {[...Array(5)].map((_, i) => (
                <span
                  key={i}
                  className="material-symbols-outlined text-[17px]"
                  style={{ fontVariationSettings: reviewsCount === 0 || i < Math.round(avgRating) ? "'FILL' 1" : "'FILL' 0" }}
                >
                  star
                </span>
              ))}
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 font-mono">
              {reviewsCount > 0 ? `${avgRating.toFixed(1)} (${reviewsCount})` : "İlk Yorumu Yaz"}
            </span>
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onReportClick}
            className="text-xs font-bold text-secondary hover:underline cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded-lg px-1"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">verified</span>
            Doğrulanmış Mahsul Raporlu
          </button>
        </div>
      </div>

      {/* Variant Selector */}
      {variantsList.length > 0 && (
        <div className="space-y-3 p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base text-secondary">straighten</span>
              Gramaj / Ürün Çeşidi:
            </label>
            <span className="text-xs text-secondary font-black font-mono">
              {getVariantLabel(selectedVariant)}
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {variantsList.map((v, i) => {
              const label = getVariantLabel(v);
              const isSelected = selectedVariant
                ? selectedVariant.id === v.id || getVariantLabel(selectedVariant) === label
                : i === 0;
              let attrs = v.attributes;
              if (typeof attrs === "string") {
                try { attrs = JSON.parse(attrs); } catch {}
              }
              const sizeText = (attrs?.size || v.size || "").trim();
              const colorText = (attrs?.color || v.color || "").trim();
              const hasBoth = sizeText && colorText && sizeText !== colorText;
              const vStock = v.stock != null ? v.stock : (product?.stock || 0);

              return (
                <button
                  key={v.id || i}
                  type="button"
                  onClick={() => setSelectedVariant(v)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all flex flex-col items-start gap-0.5 cursor-pointer shadow-xs ${
                    isSelected
                      ? "border-secondary bg-secondary text-white shadow-md shadow-secondary/25 ring-2 ring-secondary/30 scale-[1.02]"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-secondary hover:bg-secondary/5"
                  }`}
                >
                  <span className="leading-snug">{sizeText || label}</span>
                  {hasBoth && (
                    <span className={`text-[10px] font-normal ${isSelected ? "text-white/80" : "text-slate-500 dark:text-slate-400"}`}>
                      {colorText}
                    </span>
                  )}
                  <span className={`font-mono font-extrabold mt-0.5 ${isSelected ? "text-white" : "text-secondary"}`}>
                    ₺{v.price} {vStock <= 0 ? "(Stok Yok)" : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Campaign Countdown Timer */}
      {(product?.discount_end_date || product?.attributes?.discount_end_date) && (
        <CampaignCountdownTimer endDate={product?.discount_end_date || product?.attributes?.discount_end_date} />
      )}

      {/* Price Block */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-primary dark:text-amber-400 font-display-lg text-3xl sm:text-4xl font-black tracking-tight font-mono">
            ₺{displayPrice}
          </span>
          {displayOldPrice && Number(displayOldPrice) > Number(displayPrice) && (
            <span className="text-base font-semibold text-slate-400 line-through font-mono">
              ₺{displayOldPrice}
            </span>
          )}
          {discountPercent > 0 && (
            <span className="text-xs font-black text-rose-600 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-1 rounded-full animate-pulse motion-reduce:animate-none font-mono">
              %{discountPercent} İNDİRİM
            </span>
          )}
        </div>
        <div>
          {selectedVariant && selectedVariant.vatRate != null ? (
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-md border border-emerald-200/80 dark:border-emerald-800/80 font-mono inline-block">
              %{selectedVariant.vatRate} KDV {selectedVariant.vatIncluded !== false ? "Dahil" : "Hariç"}
            </span>
          ) : (
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-md border border-emerald-200/80 dark:border-emerald-800/80 font-mono inline-block">
              %1 KDV Dahil
            </span>
          )}
        </div>
      </div>

      {/* Short Summary Description */}
      {summaryDescription && (
        <p className="text-slate-700 dark:text-slate-200 font-sans text-sm md:text-[15px] leading-relaxed font-medium">
          {summaryDescription}
        </p>
      )}

      {/* Micro Pillars (Ürüne göre dinamik) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 border-y border-slate-200 dark:border-slate-800 py-4">
        {detailProfile.microPillars.map((mp) => (
          <div key={mp.label} className="flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-slate-50/80 dark:bg-slate-900/40 rounded-xl border border-slate-200/60 dark:border-slate-800 min-w-0">
            <div className={`w-8 h-8 rounded-lg ${mp.iconWrapClass} flex items-center justify-center shrink-0`}>
              <span className="material-symbols-outlined text-lg">{mp.icon}</span>
            </div>
            <span className="text-[10px] sm:text-xs text-slate-800 dark:text-slate-100 font-bold uppercase tracking-wide leading-tight break-words min-w-0">{mp.label}</span>
          </div>
        ))}
      </div>

      {/* Action Pane */}
      <div className="space-y-3.5">
        <div className="flex items-center gap-3 sm:gap-4">
          <div
            className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden h-13 bg-white dark:bg-slate-800 shadow-xs"
            role="group"
            aria-label="Ürün adedi"
          >
            <button
              onClick={() => handleQuantityChange(-1)}
              className="px-3.5 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer text-slate-600 dark:text-slate-300 disabled:opacity-30 h-full flex items-center justify-center"
              aria-label="Adet azalt"
              disabled={isOutOfStock}
            >
              <span className="material-symbols-outlined text-sm font-bold">remove</span>
            </button>
            <input
              className="w-10 text-center border-none focus:ring-0 font-extrabold bg-transparent outline-none text-sm font-mono text-slate-800 dark:text-white"
              type="number"
              value={isOutOfStock ? 0 : quantity}
              readOnly
              aria-label="Seçili adet"
              aria-live="polite"
            />
            <button
              onClick={() => handleQuantityChange(1)}
              className="px-3.5 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer text-slate-600 dark:text-slate-300 disabled:opacity-30 h-full flex items-center justify-center"
              aria-label="Adet artır"
              disabled={isOutOfStock}
            >
              <span className="material-symbols-outlined text-sm font-bold">add</span>
            </button>
          </div>

          {isOutOfStock ? (
            <Button disabled size="lg" className="flex-grow shadow-md h-13 bg-slate-300 text-slate-600 border border-slate-300 cursor-not-allowed rounded-xl font-bold">
              <span className="material-symbols-outlined text-base mr-1">block</span>
              Stokta Tükenmiştir
            </Button>
          ) : (
            <Button onClick={handleAddToCart} size="lg" className="flex-grow shadow-lg shadow-primary/20 h-13 rounded-xl font-extrabold text-sm uppercase tracking-wider">
              Sepete Ekle
            </Button>
          )}
        </div>

        <div className="flex gap-2.5 sm:gap-3 pt-1">
          <Button
            variant={isFavorite ? "default" : "outline"}
            className={`flex-1 h-11 px-2.5 sm:px-4 rounded-xl cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 transition-all font-bold text-[11px] sm:text-xs uppercase tracking-wide whitespace-nowrap ${
              isFavorite
                ? "bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-md shadow-rose-600/20"
                : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-rose-300 hover:text-rose-600 text-slate-700 dark:text-slate-200"
            }`}
            onClick={handleFavoriteToggle}
          >
            <span
              className={`material-symbols-outlined text-base sm:text-lg shrink-0 ${isFavorite ? "text-white" : "text-rose-500"}`}
              style={{ fontVariationSettings: isFavorite ? "'FILL' 1" : "'FILL' 0" }}
            >
              favorite
            </span>
            {isFavorite ? "Favorilerinizde" : "Favorilere Ekle"}
          </Button>
          <Button
            variant="outline"
            className="flex-1 h-11 px-2.5 sm:px-4 rounded-xl bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 cursor-pointer flex items-center justify-center gap-1.5 sm:gap-2 hover:border-secondary hover:text-secondary transition text-slate-700 dark:text-slate-200 font-bold text-[11px] sm:text-xs uppercase tracking-wide whitespace-nowrap"
            onClick={handleShareClick}
          >
            <span className="material-symbols-outlined text-base shrink-0">share</span>
            Paylaş
          </Button>
        </div>
      </div>

      {/* Quick Trust Metrics */}
      <div className="p-4 bg-slate-50/80 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800 rounded-2xl space-y-2.5 shadow-xs">
        <div className="flex items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="material-symbols-outlined text-primary text-[18px] shrink-0">local_shipping</span>
          <span>İspir'den doğrudan kapınıza kargo (24 saatte kargoya verilir)</span>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="material-symbols-outlined text-secondary text-[18px] shrink-0">verified_user</span>
          <span>
            {detailProfile.family === "legume"
              ? "Coğrafi İşaretli ve analiz raporlu orijinal PEKEFE ambalajı"
              : "Analiz raporlu, gıdaya uygun korumalı orijinal PEKEFE ambalajı"}
          </span>
        </div>
      </div>
    </div>
  );
}
