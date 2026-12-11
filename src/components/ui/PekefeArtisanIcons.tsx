"use client";

import React from "react";

interface IconProps {
  className?: string;
  stroke?: string;
  accent?: string;
}

/** 1. Hafta İçi 15:00'e Kadar Aynı Gün Kargo */
export function ExpressCargoIcon({
  className = "w-5 h-5",
  stroke = "#8E5B12",
  accent = "rgba(217, 132, 34, 0.24)",
}: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      {/* Speed lines */}
      <path d="M2.5 10.5H5.5M1.5 14H4.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" className="pekefe-svg-speed" />
      {/* Cargo Box */}
      <rect x="6" y="7.5" width="11.5" height="10.5" rx="2" fill={accent} stroke={stroke} strokeWidth="1.65" />
      {/* Cabin */}
      <path
        d="M17.5 10.5H22.2C22.8 10.5 23.3 10.8 23.6 11.3L25.5 14.3V18H17.5V10.5Z"
        stroke={stroke}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      {/* Wheels */}
      <circle cx="10.5" cy="19.5" r="2.2" fill="#FFFDF8" stroke={stroke} strokeWidth="1.65" />
      <circle cx="21.5" cy="19.5" r="2.2" fill="#FFFDF8" stroke={stroke} strokeWidth="1.65" />
    </svg>
  );
}

/** 2. 5.000 TL Üzeri Ücretsiz & Korumalı Kargo */
export function ProtectedShippingIcon({
  className = "w-5 h-5",
  stroke = "#9A4E10",
  accent = "rgba(217, 132, 34, 0.24)",
}: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      {/* Box Isometric */}
      <path
        d="M14 4.5L23.5 9.2V18.8L14 23.5L4.5 18.8V9.2L14 4.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path d="M4.5 9.2L14 14L23.5 9.2M14 14V23.5" stroke={stroke} strokeWidth="1.55" strokeLinejoin="round" />
      {/* Protective Seal Ribbon */}
      <path d="M9.5 6.8L18.5 11.4" stroke={stroke} strokeWidth="1.65" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

/** 3. Doğrudan Erzurum İspir Üreticisinden (İspir Dağları & Güneş) */
export function IspirOriginSunIcon({
  className = "w-5 h-5",
  stroke = "#8B1D2C",
  accent = "rgba(217, 132, 34, 0.28)",
}: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      {/* Rising Ispir Sun */}
      <g className="pekefe-svg-sun">
        <circle cx="14" cy="10.5" r="3.2" fill={accent} stroke={stroke} strokeWidth="1.55" />
        <path
          d="M14 4.2V5.8M8.5 6.5L9.7 7.6M19.5 6.5L18.3 7.6M6.5 10.5H8.1M19.9 10.5H21.5"
          stroke={stroke}
          strokeWidth="1.45"
          strokeLinecap="round"
        />
      </g>
      {/* Kaçkar Peaks */}
      <path
        d="M3.5 22L10.2 13.5L14.5 18.5L17.8 14.8L24.5 22H3.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 4. İSPİR'DEN HAZIR SOFRALAR — Altın Hasat Yıldızı */
export function HarvestSparkleIcon({
  className = "w-4 h-4",
  stroke = "#9A5B13",
  accent = "rgba(232, 152, 36, 0.30)",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5L14.3 9.7L21.5 12L14.3 14.3L12 21.5L9.7 14.3L2.5 12L9.7 9.7L12 2.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
        className="pekefe-svg-primary"
      />
      <circle cx="19" cy="5.5" r="1.3" fill={stroke} opacity="0.75" />
    </svg>
  );
}

/** 5. 5 Adımda Üretim — Zanaat Kavanoz & Güneş Aşamaları */
export function CraftStepsIcon({
  className = "w-5 h-5",
  stroke = "currentColor",
  accent = "rgba(217, 132, 34, 0.25)",
}: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="9.5" stroke={stroke} strokeWidth="1.5" strokeDasharray="2.5 2.5" opacity="0.55" className="pekefe-svg-ring" />
      <path
        d="M14 7.5C14 7.5 9.8 12.2 9.8 15.3C9.8 17.6 11.7 19.5 14 19.5C16.3 19.5 18.2 17.6 18.2 15.3C18.2 12.2 14 7.5 14 7.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.65"
        strokeLinejoin="round"
        className="pekefe-svg-drop"
      />
    </svg>
  );
}

/** 6. 4 Mevsim Hasat Takvimi */
export function SeasonCalendarIcon({
  className = "w-5 h-5",
  stroke = "currentColor",
  accent = "rgba(217, 132, 34, 0.25)",
}: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <rect x="4.5" y="6.5" width="19" height="17" rx="3.5" fill={accent} stroke={stroke} strokeWidth="1.65" />
      <path d="M4.5 11.5H23.5M9.5 4.5V8M18.5 4.5V8" stroke={stroke} strokeWidth="1.65" strokeLinecap="round" />
      <circle cx="10.5" cy="16.5" r="1.4" fill={stroke} />
      <circle cx="14" cy="16.5" r="1.4" fill={stroke} />
      <circle cx="17.5" cy="16.5" r="1.4" fill={stroke} />
    </svg>
  );
}

/** 7. İspir Mikrokliması */
export function MicroclimateIcon({
  className = "w-5 h-5",
  stroke = "currentColor",
  accent = "rgba(217, 132, 34, 0.25)",
}: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <circle cx="19" cy="8.5" r="2.8" fill={accent} stroke={stroke} strokeWidth="1.55" className="pekefe-svg-sun" />
      <path
        d="M3.5 21.5L10.5 11.5L15.2 17.5L18.5 13.8L24.5 21.5H3.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 8. Neden PEKEFE & Şeffaf Üretim İlkeleri Özel Çift Tonlu İkonları */
export function QualityStandardIcon({
  type,
  isActive = false,
}: {
  type: string;
  isActive?: boolean;
}) {
  const stroke = isActive ? "#FFFDF8" : "#610000";
  const accent = isActive ? "rgba(254, 212, 136, 0.35)" : "rgba(180, 120, 42, 0.22)";

  if (type === "wb_sunny") {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
        <circle cx="16" cy="16" r="5.5" fill={accent} stroke={stroke} strokeWidth="1.8" />
        <g className="pekefe-svg-sun">
          <path
            d="M16 4.5V7.5M16 24.5V27.5M4.5 16H7.5M24.5 16H27.5M7.9 7.9L10 10M22 22L24.1 24.1M24.1 7.9L22 10M10 22L7.9 24.1"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  if (type === "check_circle") {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
        <circle cx="16" cy="16" r="10.5" fill={accent} stroke={stroke} strokeWidth="1.8" />
        <path
          d="M11.5 16.5L14.7 19.7L21 12.8"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="pekefe-svg-primary"
        />
      </svg>
    );
  }

  if (type === "verified_user") {
    return (
      <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
        <path
          d="M16 4.5L25.5 8.5V15.8C25.5 21.8 21.4 26.2 16 28C10.6 26.2 6.5 21.8 6.5 15.8V8.5L16 4.5Z"
          fill={accent}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M12.2 16.2L14.8 18.8L20 13.2" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // science / amber clarity droplet
  return (
    <svg viewBox="0 0 32 32" fill="none" className="w-6 h-6" aria-hidden="true">
      <path
        d="M16 5.5C16 5.5 8.5 14 8.5 19.2C8.5 23.3 11.9 26.5 16 26.5C20.1 26.5 23.5 23.3 23.5 19.2C23.5 14 16 5.5 16 5.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
        className="pekefe-svg-drop"
      />
      <path d="M13 19.5C13 21.2 14.3 22.5 16 22.5" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/** 9. Kompakt Kategori İkonu (Koleksiyon Hapları & /kategoriler Sayfası İçin) */
export function CategoryMiniIcon({
  name,
  isActive = false,
  className = "w-4 h-4",
}: {
  name: string;
  isActive?: boolean;
  className?: string;
}) {
  const lower = String(name || "").toLocaleLowerCase("tr-TR");
  const s = isActive ? "#FFFDF8" : "#610000";
  const accent = isActive ? "rgba(254, 212, 136, 0.34)" : "rgba(180, 120, 42, 0.22)";

  if (lower === "tümü" || lower === "tumu" || lower === "tüm ürünler") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 3.5L14.2 9.8L20.5 12L14.2 14.2L12 20.5L9.8 14.2L3.5 12L9.8 9.8L12 3.5Z" fill={accent} stroke={s} strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    );
  }
  if (lower.includes("pekmez")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="7.5" y="4" width="9" height="2.8" rx="1" fill={accent} stroke={s} strokeWidth="1.6" />
        <path d="M8.5 6.8H15.5L17 9.8V18.5C17 19.6 16.1 20.5 15 20.5H9C7.9 20.5 7 19.6 7 18.5V9.8L8.5 6.8Z" stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M12 11C12 11 9.8 13.7 9.8 15.2C9.8 16.4 10.8 17.4 12 17.4C13.2 17.4 14.2 16.4 14.2 15.2C14.2 13.7 12 11 12 11Z" fill={accent} stroke={s} strokeWidth="1.5" />
      </svg>
    );
  }
  if (lower.includes("pestil")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M8 6.5H16.5C18.4 6.5 20 9 20 12C20 15 18.4 17.5 16.5 17.5H8" fill={accent} stroke={s} strokeWidth="1.65" strokeLinecap="round" />
        <ellipse cx="8" cy="12" rx="3.2" ry="5.5" stroke={s} strokeWidth="1.65" />
        <ellipse cx="8" cy="12" rx="1.1" ry="2.2" stroke={s} strokeWidth="1.4" />
      </svg>
    );
  }
  if (lower.includes("köme") || lower.includes("kome")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 3.5V6" stroke={s} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M12 6C10.2 6 9.2 7.2 9.2 8.7C9.2 9.9 10 10.8 10 12.1C10 13.4 9 14.4 9 15.9C9 17.8 10.4 19.3 12 20.5C13.6 19.3 15 17.8 15 15.9C15 14.4 14 13.4 14 12.1C14 10.8 14.8 9.9 14.8 8.7C14.8 7.2 13.8 6 12 6Z" fill={accent} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }
  if (lower.includes("süt") || lower.includes("sut") || lower.includes("peynir") || lower.includes("tereya") || lower.includes("kaymak")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M4.5 11L14 5.5C17.2 6.5 19.2 8.5 19.8 11H4.5Z" fill={accent} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="4.5" y="11" width="15.3" height="7.5" rx="1.5" stroke={s} strokeWidth="1.6" />
        <circle cx="9.2" cy="15" r="1.3" stroke={s} strokeWidth="1.4" />
        <circle cx="15" cy="14.5" r="1.6" stroke={s} strokeWidth="1.4" />
      </svg>
    );
  }
  if (lower.includes("bal") || lower.includes("polen")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="7.5" y="4.5" width="9" height="2.8" rx="1" fill={accent} stroke={s} strokeWidth="1.6" />
        <rect x="6.2" y="7.3" width="11.6" height="12.7" rx="2.5" stroke={s} strokeWidth="1.6" />
        <path d="M12 10.5L14.8 12.1V15.3L12 16.9L9.2 15.3V12.1L12 10.5Z" fill={accent} stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (lower.includes("yöresel") || lower.includes("yoresel") || lower.includes("fasulye") || lower.includes("bakliyat")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M11 6.5C8.2 6.5 6.2 9 6.2 12.2C6.2 15.8 8.4 18.5 11.4 18.5C14 18.5 15.3 16.8 15.1 14.8C15 13.5 13.8 13 13.8 12C13.8 11 14.9 10.4 14.9 9.2C14.9 7.6 13.1 6.5 11 6.5Z" fill={accent} stroke={s} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M15.8 12.2C18.2 11.8 19.6 9.8 19.5 7.2C17 7.4 15.2 9.2 15.8 12.2Z" fill={accent} stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 20V6" stroke={s} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 10C9.2 10 7.6 8.2 7.6 6.5C9.8 6.5 11.4 7.7 12 10Z" fill={accent} stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 10C14.8 10 16.4 8.2 16.4 6.5C14.2 6.5 12.6 7.7 12 10Z" fill={accent} stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 15C9 15 7.2 13 7.2 11.2C9.6 11.2 11.4 12.5 12 15Z" fill={accent} stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 15C15 15 16.8 13 16.8 11.2C14.4 11.2 12.6 12.5 12 15Z" fill={accent} stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/** 10. Navbar — Ana Sayfa (İspir Konağı & Güneş) */
export function HomeEstateIcon({
  isActive = false,
  className = "w-4 h-4",
}: {
  isActive?: boolean;
  className?: string;
}) {
  const s = isActive ? "#FFFDF8" : "#610000";
  const accent = isActive ? "rgba(254, 212, 136, 0.36)" : "rgba(180, 120, 42, 0.24)";
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 11L12 4L20.5 11"
        stroke={s}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6 10V19C6 19.6 6.4 20 7 20H17C17.6 20 18 19.6 18 19V10"
        fill={accent}
        stroke={s}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path d="M10 20V14.5C10 13.9 10.4 13.5 11 13.5H13C13.6 13.5 14 13.9 14 14.5V20" stroke={s} strokeWidth="1.55" />
    </svg>
  );
}

/** 11. Navbar — Hikâyemiz (Miras Parşömeni & Altın Mühür) */
export function HeritageBookIcon({
  isActive = false,
  className = "w-4 h-4",
}: {
  isActive?: boolean;
  className?: string;
}) {
  const s = isActive ? "#FFFDF8" : "#610000";
  const accent = isActive ? "rgba(254, 212, 136, 0.36)" : "rgba(180, 120, 42, 0.24)";
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 6.5C4.5 5.7 5.2 5 6 5H10.5C11.3 5 12 5.7 12 6.5V19C12 18.2 11.3 17.5 10.5 17.5H6C5.2 17.5 4.5 18.2 4.5 19V6.5Z"
        fill={accent}
        stroke={s}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 6.5C19.5 5.7 18.8 5 18 5H13.5C12.7 5 12 5.7 12 6.5V19C12 18.2 12.7 17.5 13.5 17.5H18C18.8 17.5 19.5 18.2 19.5 19V6.5Z"
        fill={accent}
        stroke={s}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M7.2 9H9.5M14.5 9H16.8M7.2 12H9.5M14.5 12H16.8" stroke={s} strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

/** 12. Navbar — Özel Çift Tonlu Arama İkonu */
export function ArtisanSearchIcon({
  className = "w-4 h-4",
  stroke = "#610000",
  accent = "rgba(180, 120, 42, 0.22)",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill={accent} stroke={stroke} strokeWidth="1.75" />
      <path d="M16 16L20.5 20.5" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

/** 13. Navbar — Özel Çift Tonlu Alışveriş Çantası İkonu */
export function ArtisanBagIcon({
  className = "w-4 h-4",
  stroke = "#610000",
  accent = "rgba(180, 120, 42, 0.24)",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.5 8.5H18.5L19.5 19C19.6 20 18.8 20.8 17.8 20.8H6.2C5.2 20.8 4.4 20 4.5 19L5.5 8.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 8.5V6.8C8.8 5 10.2 3.6 12 3.6C13.8 3.6 15.2 5 15.2 6.8V8.5"
        stroke={stroke}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}
