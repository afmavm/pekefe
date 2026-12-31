"use client";

import { useState, useEffect } from "react";
import {
  Check,
  Clock,
  Heart,
  Minus,
  Mountain,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from "lucide-react";
import { getProductDetailProfile, parseVariantWeightKg } from "@/lib/product-detail-pillars";

function SeasonalHarvestNotice({ endDate }) {
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    if (!endDate) return;
    const calculateTime = () => {
      const difference = new Date(endDate).getTime() - new Date().getTime();
      if (difference <= 0) {
        setTimeLeft(null);
        return;
      }
      setTimeLeft({
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
      });
    };
    calculateTime();
    const interval = setInterval(calculateTime, 30000);
    return () => clearInterval(interval);
  }, [endDate]);

  if (!timeLeft) return null;

  return (
    <div className="rounded-2xl border border-[#C58B32]/40 bg-[#F2EBDD]/75 dark:bg-[#2C1D15]/80 px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <Clock className="w-4 h-4 text-[#C58B32] shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#493326] dark:text-[#F2EBDD] truncate">
            Dönemsel Seçki Avantajı
          </p>
          <p className="text-[11px] text-[#292A28]/75 dark:text-[#E9DECA]/80 truncate">
            Mevsimlik özel fiyat dönemi aktif
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#493326] dark:text-[#F2EBDD] shrink-0 tabular-nums">
        <span className="px-2 py-1 rounded-lg bg-white/90 dark:bg-[#1E150F] border border-[#B69A76]/30">
          {timeLeft.days}g
        </span>
        <span className="px-2 py-1 rounded-lg bg-white/90 dark:bg-[#1E150F] border border-[#B69A76]/30">
          {String(timeLeft.hours).padStart(2, "0")}s
        </span>
        <span className="px-2 py-1 rounded-lg bg-white/90 dark:bg-[#1E150F] border border-[#B69A76]/30">
          {String(timeLeft.minutes).padStart(2, "0")}dk
        </span>
      </div>
    </div>
  );
}

/**
 * ProductConfigurator
 * Editorial above-the-fold conversion & variant selector adhering to PEKEFE Brand Constitution:
 * Warm Linen / Chestnut / Amber palette, unit-weight comparison, free-shipping progress bar,
 * verified origin cues, and 44px+ accessible touch targets.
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
  shippingThreshold = 5000,
  shippingFee = 150,
}) {
  const mainStock = Number(product?.stock ?? product?.stock_quantity ?? 0);
  const reviewsCount = Array.isArray(reviewsList) ? reviewsList.length : 0;
  const avgRating =
    reviewsCount > 0
      ? Number((reviewsList.reduce((acc, r) => acc + Number(r.rating || 5), 0) / reviewsCount).toFixed(1))
      : 0;
  const variantStock =
    selectedVariant && selectedVariant.stock !== undefined && selectedVariant.stock !== null
      ? Number(selectedVariant.stock)
      : null;
  const currentStock = variantStock !== null ? Math.min(mainStock, variantStock) : mainStock;
  const isOutOfStock = currentStock <= 0;
  const detailProfile = getProductDetailProfile(product);

  const unitPriceNum = Number(displayPrice || 0);
  const totalSelectedAmount = unitPriceNum * Math.max(1, Number(quantity || 1));
  const freeShippingRemaining = Math.max(0, shippingThreshold - totalSelectedAmount);
  const shippingProgressPct = shippingThreshold > 0
    ? Math.min(100, Math.round((totalSelectedAmount / shippingThreshold) * 100))
    : 100;

  return (
    <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
      {/* 1. Provenance Eyebrow + Headline + Proof Links */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2EBDD] dark:bg-[#2C1D15] border border-[#B69A76]/45 text-[11px] font-bold text-[#493326] dark:text-[#E9DECA] uppercase tracking-wider">
            <Mountain className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" />
            <span>
              Rakım: {product?.altitude || product?.attributes?.altitude || "2200 Metre"} ·{" "}
              {product?.harvestSeason || product?.attributes?.harvestSeason || "Yeni Hasat"}
            </span>
          </span>
          {isOutOfStock ? (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
              Stokta Tükenmiştir
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#234232]/10 text-[#234232] dark:bg-emerald-950/60 dark:text-emerald-300 border border-[#234232]/20">
              Taze Stok · Gönderime Hazır
            </span>
          )}
        </div>

        <h1 className="font-display text-[#493326] dark:text-[#F2EBDD] text-2xl sm:text-3xl lg:text-[32px] font-bold leading-[1.16] tracking-tight">
          {product?.name}
        </h1>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onReviewsClick}
            className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C58B32] rounded-lg py-1"
            aria-label={reviewsCount > 0 ? `${avgRating} puan, ${reviewsCount} müşteri yorumu` : "Müşteri yorumlarını incele veya yaz"}
          >
            <span className="inline-flex items-center gap-0.5 text-[#C58B32]">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${
                    reviewsCount === 0 || i < Math.round(avgRating) ? "fill-[#C58B32] text-[#C58B32]" : "text-[#B69A76]/50"
                  }`}
                  aria-hidden="true"
                />
              ))}
            </span>
            <span className="text-xs font-bold text-[#493326] dark:text-[#E9DECA] font-mono">
              {reviewsCount > 0 ? `${avgRating.toFixed(1)} (${reviewsCount} yorum)` : "İlk Yorumu Yaz"}
            </span>
          </button>

          <span className="text-[#B69A76]" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={onReportClick}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#493326] dark:text-[#C58B32] hover:text-[#C58B32] transition-colors cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C58B32] rounded-lg"
          >
            <ShieldCheck className="w-4 h-4 text-[#C58B32]" aria-hidden="true" />
            <span>{detailProfile.descBadge.label}</span>
          </button>
        </div>
      </div>

      {/* 2. Short Sensory Value Proposition (Visible Above-the-Fold) */}
      {summaryDescription && (
        <p className="text-[#292A28]/85 dark:text-[#E9DECA]/90 font-sans text-sm md:text-[15px] leading-relaxed border-l-2 border-[#C58B32] pl-3.5">
          {summaryDescription}
        </p>
      )}

      {/* 3. Weight / Variant Selector with Automatic Kg Unit Comparison */}
      {variantsList.length > 0 && (
        <div className="space-y-2.5 p-4 bg-[#FDFAF5] dark:bg-[#241B15] border border-[#B69A76]/35 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#493326] dark:text-[#E9DECA]">
              Gramaj / Seçenek
            </span>
            <span className="text-xs text-[#C58B32] font-bold font-mono">
              {getVariantLabel(selectedVariant)}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {variantsList.map((v, i) => {
              const label = getVariantLabel(v);
              const isSelected = selectedVariant
                ? selectedVariant.id === v.id || getVariantLabel(selectedVariant) === label
                : i === 0;
              let attrs = v.attributes;
              if (typeof attrs === "string") {
                try {
                  attrs = JSON.parse(attrs);
                } catch {}
              }
              const sizeText = (attrs?.size || v.size || "").trim();
              const colorText = (attrs?.color || v.color || "").trim();
              const hasBoth = sizeText && colorText && sizeText !== colorText;
              const vStock = v.stock != null ? v.stock : product?.stock || 0;
              const weightKg = parseVariantWeightKg(sizeText || label);
              const vPriceNum = Number(v.price || 0);
              const perKgPrice = weightKg && vPriceNum > 0 ? Math.round(vPriceNum / weightKg) : null;

              return (
                <button
                  key={v.id || i}
                  type="button"
                  onClick={() => setSelectedVariant(v)}
                  className={`min-h-[54px] px-3 py-2 rounded-xl border text-left transition-all flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? "border-[#493326] bg-[#493326] text-[#F2EBDD] ring-2 ring-[#C58B32]/40 shadow-sm"
                      : "border-[#B69A76]/40 bg-white dark:bg-[#1E150F] text-[#292A28] dark:text-[#F2EBDD] hover:border-[#C58B32]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="text-xs font-bold leading-snug truncate">{sizeText || label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#C58B32] shrink-0" aria-hidden="true" />}
                  </div>
                  {hasBoth && (
                    <span className={`text-[10px] truncate ${isSelected ? "text-[#E9DECA]/80" : "text-[#292A28]/65 dark:text-[#B69A76]"}`}>
                      {colorText}
                    </span>
                  )}
                  <div className="flex items-baseline justify-between gap-1 mt-1">
                    <span className={`font-mono text-xs font-extrabold tabular-nums ${isSelected ? "text-[#F2EBDD]" : "text-[#493326] dark:text-[#C58B32]"}`}>
                      ₺{vPriceNum.toLocaleString("tr-TR")}
                    </span>
                    {perKgPrice && (
                      <span className={`font-mono text-[10px] tabular-nums ${isSelected ? "text-[#E9DECA]/80" : "text-[#292A28]/60 dark:text-[#B69A76]"}`}>
                        {vStock <= 0 ? "Tükendi" : `₺${perKgPrice.toLocaleString("tr-TR")}/kg`}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Calm Seasonal Notice (when a campaign end date exists) */}
      {(product?.discount_end_date || product?.attributes?.discount_end_date) && (
        <SeasonalHarvestNotice endDate={product?.discount_end_date || product?.attributes?.discount_end_date} />
      )}

      {/* 4. Price Card + Free-Shipping Progress Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#FDFAF5] dark:bg-[#241B15] border border-[#B69A76]/35 space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#493326] dark:text-[#F2EBDD] tabular-nums">
              ₺{unitPriceNum.toLocaleString("tr-TR")}
            </span>
            {displayOldPrice && Number(displayOldPrice) > unitPriceNum && (
              <span className="text-base font-medium text-[#292A28]/50 dark:text-[#B69A76] line-through tabular-nums">
                ₺{Number(displayOldPrice).toLocaleString("tr-TR")}
              </span>
            )}
            {discountPercent > 0 && (
              <span className="text-[11px] font-bold bg-[#C58B32]/15 text-[#493326] dark:text-[#C58B32] border border-[#C58B32]/40 px-2.5 py-0.5 rounded-full">
                %{discountPercent} Seçki Avantajı
              </span>
            )}
          </div>
          <span className="text-[11px] font-semibold text-[#234232] dark:text-emerald-300 bg-[#234232]/10 dark:bg-emerald-950/50 px-2.5 py-0.5 rounded-md">
            {selectedVariant && selectedVariant.vatRate != null
              ? `%${selectedVariant.vatRate} KDV ${selectedVariant.vatIncluded !== false ? "Dahil" : "Hariç"}`
              : "%1 KDV Dahil"}
          </span>
        </div>

        {/* Quantity Stepper + Primary Conversion CTA */}
        <div className="flex items-stretch gap-2.5 sm:gap-3 pt-1">
          <div
            className="flex items-center border border-[#B69A76]/50 rounded-xl overflow-hidden bg-white dark:bg-[#1E150F] min-h-[48px]"
            role="group"
            aria-label="Ürün adedi"
          >
            <button
              type="button"
              onClick={() => handleQuantityChange(-1)}
              className="w-11 h-full hover:bg-[#F2EBDD] dark:hover:bg-[#2C1D15] transition-colors cursor-pointer text-[#493326] dark:text-[#F2EBDD] disabled:opacity-35 flex items-center justify-center"
              aria-label="Adet azalt"
              disabled={isOutOfStock}
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <input
              className="w-10 text-center border-none focus:ring-0 font-bold bg-transparent outline-none text-sm font-mono text-[#493326] dark:text-[#F2EBDD] tabular-nums"
              type="number"
              value={isOutOfStock ? 0 : quantity}
              readOnly
              aria-label="Seçili adet"
              aria-live="polite"
            />
            <button
              type="button"
              onClick={() => handleQuantityChange(1)}
              className="w-11 h-full hover:bg-[#F2EBDD] dark:hover:bg-[#2C1D15] transition-colors cursor-pointer text-[#493326] dark:text-[#F2EBDD] disabled:opacity-35 flex items-center justify-center"
              aria-label="Adet artır"
              disabled={isOutOfStock}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`flex-1 min-h-[48px] px-4 rounded-xl font-sans font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm ${
              isOutOfStock
                ? "bg-stone-200 text-stone-500 cursor-not-allowed"
                : "bg-[#493326] hover:bg-[#38251B] text-[#F2EBDD] active:scale-[0.99]"
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-[#C58B32]" aria-hidden="true" />
            {isOutOfStock ? (
              <span>Stokta Tükenmiştir</span>
            ) : (
              <span>
                Sepete Ekle ·{" "}
                <span className="tabular-nums">₺{totalSelectedAmount.toLocaleString("tr-TR")}</span>
              </span>
            )}
          </button>
        </div>

        {/* Live Free Shipping Threshold Progress */}
        {shippingThreshold > 0 && (
          <div className="pt-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
              <span className="inline-flex items-center gap-1.5 text-[#493326] dark:text-[#E9DECA]">
                <Truck className="w-3.5 h-3.5 text-[#C58B32] shrink-0" aria-hidden="true" />
                {freeShippingRemaining > 0 ? (
                  <span>
                    Ücretsiz kargo için{" "}
                    <strong className="font-bold tabular-nums">
                      ₺{freeShippingRemaining.toLocaleString("tr-TR")}
                    </strong>{" "}
                    kaldı (Sabit ₺{shippingFee})
                  </span>
                ) : (
                  <span className="text-[#234232] dark:text-emerald-300 font-bold">
                    Bu tutarla Ücretsiz Kargo avantajı tanımlandı
                  </span>
                )}
              </span>
              <span className="font-mono text-[10px] text-[#292A28]/60 dark:text-[#B69A76] tabular-nums">
                {shippingProgressPct}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#EFE5D2] dark:bg-[#1E150F] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${shippingProgressPct}%`,
                  backgroundColor: freeShippingRemaining === 0 ? "#234232" : "#C58B32",
                }}
              />
            </div>
          </div>
        )}

        {/* Secondary Save & Share Actions */}
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleFavoriteToggle}
            className={`flex-1 min-h-[44px] px-3 rounded-xl border cursor-pointer flex items-center justify-center gap-1.5 transition-colors font-semibold text-xs ${
              isFavorite
                ? "bg-[#493326] text-[#F2EBDD] border-[#493326]"
                : "bg-white dark:bg-[#1E150F] border-[#B69A76]/40 hover:border-[#C58B32] text-[#493326] dark:text-[#E9DECA]"
            }`}
          >
            <Heart
              className={`w-4 h-4 ${isFavorite ? "fill-[#C58B32] text-[#C58B32]" : "text-[#C58B32]"}`}
              aria-hidden="true"
            />
            <span>{isFavorite ? "Favorilerinizde" : "Favorilere Ekle"}</span>
          </button>
          <button
            type="button"
            onClick={handleShareClick}
            className="flex-1 min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1E150F] border border-[#B69A76]/40 cursor-pointer flex items-center justify-center gap-1.5 hover:border-[#C58B32] transition-colors text-[#493326] dark:text-[#E9DECA] font-semibold text-xs"
          >
            <Share2 className="w-4 h-4 text-[#C58B32]" aria-hidden="true" />
            <span>Paylaş</span>
          </button>
        </div>
      </div>

      {/* 5. Trust & Origin Guarantees */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div className="p-3 rounded-xl bg-[#F2EBDD]/60 dark:bg-[#241B15] border border-[#B69A76]/30 flex items-start gap-2.5">
          <Truck className="w-4 h-4 text-[#C58B32] shrink-0 mt-0.5" aria-hidden="true" />
          <span className="text-[#292A28]/85 dark:text-[#E9DECA] leading-snug font-medium">
            15:00&apos;e kadar aynı gün İspir çıkışlı korumalı kargo
          </span>
        </div>
        <div className="p-3 rounded-xl bg-[#F2EBDD]/60 dark:bg-[#241B15] border border-[#B69A76]/30 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#234232] dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="text-[#292A28]/85 dark:text-[#E9DECA] leading-snug font-medium">
            {detailProfile.family === "legume"
              ? "Coğrafi İşaretli ve analiz raporlu PEKEFE ambalajı"
              : "Gıdaya uygun darbe/sızma korumalı PEKEFE ambalajı"}
          </span>
        </div>
      </div>
    </div>
  );
}
