"use client";

import React from "react";

interface CategoryItem {
  name: string;
  count: number;
}

interface CategoryMedallionStripProps {
  categories: CategoryItem[];
  activeCategory: string;
  onSelect: (categoryName: string) => void;
  fadeFromClass?: string;
}

interface IconTheme {
  bgGradient: string;
  activeGradient: string;
  borderColor: string;
  stroke: string;
  accentFill: string;
  activeAccentFill: string;
  ringColor: string;
  tagline: string;
  animClass: string;
  renderSvg: (stroke: string, accent: string, isActive: boolean) => React.ReactNode;
}

function getCategoryTheme(rawName: string): IconTheme {
  const name = rawName.toLocaleLowerCase("tr-TR");

  // 1. Tümü (Tüm Ürünler — PEKEFE Altın Hasat Mührü)
  if (name === "tümü" || name === "tumu") {
    return {
      bgGradient: "radial-gradient(circle at 32% 28%, #FFFDF9 0%, #F5ECE1 100%)",
      activeGradient: "linear-gradient(145deg, #7A1422 0%, #4E050E 100%)",
      borderColor: "rgba(97, 0, 0, 0.14)",
      stroke: "#610000",
      accentFill: "rgba(180, 120, 42, 0.22)",
      activeAccentFill: "rgba(254, 212, 136, 0.30)",
      ringColor: "rgba(97, 0, 0, 0.28)",
      tagline: "Tüm İspir Seçkisi",
      animClass: "pekefe-medallion-seal",
      renderSvg: (s, accent) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Outer subtle seal ring */}
          <circle cx="22" cy="22" r="15.5" stroke={s} strokeWidth="1.2" strokeDasharray="2.5 2.5" opacity="0.45" className="pekefe-svg-ring" />
          {/* 4-petal artisanal compass/rosette */}
          <path
            d="M22 9.5L25.2 18.8L34.5 22L25.2 25.2L22 34.5L18.8 25.2L9.5 22L18.8 18.8L22 9.5Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.75"
            strokeLinejoin="round"
            className="pekefe-svg-primary"
          />
          <circle cx="22" cy="22" r="3" fill={s} opacity="0.85" />
        </svg>
      ),
    };
  }

  // 2. Pekmez Çeşitleri (İspir Güneşi Altında Yoğunlaşan Dut Gün Pekmezi Kavanozu)
  if (name.includes("pekmez")) {
    return {
      bgGradient: "radial-gradient(circle at 32% 26%, #FFFDF7 0%, #FBEAD2 100%)",
      activeGradient: "linear-gradient(145deg, #B25D14 0%, #7C3B08 100%)",
      borderColor: "rgba(154, 78, 16, 0.18)",
      stroke: "#9A4E10",
      accentFill: "rgba(217, 132, 34, 0.25)",
      activeAccentFill: "rgba(254, 212, 136, 0.34)",
      ringColor: "rgba(154, 78, 16, 0.32)",
      tagline: "Güneşte Yoğunlaşan",
      animClass: "pekefe-medallion-pekmez",
      renderSvg: (s, accent) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Tiny Ispir Sun Rays above lid */}
          <g className="pekefe-svg-sun" opacity="0.85">
            <path d="M22 4.5V7M15.2 6.8L16.7 8.5M28.8 6.8L27.3 8.5" stroke={s} strokeWidth="1.6" strokeLinecap="round" />
          </g>
          {/* Jar Lid */}
          <rect x="14.5" y="10.5" width="15" height="3.8" rx="1.6" fill={accent} stroke={s} strokeWidth="1.75" />
          {/* Jar Body */}
          <path
            d="M15.5 14.3H28.5L31 18.8V32C31 33.933 29.433 35.5 27.5 35.5H16.5C14.567 35.5 13 33.933 13 32V18.8L15.5 14.3Z"
            stroke={s}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Amber Molasses Liquid Fill */}
          <path
            d="M13.8 25.5C16.2 24.3 19.2 26.6 22 25.5C24.8 24.4 27.8 26.5 30.2 25.5V32C30.2 33.5 29 34.7 27.5 34.7H16.5C15 34.7 13.8 33.5 13.8 32V25.5Z"
            fill={accent}
          />
          {/* Golden Molasses Drop */}
          <path
            d="M22 18.5C22 18.5 18.3 23 18.3 25.6C18.3 27.643 19.957 29.3 22 29.3C24.043 29.3 25.7 27.643 25.7 25.6C25.7 23 22 18.5 22 18.5Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.7"
            strokeLinejoin="round"
            className="pekefe-svg-drop"
          />
        </svg>
      ),
    };
  }

  // 3. Pestil Çeşitleri (Keten Sergide Kurutulmuş Katlı İspir Dut Pestili)
  if (name.includes("pestil")) {
    return {
      bgGradient: "radial-gradient(circle at 32% 26%, #FFFDF8 0%, #F6E9D3 100%)",
      activeGradient: "linear-gradient(145deg, #9E6514 0%, #6E4309 100%)",
      borderColor: "rgba(142, 91, 18, 0.18)",
      stroke: "#8E5B12",
      accentFill: "rgba(196, 138, 44, 0.24)",
      activeAccentFill: "rgba(254, 212, 136, 0.32)",
      ringColor: "rgba(142, 91, 18, 0.32)",
      tagline: "İncecik & Katkısız",
      animClass: "pekefe-medallion-pestil",
      renderSvg: (s, accent) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Rolled Pestil Body */}
          <path
            d="M14.5 13H29.5C32.5376 13 35 17.0294 35 22C35 26.9706 32.5376 31 29.5 31H14.5"
            fill={accent}
            stroke={s}
            strokeWidth="1.75"
            strokeLinecap="round"
            className="pekefe-svg-primary"
          />
          {/* Spiral Front Cut */}
          <ellipse cx="14.5" cy="22" rx="5.5" ry="9" fill="#FFFDF8" fillOpacity="0.35" stroke={s} strokeWidth="1.75" />
          <path
            d="M14.5 16.2C16.4 16.2 17.6 18.7 17.6 22C17.6 25.3 16.4 27.8 14.5 27.8C12.8 27.8 11.8 25.6 11.8 22.8C11.8 20.5 12.8 18.8 14.3 18.8C15.3 18.8 15.8 20.1 15.8 21.8C15.8 23.2 15.2 24.3 14.4 24.3"
            stroke={s}
            strokeWidth="1.6"
            strokeLinecap="round"
            className="pekefe-svg-spiral"
          />
          {/* Artisan Texture Lines */}
          <path d="M22.5 18H31M23.5 26H31" stroke={s} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        </svg>
      ),
    };
  }

  // 4. Köme Çeşitleri (İpe Dizili Gerçek İspir Cevizli Kömesi)
  if (name.includes("köme") || name.includes("kome")) {
    return {
      bgGradient: "radial-gradient(circle at 32% 26%, #FFFBFB 0%, #F7E1E4 100%)",
      activeGradient: "linear-gradient(145deg, #981F30 0%, #630B18 100%)",
      borderColor: "rgba(139, 29, 44, 0.18)",
      stroke: "#8B1D2C",
      accentFill: "rgba(166, 42, 59, 0.20)",
      activeAccentFill: "rgba(254, 212, 136, 0.32)",
      ringColor: "rgba(139, 29, 44, 0.30)",
      tagline: "Cevizli & İpe Dizili",
      animClass: "pekefe-medallion-kome",
      renderSvg: (s, accent) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Hanging Loop & String */}
          <path d="M22 6C20.5 6 19.5 7 19.5 8.2C19.5 9.4 20.5 10.2 22 10.2C23.5 10.2 24.5 9.4 24.5 8.2" stroke={s} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M22 10.2V12.2" stroke={s} strokeWidth="1.75" strokeLinecap="round" />
          {/* Dual-knotted Walnut Köme Silhouette */}
          <g className="pekefe-svg-pendulum">
            <path
              d="M22 12.2C18.8 12.2 17 14 17 16.4C17 18.3 18.4 19.6 18.4 21.8C18.4 24 16.8 25.4 16.8 27.8C16.8 30.8 19 33.4 22 35.2C25 33.4 27.2 30.8 27.2 27.8C27.2 25.4 25.6 24 25.6 21.8C25.6 19.6 27 18.3 27 16.4C27 14 25.2 12.2 22 12.2Z"
              fill={accent}
              stroke={s}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Walnut Bump Accents */}
            <path d="M19.5 17.5H24.5M19.5 23.2H24.5M19.8 28.8H24.2" stroke={s} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
            <path d="M22 35.2V37.8" stroke={s} strokeWidth="1.7" strokeLinecap="round" />
          </g>
        </svg>
      ),
    };
  }

  // 5. Süt Ürünleri (İspir Yayla Peyniri & Tereyağı)
  if (
    name.includes("süt") ||
    name.includes("sut") ||
    name.includes("peynir") ||
    name.includes("tereya") ||
    name.includes("kaymak")
  ) {
    return {
      bgGradient: "radial-gradient(circle at 32% 26%, #FFFDF6 0%, #F4EBD0 100%)",
      activeGradient: "linear-gradient(145deg, #A47B18 0%, #725309 100%)",
      borderColor: "rgba(148, 112, 21, 0.20)",
      stroke: "#8F6A10",
      accentFill: "rgba(202, 160, 46, 0.24)",
      activeAccentFill: "rgba(254, 224, 150, 0.34)",
      ringColor: "rgba(148, 112, 21, 0.32)",
      tagline: "Yayla Sütünden",
      animClass: "pekefe-medallion-pop",
      renderSvg: (s, accent) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Top Wedge Face */}
          <path
            d="M8.5 19.5L25 10C30.8 11.7 34.4 15.2 35.5 19.5H8.5Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Front Cheese Block */}
          <path
            d="M8.5 19.5H35.5V31C35.5 32.1046 34.6046 33 33.5 33H10.5C9.39543 33 8.5 32.1046 8.5 31V19.5Z"
            stroke={s}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          {/* Artisan Holes */}
          <circle cx="16" cy="26.5" r="2.5" fill={accent} stroke={s} strokeWidth="1.65" className="pekefe-svg-primary" />
          <circle cx="27" cy="25.2" r="3" fill={accent} stroke={s} strokeWidth="1.65" className="pekefe-svg-primary" />
          <circle cx="22" cy="29.5" r="1.2" fill={s} opacity="0.7" />
        </svg>
      ),
    };
  }

  // 6. Bal & Polen (Yüksek Rakım Karakovan & Petek Balı)
  if (name.includes("bal") || name.includes("polen")) {
    return {
      bgGradient: "radial-gradient(circle at 32% 26%, #FFFDF6 0%, #FCE9CE 100%)",
      activeGradient: "linear-gradient(145deg, #C46F10 0%, #8A4A06 100%)",
      borderColor: "rgba(182, 100, 14, 0.20)",
      stroke: "#B05F0A",
      accentFill: "rgba(232, 152, 36, 0.26)",
      activeAccentFill: "rgba(255, 224, 155, 0.36)",
      ringColor: "rgba(182, 100, 14, 0.34)",
      tagline: "Yüksek Rakım Balı",
      animClass: "pekefe-medallion-pekmez",
      renderSvg: (s, accent) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Jar Cap */}
          <rect x="13.5" y="8" width="17" height="4.5" rx="2" fill={accent} stroke={s} strokeWidth="1.75" />
          {/* Jar Body */}
          <rect x="11.5" y="12.5" width="21" height="23" rx="4.5" stroke={s} strokeWidth="1.75" />
          {/* Honeycomb Emblem */}
          <path
            d="M22 18L26.8 20.8V26.4L22 29.2L17.2 26.4V20.8L22 18Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.75"
            strokeLinejoin="round"
            className="pekefe-svg-drop"
          />
          <circle cx="22" cy="23.6" r="1.5" fill={s} opacity="0.75" />
        </svg>
      ),
    };
  }

  // 7. Et Ürünleri / Kavurma
  if (name.includes("et ") || name.startsWith("et") || name.includes("kavurma") || name.includes("sucuk")) {
    return {
      bgGradient: "radial-gradient(circle at 32% 26%, #FFFBFB 0%, #F7DFDD 100%)",
      activeGradient: "linear-gradient(145deg, #A82C2C 0%, #731818 100%)",
      borderColor: "rgba(155, 38, 38, 0.18)",
      stroke: "#9B2626",
      accentFill: "rgba(185, 56, 56, 0.22)",
      activeAccentFill: "rgba(255, 212, 175, 0.30)",
      ringColor: "rgba(155, 38, 38, 0.30)",
      tagline: "Geleneksel Kavurma",
      animClass: "pekefe-medallion-pestil",
      renderSvg: (s, accent) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <path
            d="M13 13.5C13 11 15.5 9.5 18 10C20.2 10.5 21.5 12.4 21.5 14.5C21.5 20.2 24.5 23.5 29.5 26C32 27.2 33 29.5 31.8 32C30.6 34.4 27.3 35 24.5 33.5C17 29.5 13 22.8 13 13.5Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.75"
            strokeLinejoin="round"
            className="pekefe-svg-primary"
          />
          <path d="M22 18L26.5 14.5M24.5 22.5L29.5 19.5" stroke={s} strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  // 8. Doğal Yöresel Ürünler (Coğrafi İşaretli İspir Şeker Fasulyesi & Yayla Yaprağı)
  if (name.includes("yöresel") || name.includes("yoresel") || name.includes("fasulye") || name.includes("bakliyat")) {
    return {
      bgGradient: "radial-gradient(circle at 32% 26%, #FBFCF8 0%, #E6EEDB 100%)",
      activeGradient: "linear-gradient(145deg, #52732B 0%, #364E1B 100%)",
      borderColor: "rgba(75, 104, 40, 0.18)",
      stroke: "#466323",
      accentFill: "rgba(96, 134, 52, 0.22)",
      activeAccentFill: "rgba(222, 240, 188, 0.30)",
      ringColor: "rgba(75, 104, 40, 0.30)",
      tagline: "İspir Mahsulleri",
      animClass: "pekefe-medallion-kome",
      renderSvg: (s, accent) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          {/* Primary Ispir Sugar Bean Silhouette */}
          <path
            d="M19.5 12.5C14.8 12.5 11.5 16.5 11.5 22C11.5 28 15 32.5 20.2 32.5C24.5 32.5 26.8 29.5 26.5 26.2C26.3 24.1 24.4 23.2 24.4 21.5C24.4 19.8 26.2 18.8 26.2 16.8C26.2 14.2 23.2 12.5 19.5 12.5Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.75"
            strokeLinejoin="round"
            className="pekefe-svg-primary"
          />
          {/* Bean Eye Accent */}
          <path d="M21 20.5C20.2 21.3 20.2 22.8 21 23.6" stroke={s} strokeWidth="1.6" strokeLinecap="round" />
          {/* Fresh Highland Leaf */}
          <path
            d="M27.5 22C31.5 21.5 34 18 33.8 13.5C29.5 13.8 26.5 16.8 27.5 22Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.65"
            strokeLinejoin="round"
            className="pekefe-svg-pendulum"
          />
        </svg>
      ),
    };
  }

  // 9. Varsayılan (İspir Lezzetleri — Altın Yayla Başağı & Aromatik Kiler)
  return {
    bgGradient: "radial-gradient(circle at 32% 26%, #FFFDF9 0%, #F1E8DB 100%)",
    activeGradient: "linear-gradient(145deg, #86651D 0%, #5B430E 100%)",
    borderColor: "rgba(119, 90, 25, 0.18)",
    stroke: "#775A19",
    accentFill: "rgba(168, 132, 48, 0.24)",
    activeAccentFill: "rgba(254, 218, 148, 0.32)",
    ringColor: "rgba(119, 90, 25, 0.30)",
    tagline: "Çoruh Vadisi Kileri",
    animClass: "pekefe-medallion-kome",
    renderSvg: (s, accent) => (
      <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
        <g className="pekefe-svg-pendulum">
          <path d="M22 35V11" stroke={s} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M22 17C17.2 17 14.5 14 14.5 11.2C18 11.2 21 13.2 22 17Z" fill={accent} stroke={s} strokeWidth="1.65" strokeLinejoin="round" />
          <path d="M22 17C26.8 17 29.5 14 29.5 11.2C26 11.2 23 13.2 22 17Z" fill={accent} stroke={s} strokeWidth="1.65" strokeLinejoin="round" />
          <path d="M22 25C16.8 25 13.8 21.8 13.8 18.8C17.6 18.8 20.8 21 22 25Z" fill={accent} stroke={s} strokeWidth="1.65" strokeLinejoin="round" />
          <path d="M22 25C27.2 25 30.2 21.8 30.2 18.8C26.4 18.8 23.2 21 22 25Z" fill={accent} stroke={s} strokeWidth="1.65" strokeLinejoin="round" />
          <circle cx="22" cy="9.5" r="1.4" fill={s} />
        </g>
      </svg>
    ),
  };
}

function getShortLabel(name: string): string {
  const n = name.trim();
  if (n === "Tümü") return "Tüm Ürünler";
  if (n === "Doğal Yöresel Ürünler") return "Yöresel Ürünler";
  if (n === "Diğer İspir Lezzetleri") return "İspir Lezzetleri";
  return n;
}

export function CategoryMedallionStrip({
  categories,
  activeCategory,
  onSelect,
  fadeFromClass = "from-[#FDFBF7] via-[#FDFBF7]/75",
}: CategoryMedallionStripProps) {
  if (!categories || categories.length <= 1) return null;

  return (
    <div className="relative">
      <div
        className="flex items-start justify-start md:justify-center gap-3.5 sm:gap-5 md:gap-7 overflow-x-auto pb-2 pt-1.5 px-1 pr-8 md:pr-1 no-scrollbar snap-x snap-mandatory"
        role="tablist"
        aria-label="Hızlı Kategori Seçimi"
      >
      {categories.map((cat) => {
        const isActive = activeCategory === cat.name;
        const theme = getCategoryTheme(cat.name);
        const iconStroke = isActive ? "#FFFDF8" : theme.stroke;
        const iconAccent = isActive ? theme.activeAccentFill : theme.accentFill;

        return (
          <button
            key={cat.name}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(cat.name)}
            className={`group relative snap-start shrink-0 flex flex-col items-center gap-2 w-[82px] sm:w-[94px] md:w-[104px] focus:outline-none cursor-pointer ${theme.animClass} ${
              isActive ? "is-active" : ""
            }`}
          >
            {/* Bespoke Artisanal Seal Medallion */}
            <div
              className={`relative w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] rounded-full flex items-center justify-center transition-all duration-300 ease-out group-hover:-translate-y-1.5 group-active:scale-95 ${
                isActive
                  ? "shadow-[0_10px_24px_rgba(97,0,0,0.18)]"
                  : "shadow-[0_3px_12px_rgba(97,0,0,0.05)] group-hover:shadow-[0_10px_22px_rgba(97,0,0,0.12)]"
              }`}
              style={{
                background: isActive ? theme.activeGradient : theme.bgGradient,
                border: isActive ? "1.5px solid rgba(254, 212, 136, 0.55)" : `1px solid ${theme.borderColor}`,
                boxShadow: isActive ? `0 0 0 3px #FDFBF7, 0 0 0 4.5px ${theme.ringColor}, 0 10px 24px rgba(97,0,0,0.16)` : undefined,
              }}
            >
              {/* Inner Craft Hairline Ring */}
              <span
                className={`pointer-events-none absolute inset-[4px] rounded-full border transition-opacity duration-300 ${
                  isActive
                    ? "border-[#FED488]/35 opacity-100"
                    : "border-white/70 opacity-75 group-hover:opacity-100"
                }`}
              />

              {/* One-shot Specular Light Sheen on Hover */}
              <span className="pointer-events-none absolute inset-0 rounded-full overflow-hidden">
                <span className="pekefe-medallion-sheen" />
              </span>

              {/* Duotone Bespoke SVG */}
              <div className="relative z-10 pekefe-svg-wrap transition-transform duration-300 ease-out">
                {theme.renderSvg(iconStroke, iconAccent, isActive)}
              </div>

              {/* Refined Count Pill */}
              <span
                className={`absolute -top-0.5 -right-0.5 z-20 min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-extrabold leading-none flex items-center justify-center transition-all duration-300 ${
                  isActive
                    ? "bg-[#FED488] text-[#4E050E] shadow-xs scale-105"
                    : "bg-white/95 text-on-surface-variant border border-outline-variant/20 shadow-[0_1px_4px_rgba(0,0,0,0.06)] group-hover:bg-primary group-hover:text-white group-hover:border-primary"
                }`}
              >
                {cat.count}
              </span>
            </div>

            {/* Category Title + Micro Tagline */}
            <div className="flex flex-col items-center gap-0.5">
              <span
                className={`text-[11px] sm:text-xs leading-tight text-center font-bold transition-colors line-clamp-2 ${
                  isActive
                    ? "text-primary"
                    : "text-on-surface group-hover:text-primary"
                }`}
              >
                {getShortLabel(cat.name)}
              </span>

              {/* Subtle Artisanal Micro-Tagline (visible on active or desktop hover) */}
              <span
                className={`hidden sm:block text-[9.5px] font-semibold tracking-wide transition-all duration-300 text-center leading-tight ${
                  isActive
                    ? "text-secondary opacity-100 translate-y-0"
                    : "text-secondary/80 opacity-0 -translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0"
                }`}
              >
                {theme.tagline}
              </span>

              {/* Active Golden Dot Indicator */}
              <span
                className={`w-1.5 h-1.5 rounded-full bg-secondary transition-all duration-300 ${
                  isActive ? "opacity-100 scale-100 mt-0.5" : "opacity-0 scale-0"
                }`}
              />
            </div>
          </button>
        );
      })}
      </div>
      {/* Mobile subtle right-edge fade indicating horizontal scroll */}
      <div
        aria-hidden="true"
        className={`pointer-events-none md:hidden absolute right-0 top-0 bottom-0 w-9 bg-gradient-to-l ${fadeFromClass} to-transparent z-20`}
      />
    </div>
  );
}
