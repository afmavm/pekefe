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
}

interface IconTheme {
  bg: string;
  activeBg: string;
  stroke: string;
  ring: string;
  animClass: string;
  renderSvg: (stroke: string) => React.ReactNode;
}

function getCategoryTheme(rawName: string): IconTheme {
  const name = rawName.toLocaleLowerCase("tr-TR");

  // 1. Tümü (Tüm Ürünler — Hasat Sepeti / Koleksiyon)
  if (name === "tümü" || name === "tumu") {
    return {
      bg: "#F6EFE6",
      activeBg: "#610000",
      stroke: "#610000",
      ring: "ring-[#610000]/25",
      animClass: "pekefe-icon-pop",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <rect x="6" y="6" width="10" height="10" rx="3" stroke={s} strokeWidth="2" />
          <rect x="20" y="6" width="10" height="10" rx="3" stroke={s} strokeWidth="2" />
          <rect x="6" y="20" width="10" height="10" rx="3" stroke={s} strokeWidth="2" />
          <circle cx="25" cy="25" r="5" stroke={s} strokeWidth="2" className="pekefe-svg-part" />
        </svg>
      ),
    };
  }

  // 2. Pekmez Çeşitleri (Güneşte Yoğunlaşan Dut Gün Pekmezi Kavanozu + Damla)
  if (name.includes("pekmez")) {
    return {
      bg: "#FBF0DF",
      activeBg: "#9A4E10",
      stroke: "#9A4E10",
      ring: "ring-[#9A4E10]/25",
      animClass: "pekefe-icon-drop",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <rect x="11" y="6" width="14" height="4" rx="1.5" stroke={s} strokeWidth="2" />
          <path
            d="M12 10H24L26 14.5V27C26 28.6569 24.6569 30 23 30H13C11.3431 30 10 28.6569 10 27V14.5L12 10Z"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M18 15.5C18 15.5 14.5 19.8 14.5 22.3C14.5 24.233 16.067 25.8 18 25.8C19.933 25.8 21.5 24.233 21.5 22.3C21.5 19.8 18 15.5 18 15.5Z"
            stroke={s}
            strokeWidth="1.9"
            strokeLinejoin="round"
            className="pekefe-svg-part"
          />
        </svg>
      ),
    };
  }

  // 3. Pestil Çeşitleri (Keten Sergide Kurutulmuş Katlı/Rulo Pestil)
  if (name.includes("pestil")) {
    return {
      bg: "#F6EDE0",
      activeBg: "#8E5B12",
      stroke: "#8E5B12",
      ring: "ring-[#8E5B12]/25",
      animClass: "pekefe-icon-tilt",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <ellipse cx="11.5" cy="18" rx="4.5" ry="9" stroke={s} strokeWidth="2" />
          <ellipse cx="11.5" cy="18" rx="1.7" ry="4" stroke={s} strokeWidth="1.7" className="pekefe-svg-part" />
          <path
            d="M11.5 9H25.5C27.9853 9 30 13.0294 30 18C30 22.9706 27.9853 27 25.5 27H11.5"
            stroke={s}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M18 14H26M19 22H26" stroke={s} strokeWidth="1.7" strokeLinecap="round" opacity="0.7" />
        </svg>
      ),
    };
  }

  // 4. Köme Çeşitleri (İpe Dizili Cevizli İspir Kömesi — Hafif Salınım)
  if (name.includes("köme") || name.includes("kome")) {
    return {
      bg: "#F8E8EA",
      activeBg: "#8B1D2C",
      stroke: "#8B1D2C",
      ring: "ring-[#8B1D2C]/25",
      animClass: "pekefe-icon-sway",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path d="M18 5V9" stroke={s} strokeWidth="2" strokeLinecap="round" />
          <path
            d="M18 9C15.5 9 14 10.6 14 12.6C14 14.3 15.2 15.6 15.2 17.5C15.2 19.4 13.8 20.6 13.8 22.8C13.8 25.4 15.6 27.8 18 29.5C20.4 27.8 22.2 25.4 22.2 22.8C22.2 20.6 20.8 19.4 20.8 17.5C20.8 15.6 22 14.3 22 12.6C22 10.6 20.5 9 18 9Z"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
            className="pekefe-svg-part"
          />
          <path d="M16 14.5H20M16 20.5H20" stroke={s} strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
          <path d="M18 29.5V31.5" stroke={s} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  // 5. Süt Ürünleri / Peynir / Tereyağı / Kaymak
  if (
    name.includes("süt") ||
    name.includes("sut") ||
    name.includes("peynir") ||
    name.includes("tereya") ||
    name.includes("kaymak")
  ) {
    return {
      bg: "#F6F0DC",
      activeBg: "#947015",
      stroke: "#947015",
      ring: "ring-[#947015]/25",
      animClass: "pekefe-icon-pop",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path
            d="M6.5 16.5L20.5 8.5C25.2 10 28.5 13 29.5 16.5H6.5Z"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M6.5 16.5H29.5V26.5C29.5 27.3284 28.8284 28 28 28H8C7.17157 28 6.5 27.3284 6.5 26.5V16.5Z"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="13" cy="22.5" r="2" stroke={s} strokeWidth="1.8" className="pekefe-svg-part" />
          <circle cx="22.5" cy="21.5" r="2.4" stroke={s} strokeWidth="1.8" className="pekefe-svg-part" />
        </svg>
      ),
    };
  }

  // 6. Bal & Polen
  if (name.includes("bal") || name.includes("polen")) {
    return {
      bg: "#FBEEDB",
      activeBg: "#B6640E",
      stroke: "#B6640E",
      ring: "ring-[#B6640E]/25",
      animClass: "pekefe-icon-drop",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <rect x="11" y="6.5" width="14" height="4" rx="1.5" stroke={s} strokeWidth="2" />
          <rect x="9.5" y="10.5" width="17" height="19" rx="3.5" stroke={s} strokeWidth="2" />
          <path
            d="M18 15L22 17.3V21.9L18 24.2L14 21.9V17.3L18 15Z"
            stroke={s}
            strokeWidth="1.9"
            strokeLinejoin="round"
            className="pekefe-svg-part"
          />
        </svg>
      ),
    };
  }

  // 7. Et Ürünleri / Kavurma
  if (name.includes("et ") || name.startsWith("et") || name.includes("kavurma") || name.includes("sucuk")) {
    return {
      bg: "#F8E5E4",
      activeBg: "#9B2626",
      stroke: "#9B2626",
      ring: "ring-[#9B2626]/25",
      animClass: "pekefe-icon-tilt",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path
            d="M11 11.5C11 9.5 13 8 15.2 8.5C17 8.9 18 10.5 18 12.2C18 16.8 20.5 19.5 24.5 21.5C26.5 22.5 27.5 24.5 26.5 26.5C25.5 28.5 22.8 29 20.5 27.8C14.2 24.5 11 19 11 11.5Z"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
            className="pekefe-svg-part"
          />
          <path d="M18.5 15L22 12M20.5 18.5L24.5 16" stroke={s} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  // 8. Doğal Yöresel Ürünler / İspir Fasulyesi / Bakliyat
  if (name.includes("yöresel") || name.includes("yoresel") || name.includes("fasulye") || name.includes("bakliyat")) {
    return {
      bg: "#EDF2E6",
      activeBg: "#4B6828",
      stroke: "#4B6828",
      ring: "ring-[#4B6828]/25",
      animClass: "pekefe-icon-sway",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path
            d="M25.5 10.5C20.5 8.5 13.5 11 10.5 17C8.2 21.5 9.5 26.8 14 28C18.8 29.3 25 25.5 27 19.5C28.2 15.8 28 11.5 25.5 10.5Z"
            stroke={s}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M11 25C14.5 21 18.5 17.5 24.5 14"
            stroke={s}
            strokeWidth="1.9"
            strokeLinecap="round"
            className="pekefe-svg-part"
          />
          <path d="M16.5 18.5V14.5M20 20.5H23.5" stroke={s} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  // 9. Kuruyemiş / Ceviz / Kuru Meyve
  if (name.includes("ceviz") || name.includes("kuru") || name.includes("fındık") || name.includes("kayısı")) {
    return {
      bg: "#F5EAE0",
      activeBg: "#855225",
      stroke: "#855225",
      ring: "ring-[#855225]/25",
      animClass: "pekefe-icon-pop",
      renderSvg: (s) => (
        <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
          <path
            d="M18 8C12.8 8 9 12.2 9 18C9 23.8 12.8 28 18 28C23.2 28 27 23.8 27 18C27 12.2 23.2 8 18 8Z"
            stroke={s}
            strokeWidth="2"
          />
          <path d="M18 8V28" stroke={s} strokeWidth="1.8" />
          <path
            d="M13.5 14.5C15 15.5 15 17.5 13.5 18.5M22.5 14.5C21 15.5 21 17.5 22.5 18.5"
            stroke={s}
            strokeWidth="1.8"
            strokeLinecap="round"
            className="pekefe-svg-part"
          />
        </svg>
      ),
    };
  }

  // 10. Varsayılan (Diğer İspir Lezzetleri / Un / Baharat — Başak & Yaprak)
  return {
    bg: "#F3ECE3",
    activeBg: "#775A19",
    stroke: "#775A19",
    ring: "ring-[#775A19]/25",
    animClass: "pekefe-icon-sway",
    renderSvg: (s) => (
      <svg viewBox="0 0 36 36" fill="none" className="w-7 h-7 sm:w-8 sm:h-8" aria-hidden="true">
        <path d="M18 29V9" stroke={s} strokeWidth="2" strokeLinecap="round" />
        <path
          d="M18 14C14 14 12 11.5 12 9.5C14.8 9.5 17.2 11 18 14Z"
          stroke={s}
          strokeWidth="1.8"
          strokeLinejoin="round"
          className="pekefe-svg-part"
        />
        <path
          d="M18 14C22 14 24 11.5 24 9.5C21.2 9.5 18.8 11 18 14Z"
          stroke={s}
          strokeWidth="1.8"
          strokeLinejoin="round"
          className="pekefe-svg-part"
        />
        <path
          d="M18 21C13.8 21 11.5 18.5 11.5 16.2C14.5 16.2 17.2 17.8 18 21Z"
          stroke={s}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M18 21C22.2 21 24.5 18.5 24.5 16.2C21.5 16.2 18.8 17.8 18 21Z"
          stroke={s}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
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
}: CategoryMedallionStripProps) {
  if (!categories || categories.length <= 1) return null;

  return (
    <div
      className="flex items-start justify-start md:justify-center gap-3 sm:gap-5 md:gap-7 overflow-x-auto pb-1.5 pt-1 px-1 no-scrollbar snap-x snap-mandatory"
      role="tablist"
      aria-label="Hızlı Kategori Seçimi"
    >
      {categories.map((cat) => {
        const isActive = activeCategory === cat.name;
        const theme = getCategoryTheme(cat.name);
        const iconStroke = isActive ? "#FFFFFF" : theme.stroke;

        return (
          <button
            key={cat.name}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(cat.name)}
            className={`group snap-start shrink-0 flex flex-col items-center gap-2 w-[76px] sm:w-[88px] md:w-[96px] focus:outline-none cursor-pointer ${theme.animClass} ${
              isActive ? "is-active" : ""
            }`}
          >
            {/* Pastel Circular Medallion */}
            <div
              className={`relative w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] rounded-full flex items-center justify-center transition-all duration-300 ease-out group-hover:-translate-y-1 group-active:scale-95 ${
                isActive
                  ? `shadow-md ring-2 ring-offset-2 ring-offset-[#FDFBF7] ${theme.ring}`
                  : "shadow-[0_2px_10px_rgba(97,0,0,0.04)] group-hover:shadow-[0_6px_16px_rgba(97,0,0,0.10)]"
              }`}
              style={{
                backgroundColor: isActive ? theme.activeBg : theme.bg,
              }}
            >
              <div className="pekefe-svg-wrap transition-transform duration-300 ease-out">
                {theme.renderSvg(iconStroke)}
              </div>

              {/* Count Badge */}
              <span
                className={`absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center border transition-colors ${
                  isActive
                    ? "bg-[#FDFBF7] text-primary border-primary/25 shadow-xs"
                    : "bg-white text-on-surface-variant border-outline-variant/20 group-hover:border-primary/30 group-hover:text-primary"
                }`}
              >
                {cat.count}
              </span>
            </div>

            {/* Category Title */}
            <span
              className={`text-[11px] sm:text-xs leading-tight text-center font-bold transition-colors line-clamp-2 ${
                isActive
                  ? "text-primary"
                  : "text-on-surface group-hover:text-primary"
              }`}
            >
              {getShortLabel(cat.name)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
