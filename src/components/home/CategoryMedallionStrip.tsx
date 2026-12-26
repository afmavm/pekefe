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
  ringBgHex?: string;
}

interface IconTheme {
  stroke: string;
  accentFill: string;
  tagline: string;
  animClass: string;
  renderSvg: (stroke: string, accent: string, isActive: boolean, gradId: string) => React.ReactNode;
}

function getCategoryTheme(rawName: string): IconTheme {
  const name = rawName.toLocaleLowerCase("tr-TR");

  // 1. Tümü (Tüm Ürünler — İspir Kiler 2x2 Zanaat Vitrini & Pirinç Mühür)
  if (name === "tümü" || name === "tumu") {
    return {
      stroke: "#6B1D2F",
      accentFill: "rgba(197, 139, 50, 0.24)",
      tagline: "Tüm İspir Seçkisi",
      animClass: "pekefe-medallion-seal",
      renderSvg: (s, accent, isActive, gradId) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
              <stop offset="100%" stopColor={isActive ? "#C9892B" : "#9E6316"} />
            </linearGradient>
          </defs>
          <circle cx="22" cy="22" r="17" stroke={`url(#${gradId})`} strokeWidth="1.25" strokeDasharray="2.2 2.4" opacity="0.65" className="pekefe-svg-ring" />
          {/* 2x2 Artisan Pantry Curated Tiles */}
          <g className="pekefe-svg-primary">
            <rect x="11.2" y="11.2" width="8.6" height="8.6" rx="2.6" fill={`url(#${gradId})`} fillOpacity={isActive ? "0.9" : "0.65"} stroke={s} strokeWidth="1.55" />
            <rect x="24.2" y="11.2" width="8.6" height="8.6" rx="2.6" fill={accent} stroke={s} strokeWidth="1.55" />
            <rect x="11.2" y="24.2" width="8.6" height="8.6" rx="2.6" fill={accent} stroke={s} strokeWidth="1.55" />
            <rect x="24.2" y="24.2" width="8.6" height="8.6" rx="2.6" fill={`url(#${gradId})`} fillOpacity={isActive ? "0.9" : "0.65"} stroke={s} strokeWidth="1.55" />
          </g>
          {/* Central Heritage Seal */}
          <circle cx="22" cy="22" r="3.4" fill={`url(#${gradId})`} stroke={s} strokeWidth="1.5" />
          <circle cx="22" cy="22" r="1.2" fill={isActive ? "#6B1D2F" : "#FFFDF8"} />
        </svg>
      ),
    };
  }

  // 2. Pekmez Çeşitleri (İspir Dut & Karadut Özü — Güneş Kehribarı Cam Kavanoz)
  if (name.includes("pekmez")) {
    return {
      stroke: "#6B1D2F",
      accentFill: "rgba(197, 139, 50, 0.24)",
      tagline: "İlave Şekersiz Özüt",
      animClass: "pekefe-medallion-pekmez",
      renderSvg: (s, accent, isActive, gradId) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
              <stop offset="100%" stopColor={isActive ? "#C9892B" : "#A66314"} />
            </linearGradient>
          </defs>
          {/* Rising Ispir Sun Rays */}
          <g className="pekefe-svg-sun">
            <path d="M22 4V6.8M14.5 6.4L16.3 8.3M29.5 6.4L27.7 8.3" stroke={`url(#${gradId})`} strokeWidth="1.7" strokeLinecap="round" />
          </g>
          {/* Ribbed Brass Cap */}
          <rect x="14.5" y="10.2" width="15" height="3.8" rx="1.5" fill={`url(#${gradId})`} stroke={s} strokeWidth="1.55" />
          {/* Beveled Apothecary Jar */}
          <path
            d="M15.8 14H28.2L31.4 18.8V32.2C31.4 34.1 29.8 35.7 27.9 35.7H16.1C14.2 35.7 12.6 34.1 12.6 32.2V18.8L15.8 14Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Rich Amber Molasses Wave Fill */}
          <path
            d="M13.5 24.5C16.2 23.1 19.2 25.8 22 24.5C24.8 23.2 27.8 25.6 30.5 24.5V32.2C30.5 33.6 29.3 34.8 27.9 34.8H16.1C14.7 34.8 13.5 33.6 13.5 32.2V24.5Z"
            fill={`url(#${gradId})`}
            opacity={isActive ? "0.88" : "0.75"}
          />
          {/* Specular Jar Gloss */}
          <path d="M15.8 19.5V29.5" stroke="#FFFDF8" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
          {/* Sculpted Amber Drop */}
          <path
            d="M22 17.8C22 17.8 18.4 22.3 18.4 25C18.4 27 20 28.6 22 28.6C24 28.6 25.6 27 25.6 25C25.6 22.3 22 17.8 22 17.8Z"
            fill={isActive ? "#6B1D2F" : "#FFFDF8"}
            fillOpacity="0.9"
            stroke={s}
            strokeWidth="1.5"
            strokeLinejoin="round"
            className="pekefe-svg-drop"
          />
        </svg>
      ),
    };
  }

  // 3. Pestil Çeşitleri (Keten Sergide Kurutulmuş Yaprak & Sarma İspir Dut Pestili)
  if (name.includes("pestil")) {
    return {
      stroke: "#6B1D2F",
      accentFill: "rgba(197, 139, 50, 0.22)",
      tagline: "Doğal Güneş Kurusu",
      animClass: "pekefe-medallion-pestil",
      renderSvg: (s, accent, isActive, gradId) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
              <stop offset="100%" stopColor={isActive ? "#C9892B" : "#9E6316"} />
            </linearGradient>
          </defs>
          {/* Back Leaf Pestil Sheet Arch */}
          <path
            d="M9.5 24V13.8C9.5 11.4 11.4 9.5 13.8 9.5H31.5C33.4 9.5 35 11.1 35 13V22.5C35 24.4 33.4 26 31.5 26H16"
            fill={accent}
            stroke={s}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M14.5 14H30" stroke="#FFFDF8" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
          {/* Foreground Sarma Pestil Roll */}
          <path
            d="M14.2 19.5H30.2C33 19.5 35.2 22.8 35.2 26.8C35.2 30.8 33 34 30.2 34H14.2"
            fill={`url(#${gradId})`}
            fillOpacity={isActive ? "0.85" : "0.72"}
            stroke={s}
            strokeWidth="1.65"
            strokeLinecap="round"
            className="pekefe-svg-primary"
          />
          {/* Cut Roll End Showing Spiral */}
          <ellipse cx="14.2" cy="26.8" rx="5.2" ry="7.2" fill={isActive ? "#5A1223" : "#FFFDF8"} stroke={s} strokeWidth="1.65" />
          <path
            d="M14.2 22.2C15.9 22.2 17 24.2 17 26.8C17 29.4 15.9 31.3 14.2 31.3C12.7 31.3 11.8 29.6 11.8 27.4C11.8 25.5 12.7 24.2 14 24.2C14.8 24.2 15.3 25.2 15.3 26.6C15.3 27.7 14.8 28.6 14.1 28.6"
            stroke={s}
            strokeWidth="1.5"
            strokeLinecap="round"
            className="pekefe-svg-spiral"
          />
        </svg>
      ),
    };
  }

  // 4. Köme Çeşitleri (İpe Dizili Gerçek İspir Cevizli Kömesi)
  if (name.includes("köme") || name.includes("kome")) {
    return {
      stroke: "#6B1D2F",
      accentFill: "rgba(197, 139, 50, 0.24)",
      tagline: "İpe Dizili Yerli Ceviz",
      animClass: "pekefe-medallion-kome",
      renderSvg: (s, accent, isActive, gradId) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
              <stop offset="100%" stopColor={isActive ? "#C9892B" : "#9E6316"} />
            </linearGradient>
          </defs>
          {/* Twined Hemp Loop */}
          <path d="M22 5.2C20.2 5.2 19 6.4 19 7.8C19 9.1 20.2 10 22 10C23.8 10 25 9.1 25 7.8" stroke={`url(#${gradId})`} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M22 10V12" stroke={s} strokeWidth="1.65" strokeLinecap="round" />
          {/* Sculpted 3-Walnut Stranded Köme */}
          <g className="pekefe-svg-pendulum">
            <path
              d="M22 12C18.4 12 16.4 14 16.4 16.5C16.4 18.4 17.8 19.8 17.8 22C17.8 24.2 16.2 25.6 16.2 28C16.2 31.2 18.7 34 22 35.8C25.3 34 27.8 31.2 27.8 28C27.8 25.6 26.2 24.2 26.2 22C26.2 19.8 27.6 18.4 27.6 16.5C27.6 14 25.6 12 22 12Z"
              fill={`url(#${gradId})`}
              fillOpacity={isActive ? "0.86" : "0.72"}
              stroke={s}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            {/* Specular Highlight & Walnut Ridges */}
            <path d="M19.2 16.5C19.2 15.2 20.3 14.3 21.5 14.2" stroke="#FFFDF8" strokeWidth="1.35" strokeLinecap="round" opacity="0.7" />
            <path d="M19.4 18.2H24.6M19.3 23.6H24.7M19.6 29.2H24.4" stroke={s} strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
            <path d="M22 35.8V38.5" stroke={s} strokeWidth="1.65" strokeLinecap="round" />
          </g>
        </svg>
      ),
    };
  }

  // 5. Süt Ürünleri (İspir Horis / Peynir Helvası & Kuru Kaymak Sahanı — Product Truth Uyumlu!)
  if (
    name.includes("süt") ||
    name.includes("sut") ||
    name.includes("peynir") ||
    name.includes("tereya") ||
    name.includes("kaymak")
  ) {
    return {
      stroke: "#6B1D2F",
      accentFill: "rgba(197, 139, 50, 0.22)",
      tagline: "Yayla Sütü & Horis",
      animClass: "pekefe-medallion-pop",
      renderSvg: (s, accent, isActive, gradId) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
              <stop offset="100%" stopColor={isActive ? "#C9892B" : "#9E6316"} />
            </linearGradient>
          </defs>
          {/* Warmth Steam Wisps for Warm Horis Serving */}
          <path d="M17.5 11.2C17 9.5 18.5 8.5 18 6.8M22 10.2C21.5 8.5 23 7.3 22.5 5.5M26.5 11.2C26 9.5 27.5 8.5 27 6.8" stroke={`url(#${gradId})`} strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
          {/* Creamy Swirled Kaymak / Horis Mound */}
          <path
            d="M10.5 22.5C11.4 17 16 14 22 14C28 14 32.6 17 33.5 22.5"
            fill={accent}
            stroke={s}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path d="M15.2 19.6C18.5 17.5 25.5 17.5 28.8 19.6" stroke={s} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          <path d="M18.2 17C20.5 15.8 23.5 15.8 25.8 17" stroke="#FFFDF8" strokeWidth="1.35" strokeLinecap="round" opacity="0.75" />
          {/* Artisanal Sahan / Pedestal Bowl */}
          <path
            d="M7.5 22.5H36.5C35.8 28.8 30.2 33.2 22 33.2C13.8 33.2 8.2 28.8 7.5 22.5Z"
            fill={`url(#${gradId})`}
            fillOpacity={isActive ? "0.86" : "0.7"}
            stroke={s}
            strokeWidth="1.65"
            strokeLinejoin="round"
            className="pekefe-svg-primary"
          />
          <path d="M14.5 36.2H29.5" stroke={s} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  // 6. Bal & Polen (Yüksek Rakım Petek Triad & Altın Damla)
  if (name.includes("bal") || name.includes("polen")) {
    return {
      stroke: "#6B1D2F",
      accentFill: "rgba(197, 139, 50, 0.24)",
      tagline: "Yüksek Rakım Balı",
      animClass: "pekefe-medallion-pekmez",
      renderSvg: (s, accent, isActive, gradId) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
              <stop offset="100%" stopColor={isActive ? "#C9892B" : "#9E6316"} />
            </linearGradient>
          </defs>
          {/* Top Golden Comb Cell */}
          <path d="M22 7.5L28.5 11.2V18.8L22 22.5L15.5 18.8V11.2L22 7.5Z" fill={`url(#${gradId})`} fillOpacity={isActive ? "0.9" : "0.78"} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
          {/* Left Comb Cell */}
          <path d="M15.5 18.8L22 22.5V30.1L15.5 33.8L9 30.1V22.5L15.5 18.8Z" fill={accent} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
          {/* Right Comb Cell */}
          <path d="M28.5 18.8L35 22.5V30.1L28.5 33.8L22 30.1V22.5L28.5 18.8Z" fill={accent} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
          {/* Inner Facet Highlight */}
          <path d="M22 10.5L25.8 12.7V17.3L22 19.5L18.2 17.3V12.7L22 10.5Z" stroke="#FFFDF8" strokeWidth="1.2" opacity="0.6" />
          {/* Hanging Nectar Drop */}
          <path
            d="M22 31.2C22 31.2 19.2 34.4 19.2 36.4C19.2 37.9 20.5 39.2 22 39.2C23.5 39.2 24.8 37.9 24.8 36.4C24.8 34.4 22 31.2 22 31.2Z"
            fill={`url(#${gradId})`}
            stroke={s}
            strokeWidth="1.5"
            className="pekefe-svg-drop"
          />
        </svg>
      ),
    };
  }

  // 7. Et Ürünleri / Kavurma
  if (name.includes("et ") || name.startsWith("et") || name.includes("kavurma") || name.includes("sucuk")) {
    return {
      stroke: "#6B1D2F",
      accentFill: "rgba(197, 139, 50, 0.22)",
      tagline: "Geleneksel Kavurma",
      animClass: "pekefe-medallion-pestil",
      renderSvg: (s, accent, isActive, gradId) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
              <stop offset="100%" stopColor={isActive ? "#C9892B" : "#9E6316"} />
            </linearGradient>
          </defs>
          <path
            d="M13 13.5C13 11 15.5 9.5 18 10C20.2 10.5 21.5 12.4 21.5 14.5C21.5 20.2 24.5 23.5 29.5 26C32 27.2 33 29.5 31.8 32C30.6 34.4 27.3 35 24.5 33.5C17 29.5 13 22.8 13 13.5Z"
            fill={`url(#${gradId})`}
            fillOpacity={isActive ? "0.8" : "0.65"}
            stroke={s}
            strokeWidth="1.65"
            strokeLinejoin="round"
            className="pekefe-svg-primary"
          />
          <path d="M22 18L26.5 14.5M24.5 22.5L29.5 19.5" stroke={s} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ),
    };
  }

  // 8. Doğal Yöresel Ürünler (Coğrafi İşaretli İspir Şeker Fasulyesi Çifti & Çoruh Yaprağı)
  if (name.includes("yöresel") || name.includes("yoresel") || name.includes("fasulye") || name.includes("bakliyat")) {
    return {
      stroke: "#6B1D2F",
      accentFill: "rgba(197, 139, 50, 0.22)",
      tagline: "Çoruh & Yayla Hasadı",
      animClass: "pekefe-medallion-kome",
      renderSvg: (s, accent, isActive, gradId) => (
        <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
              <stop offset="100%" stopColor={isActive ? "#C9892B" : "#9E6316"} />
            </linearGradient>
          </defs>
          {/* Paired Ispir Sugar Bean Silhouette */}
          <path
            d="M18.8 11.5C13.8 11.5 10.2 15.8 10.2 21.8C10.2 28.2 14 33.2 19.6 33.2C24.2 33.2 26.8 30 26.5 26.4C26.3 24.1 24.2 23.1 24.2 21.2C24.2 19.3 26.2 18.2 26.2 16C26.2 13.3 22.8 11.5 18.8 11.5Z"
            fill={`url(#${gradId})`}
            fillOpacity={isActive ? "0.85" : "0.68"}
            stroke={s}
            strokeWidth="1.65"
            strokeLinejoin="round"
            className="pekefe-svg-primary"
          />
          <path d="M14.5 17C13.5 18.5 13 20.5 13.2 22.5" stroke="#FFFDF8" strokeWidth="1.35" strokeLinecap="round" opacity="0.7" />
          <path d="M20.4 19.8C19.5 20.7 19.5 22.4 20.4 23.3" stroke={s} strokeWidth="1.55" strokeLinecap="round" />
          {/* Fresh Highland Leaf */}
          <path
            d="M27.2 22.8C32.2 22 35.2 17.8 34.8 12.2C29.6 12.6 25.8 16.5 27.2 22.8Z"
            fill={accent}
            stroke={s}
            strokeWidth="1.6"
            strokeLinejoin="round"
            className="pekefe-svg-pendulum"
          />
          <path d="M27.6 21.8L32.2 15.8" stroke={s} strokeWidth="1.35" strokeLinecap="round" opacity="0.75" />
        </svg>
      ),
    };
  }

  // 9. Varsayılan (İspir Lezzetleri — Dağ Reyhanı & Altın Yayla Başağı)
  return {
    stroke: "#6B1D2F",
    accentFill: "rgba(197, 139, 50, 0.22)",
    tagline: "Çoruh Vadisi Kileri",
    animClass: "pekefe-medallion-kome",
    renderSvg: (s, accent, isActive, gradId) => (
      <svg viewBox="0 0 44 44" fill="none" className="w-9 h-9 sm:w-10 sm:h-10" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isActive ? "#FFE6AA" : "#EAB865"} />
            <stop offset="100%" stopColor={isActive ? "#C9892B" : "#9E6316"} />
          </linearGradient>
        </defs>
        <g className="pekefe-svg-pendulum">
          <path d="M22 36V10" stroke={s} strokeWidth="1.75" strokeLinecap="round" />
          <path d="M22 17.5C17 17.5 14 14.3 14 11C17.8 11 20.8 13.3 22 17.5Z" fill={`url(#${gradId})`} fillOpacity={isActive ? "0.86" : "0.7"} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M22 17.5C27 17.5 30 14.3 30 11C26.2 11 23.2 13.3 22 17.5Z" fill={`url(#${gradId})`} fillOpacity={isActive ? "0.86" : "0.7"} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M22 26C16.2 26 12.8 22.4 12.8 19C17.1 19 20.5 21.5 22 26Z" fill={accent} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M22 26C27.8 26 31.2 22.4 31.2 19C26.9 19 23.5 21.5 22 26Z" fill={accent} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="22" cy="8.5" r="2.2" fill={`url(#${gradId})`} stroke={s} strokeWidth="1.4" />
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
  fadeFromClass = "from-[#F2EDE3] via-[#F2EDE3]/75",
  ringBgHex = "#F2EDE3",
}: CategoryMedallionStripProps) {
  const stripUid = React.useId().replace(/:/g, "");
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  if (!categories || categories.length <= 1) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % categories.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + categories.length) % categories.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = categories.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const target = categories[nextIdx];
      onSelect(target.name);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div className="relative">
      <div
        className="flex items-start justify-start md:justify-center gap-3 sm:gap-4 md:gap-6 overflow-x-auto pb-2 pt-1.5 px-1 pr-8 md:pr-1 no-scrollbar snap-x snap-mandatory"
        role="tablist"
        aria-label="Hızlı Kategori Seçimi"
      >
        {categories.map((cat, idx) => {
          const isActive = activeCategory === cat.name;
          const theme = getCategoryTheme(cat.name);
          const iconStroke = isActive ? "#FFFDF8" : theme.stroke;
          const iconAccent = isActive ? "rgba(255, 229, 168, 0.25)" : theme.accentFill;
          const gradId = `pekefe-med-${stripUid}-${idx}`;

          return (
            <button
              key={cat.name}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onSelect(cat.name)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`group relative snap-start shrink-0 flex flex-col items-center gap-2 w-[92px] sm:w-[104px] md:w-[116px] rounded-2xl py-1.5 px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B1D2F] cursor-pointer ${theme.animClass} ${
                isActive ? "is-active" : ""
              }`}
            >
              {/* Unified Linen & Heritage Burgundy Medallion */}
              <div
                className={`relative w-[64px] h-[64px] sm:w-[72px] sm:h-[72px] rounded-full flex items-center justify-center transition-all duration-300 ease-out group-hover:-translate-y-1 group-active:scale-95 ${
                  isActive
                    ? "shadow-[0_10px_26px_rgba(107,29,47,0.22)]"
                    : "shadow-[0_3px_12px_rgba(42,31,27,0.06)] group-hover:shadow-[0_8px_22px_rgba(107,29,47,0.12)]"
                }`}
                style={{
                  background: isActive
                    ? "radial-gradient(circle at 30% 25%, #842339 0%, #581122 58%, #3E0915 100%)"
                    : "radial-gradient(circle at 30% 25%, #FFFFFF 0%, #FBF5EA 62%, #EFE2CD 100%)",
                  border: isActive
                    ? "1.5px solid rgba(233, 193, 118, 0.65)"
                    : "1px solid rgba(197, 139, 50, 0.28)",
                  boxShadow: isActive
                    ? `0 0 0 3px ${ringBgHex}, 0 0 0 4.5px rgba(107, 29, 47, 0.36), 0 10px 24px rgba(107, 29, 47, 0.20)`
                    : "inset 0 1px 2px rgba(255,255,255,0.9), 0 3px 12px rgba(42,31,27,0.06)",
                }}
              >
                {/* Inner Craft Hairline Ring */}
                <span
                  className={`pointer-events-none absolute inset-[4px] rounded-full border transition-opacity duration-300 ${
                    isActive
                      ? "border-[#E9C176]/45 opacity-100"
                      : "border-[#C58B32]/22 opacity-85 group-hover:opacity-100 group-hover:border-[#C58B32]/40"
                  }`}
                />

                {/* Duotone Bespoke SVG */}
                <div className="relative z-10 pekefe-svg-wrap transition-transform duration-300 ease-out">
                  {theme.renderSvg(iconStroke, iconAccent, isActive, gradId)}
                </div>

                {/* Refined Count Pill */}
                <span
                  className={`absolute -top-0.5 -right-0.5 z-20 min-w-[22px] h-[22px] px-1.5 rounded-full text-[10.5px] font-sans font-bold tabular-nums leading-none flex items-center justify-center transition-all duration-250 ring-2 ${
                    isActive
                      ? "bg-[#E9C176] text-[#360C16] shadow-xs"
                      : "bg-[#FBF8F3] text-[#4A3B34] border border-[#8B5E3C]/22 group-hover:bg-[#6B1D2F] group-hover:text-white group-hover:border-[#6B1D2F]"
                  }`}
                  style={{ ["--tw-ring-color" as any]: ringBgHex }}
                >
                  {cat.count}
                </span>
              </div>

              {/* Category Title + Always-Readable Editorial Subtitle */}
              <div className="flex flex-col items-center gap-0.5 w-full px-0.5">
                <span
                  className={`text-[12px] sm:text-[12.5px] font-sans leading-tight text-center transition-colors line-clamp-2 ${
                    isActive
                      ? "text-[#6B1D2F] font-bold"
                      : "text-[#2A1F1B] font-semibold group-hover:text-[#6B1D2F]"
                  }`}
                >
                  {getShortLabel(cat.name)}
                </span>

                <span
                  className={`text-[10px] font-sans text-center leading-tight line-clamp-1 transition-colors duration-200 ${
                    isActive
                      ? "text-[#8B5E3C] font-semibold"
                      : "text-[#5A403C]/72 font-medium group-hover:text-[#6B1D2F]/85"
                  }`}
                >
                  {theme.tagline}
                </span>

                {/* Active Hairline Gold Accent Bar (zero vertical shift) */}
                <span
                  aria-hidden="true"
                  className={`h-[2px] w-6 rounded-full mt-1 transition-all duration-250 ${
                    isActive
                      ? "bg-[#C58B32] opacity-100 scale-x-100"
                      : "bg-[#C58B32]/50 opacity-0 scale-x-50 group-hover:opacity-60 group-hover:scale-x-75"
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
