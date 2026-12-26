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
  stroke = "#6B1D2F",
  accent = "rgba(197, 139, 50, 0.28)",
}: IconProps) {
  const uid = React.useId().replace(/:/g, "");
  const gradId = `pekefe-cargo-${uid}`;
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F4CA7A" />
          <stop offset="100%" stopColor="#B87720" />
        </linearGradient>
      </defs>
      {/* Dynamic Speed Streaks */}
      <g className="pekefe-svg-speed">
        <path d="M1.8 10.2H5.2M1.2 13.8H4.6M2.8 17.2H5.2" stroke={`url(#${gradId})`} strokeWidth="1.65" strokeLinecap="round" />
      </g>
      <g className="pekefe-svg-cargo">
        {/* Cargo Box */}
        <rect x="6.2" y="7.2" width="11.6" height="10.8" rx="2.2" fill={`url(#${gradId})`} fillOpacity="0.72" stroke={stroke} strokeWidth="1.6" />
        <path d="M8.8 10.5H14.6M8.8 13.5H12.4" stroke="#FFFDF8" strokeWidth="1.35" strokeLinecap="round" opacity="0.82" />
        {/* Cabin */}
        <path
          d="M17.8 10.2H22.2C22.9 10.2 23.5 10.6 23.9 11.2L25.6 14.3V18H17.8V10.2Z"
          fill={accent}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M19.8 12.2H22.5L23.7 14.3H19.8V12.2Z" fill="#FFFDF8" fillOpacity="0.75" />
        {/* Wheels */}
        <circle cx="10.4" cy="19.6" r="2.3" fill="#FFFDF8" stroke={stroke} strokeWidth="1.65" />
        <circle cx="10.4" cy="19.6" r="0.8" fill={stroke} />
        <circle cx="21.6" cy="19.6" r="2.3" fill="#FFFDF8" stroke={stroke} strokeWidth="1.65" />
        <circle cx="21.6" cy="19.6" r="0.8" fill={stroke} />
      </g>
    </svg>
  );
}

/** 2. 5.000 TL Üzeri Ücretsiz & Korumalı Kargo */
export function ProtectedShippingIcon({
  className = "w-5 h-5",
  stroke = "#6B1D2F",
  accent = "rgba(197, 139, 50, 0.28)",
}: IconProps) {
  const uid = React.useId().replace(/:/g, "");
  const gradId = `pekefe-prot-${uid}`;
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F4CA7A" />
          <stop offset="100%" stopColor="#B87720" />
        </linearGradient>
      </defs>
      {/* Box Isometric */}
      <path
        d="M13.5 4.2L22.8 8.8V18.2L13.5 22.8L4.2 18.2V8.8L13.5 4.2Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.65"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M4.2 8.8L13.5 13.4L22.8 8.8M13.5 13.4V22.8" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8.8 6.5L18.1 11.1" stroke="#FFFDF8" strokeWidth="1.55" strokeLinecap="round" opacity="0.8" />
      {/* Floating Security Shield Badge */}
      <g className="pekefe-svg-shield">
        <path
          d="M21 15.2L25.5 17V20.2C25.5 22.8 23.6 24.8 21 25.7C18.4 24.8 16.5 22.8 16.5 20.2V17L21 15.2Z"
          fill="#6B1D2F"
          stroke="#FFFDF8"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M19.2 20.4L20.5 21.7L23 19" stroke="#FFE5A8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** 3. Doğrudan Erzurum İspir Üreticisinden (İspir Dağları & Güneş) */
export function IspirOriginSunIcon({
  className = "w-5 h-5",
  stroke = "#6B1D2F",
  accent = "rgba(197, 139, 50, 0.30)",
}: IconProps) {
  const uid = React.useId().replace(/:/g, "");
  const gradId = `pekefe-sun-${uid}`;
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE094" />
          <stop offset="100%" stopColor="#C58B32" />
        </linearGradient>
      </defs>
      {/* Rising Animated Ispir Sun */}
      <g className="pekefe-svg-ispir-sun">
        <circle cx="14" cy="9.8" r="3.4" fill={`url(#${gradId})`} stroke={stroke} strokeWidth="1.5" />
        <path
          d="M14 3.2V5M8 5.6L9.3 6.9M20 5.6L18.7 6.9M5.8 9.8H7.6M20.4 9.8H22.2"
          stroke={`url(#${gradId})`}
          strokeWidth="1.65"
          strokeLinecap="round"
        />
      </g>
      {/* Kaçkar / Çoruh Peaks */}
      <path
        d="M3 22.5L10 13L14.2 18.2L17.8 14L25 22.5H3Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.72"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M10 13L12.5 16.5L10.3 17.5L8.2 15.6" fill="#FFFDF8" fillOpacity="0.7" />
    </svg>
  );
}

/** 4. İSPİR'DEN HAZIR SOFRALAR — İspir Hasat Çelengi & Altın Güneş Arması */
export function HarvestCrestIcon({
  className = "w-4 h-4",
  stroke = "#9A5B13",
  accent = "rgba(232, 152, 36, 0.30)",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Dual botanical harvest wreath leaves */}
      <path
        d="M5.2 14.5C4.5 11.2 5.8 7.8 8.2 6.2C9.1 8.9 8.1 12.1 5.2 14.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path
        d="M18.8 14.5C19.5 11.2 18.2 7.8 15.8 6.2C14.9 8.9 15.9 12.1 18.8 14.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      {/* Warm central harvest sun disc */}
      <circle cx="12" cy="11.5" r="3.6" fill={accent} stroke={stroke} strokeWidth="1.55" />
      <path
        d="M12 4.2V6M8.5 17.5C9.5 18.4 10.7 19 12 19C13.3 19 14.5 18.4 15.5 17.5"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** @deprecated Use HarvestCrestIcon */
export const HarvestSparkleIcon = HarvestCrestIcon;

/** 4b. İSPİR ZANAAT MÜHRÜ — Horis & Kültür Notu Mührü (Zero-AI Heritage Wax Seal) */
export function ArtisanCraftSealIcon({
  className = "w-4 h-4",
  stroke = "currentColor",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Classic notched artisan seal ring */}
      <path
        d="M12 3.2L14.1 4.6L16.6 4.2L17.9 6.3L20.1 7.6L19.7 10.1L21 12L19.7 13.9L20.1 16.4L17.9 17.7L16.6 19.8L14.1 19.4L12 20.8L9.9 19.4L7.4 19.8L6.1 17.7L3.9 16.4L4.3 13.9L3 12L4.3 10.1L3.9 7.6L6.1 6.3L7.4 4.2L9.9 4.6L12 3.2Z"
        stroke={stroke}
        strokeWidth="1.45"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.12"
      />
      {/* Inner botanical mulberry leaf stem */}
      <path
        d="M12 16.2V8.2M12 10.5C9.9 10.5 8.8 9.2 8.8 7.5C10.5 7.5 11.7 8.6 12 10.5ZM12 13.4C14.1 13.4 15.2 12.1 15.2 10.4C13.5 10.4 12.3 11.5 12 13.4Z"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 4c. KİŞİSEL SEÇKİ TEPSİSİ — Ahşap 4 Bölme Tadım Kutusu */
export function ArtisanTrayIcon({
  className = "w-4 h-4",
  stroke = "currentColor",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" stroke={stroke} strokeWidth="1.55" fill="currentColor" fillOpacity="0.12" />
      <path d="M12 4.5V19.5M3.5 12H20.5" stroke={stroke} strokeWidth="1.4" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}

/** 4d. İSPİR DUT DALI — Organik Hasat & Hikaye Rozeti */
export function MulberryHarvestSprigIcon({
  className = "w-4 h-4",
  stroke = "currentColor",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Curved branch */}
      <path d="M5 18.5C8.5 15 12.5 10.5 18.5 5.5" stroke={stroke} strokeWidth="1.55" strokeLinecap="round" />
      {/* Paired highland leaves */}
      <path
        d="M11 12.5C8.2 11.8 6.8 9.2 7.5 6.8C10 6.8 11.5 9.2 11 12.5Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 10.2C14.2 13 16.8 14.4 19.2 13.7C19.2 11.2 16.8 9.7 13.5 10.2Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke={stroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Plump harvest mulberry fruit accents */}
      <circle cx="17.8" cy="6.2" r="1.4" fill="currentColor" />
      <circle cx="8.2" cy="15.8" r="1.25" fill="currentColor" opacity="0.85" />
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

/** 9. Lüks Çift Ölçekli Kategori İkonu (Header Menü, Koleksiyon Filtresi & /kategoriler) */
export function CategoryMiniIcon({
  name,
  isActive = false,
  className = "w-4 h-4",
}: {
  name: string;
  isActive?: boolean;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, "");
  const lower = String(name || "").toLocaleLowerCase("tr-TR");

  const s = isActive ? "#FFFDF8" : "#6B1D2F";
  const gStart = isActive ? "#FFE5A8" : "#E6B45E";
  const gEnd = isActive ? "#D49532" : "#B87720";
  const softFill = isActive ? "rgba(255, 229, 168, 0.28)" : "rgba(212, 149, 50, 0.22)";
  const gradId = `pekefe-cat-${uid}`;

  const renderGrad = () => (
    <defs>
      <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={gStart} />
        <stop offset="100%" stopColor={gEnd} />
      </linearGradient>
    </defs>
  );

  if (lower === "tümü" || lower === "tumu" || lower === "tüm ürünler") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        {renderGrad()}
        {/* Artisan 2x2 İspir Kiler Showcase Grid + Central Brass Seal */}
        <rect x="4" y="4" width="6.8" height="6.8" rx="2" fill={`url(#${gradId})`} fillOpacity="0.82" stroke={s} strokeWidth="1.45" />
        <rect x="13.2" y="4" width="6.8" height="6.8" rx="2" fill={softFill} stroke={s} strokeWidth="1.45" />
        <rect x="4" y="13.2" width="6.8" height="6.8" rx="2" fill={softFill} stroke={s} strokeWidth="1.45" />
        <rect x="13.2" y="13.2" width="6.8" height="6.8" rx="2" fill={`url(#${gradId})`} fillOpacity="0.82" stroke={s} strokeWidth="1.45" />
        <circle cx="12" cy="12" r="2.1" fill={`url(#${gradId})`} stroke={s} strokeWidth="1.35" />
      </svg>
    );
  }

  if (lower.includes("pekmez")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        {renderGrad()}
        {/* Sun ray */}
        <path d="M12 2V3.6M8.3 3.4L9.3 4.4M15.7 3.4L14.7 4.4" stroke={`url(#${gradId})`} strokeWidth="1.5" strokeLinecap="round" />
        {/* Brass cap */}
        <rect x="7.5" y="5.2" width="9" height="2.6" rx="1.2" fill={`url(#${gradId})`} stroke={s} strokeWidth="1.5" />
        {/* Sculpted jar body */}
        <path
          d="M8.5 7.8H15.5L17.4 10.6V19C17.4 20.1 16.5 21 15.4 21H8.6C7.5 21 6.6 20.1 6.6 19V10.6L8.5 7.8Z"
          fill={softFill}
          stroke={s}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        {/* Molasses curve + amber drop */}
        <path
          d="M7.2 14.5C9.4 13.5 11.4 15 12 15C12.6 15 14.6 13.5 16.8 14.5V19C16.8 19.75 16.15 20.4 15.4 20.4H8.6C7.85 20.4 7.2 19.75 7.2 19V14.5Z"
          fill={`url(#${gradId})`}
          opacity="0.72"
        />
        <path
          d="M12 10.6C12 10.6 9.8 13.3 9.8 14.8C9.8 16 10.8 17 12 17C13.2 17 14.2 16 14.2 14.8C14.2 13.3 12 10.6 12 10.6Z"
          fill={s}
          opacity="0.9"
        />
      </svg>
    );
  }

  if (lower.includes("pestil")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        {renderGrad()}
        {/* Sunlit folded pestil sheet + artisanal roll */}
        <path
          d="M4.5 16.5L15.5 16.5C17.5 16.5 19.2 14.8 19.5 12.6V7.5C19.5 6.4 18.6 5.5 17.5 5.5H8.5C7 5.5 5.8 6.7 5.8 8.2V12.5"
          fill={softFill}
          stroke={s}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7.5 11.5H16.5C18.2 11.5 19.5 13 19.5 15C19.5 17 18.2 18.5 16.5 18.5H7.5"
          fill={`url(#${gradId})`}
          fillOpacity="0.45"
          stroke={s}
          strokeWidth="1.55"
          strokeLinecap="round"
        />
        <ellipse cx="7.5" cy="15" rx="3" ry="3.5" fill={softFill} stroke={s} strokeWidth="1.55" />
        <path
          d="M7.5 13.3C8.3 13.3 8.8 14 8.8 15C8.8 16 8.3 16.7 7.5 16.7C6.8 16.7 6.3 16 6.3 15.1C6.3 14.4 6.8 13.9 7.3 13.9"
          stroke={s}
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (lower.includes("köme") || lower.includes("kome")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        {renderGrad()}
        {/* String hanger */}
        <path d="M12 2.5V5.2M10.5 3.6C10.5 2.7 13.5 2.7 13.5 3.6" stroke={s} strokeWidth="1.45" strokeLinecap="round" />
        {/* 3-walnut threaded köme silhouette */}
        <path
          d="M12 5.2C9.8 5.2 8.4 6.6 8.4 8.3C8.4 9.5 9.3 10.4 9.3 11.7C9.3 13 8.1 14 8.1 15.6C8.1 17.7 9.8 19.6 12 21C14.2 19.6 15.9 17.7 15.9 15.6C15.9 14 14.7 13 14.7 11.7C14.7 10.4 15.6 9.5 15.6 8.3C15.6 6.6 14.2 5.2 12 5.2Z"
          fill={`url(#${gradId})`}
          fillOpacity="0.65"
          stroke={s}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Walnut contour lines */}
        <path d="M10.3 8.7H13.7M10.2 12.6H13.8M10.4 16.5H13.6" stroke={s} strokeWidth="1.35" strokeLinecap="round" opacity="0.75" />
      </svg>
    );
  }

  if (lower.includes("süt") || lower.includes("sut") || lower.includes("peynir") || lower.includes("tereya") || lower.includes("kaymak") || lower.includes("horis")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        {renderGrad()}
        {/* Warm steam wisps */}
        <path d="M9.5 5.2C9.2 4.2 10.2 3.5 9.8 2.5M14.5 5.2C14.2 4.2 15.2 3.5 14.8 2.5" stroke={`url(#${gradId})`} strokeWidth="1.45" strokeLinecap="round" />
        {/* Creamy Horis / Kaymak dome swirl */}
        <path
          d="M5.2 12C5.8 8.7 8.5 7 12 7C15.5 7 18.2 8.7 18.8 12"
          fill={`url(#${gradId})`}
          fillOpacity="0.55"
          stroke={s}
          strokeWidth="1.55"
          strokeLinecap="round"
        />
        <path d="M8.5 10.5C10.5 9.2 13.5 9.2 15.5 10.5" stroke={s} strokeWidth="1.35" strokeLinecap="round" opacity="0.8" />
        {/* Artisanal pedestal sahan bowl */}
        <path
          d="M3.5 12H20.5C20.2 16 17.1 19 12 19C6.9 19 3.8 16 3.5 12Z"
          fill={softFill}
          stroke={s}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M8.5 21H15.5" stroke={s} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (lower.includes("bal") || lower.includes("polen")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        {renderGrad()}
        {/* Triad hexagonal honeycomb */}
        <path d="M12 3.5L15.8 5.7V10.1L12 12.3L8.2 10.1V5.7L12 3.5Z" fill={`url(#${gradId})`} fillOpacity="0.72" stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M8.2 10.1L12 12.3V16.7L8.2 18.9L4.4 16.7V12.3L8.2 10.1Z" fill={softFill} stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M15.8 10.1L19.6 12.3V16.7L15.8 18.9L12 16.7V12.3L15.8 10.1Z" fill={softFill} stroke={s} strokeWidth="1.5" strokeLinejoin="round" />
        {/* Nectar drop */}
        <path d="M12 18C12 18 10.6 19.7 10.6 20.6C10.6 21.4 11.2 22 12 22C12.8 22 13.4 21.4 13.4 20.6C13.4 19.7 12 18 12 18Z" fill={`url(#${gradId})`} stroke={s} strokeWidth="1.3" />
      </svg>
    );
  }

  if (lower.includes("yöresel") || lower.includes("yoresel") || lower.includes("fasulye") || lower.includes("bakliyat")) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        {renderGrad()}
        {/* Primary İspir Sugar Bean */}
        <path
          d="M10.2 5.8C7.2 5.8 4.8 8.6 4.8 12.2C4.8 16.1 7.4 19.2 10.8 19.2C13.5 19.2 15.1 17.3 14.9 15C14.8 13.7 13.4 13.1 13.4 12C13.4 10.9 14.6 10.2 14.6 8.8C14.6 7 12.7 5.8 10.2 5.8Z"
          fill={`url(#${gradId})`}
          fillOpacity="0.58"
          stroke={s}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />
        <path d="M11 10.8C10.4 11.5 10.4 12.7 11 13.4" stroke={s} strokeWidth="1.4" strokeLinecap="round" />
        {/* Paired highland leaf */}
        <path
          d="M15 13.5C18.5 13 20.4 10 20.2 6.2C16.8 6.5 14.3 9.2 15 13.5Z"
          fill={softFill}
          stroke={s}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M15.4 12.8L18.4 8.6" stroke={s} strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  /* Varsayılan: İspir Lezzetleri — Dağ Reyhanı & Yayla Hasadı Demeti */
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {renderGrad()}
      <path d="M12 20.5V5.5" stroke={s} strokeWidth="1.55" strokeLinecap="round" />
      <path d="M12 9.5C8.8 9.5 7 7.5 7 5.2C9.6 5.2 11.3 6.8 12 9.5Z" fill={`url(#${gradId})`} fillOpacity="0.65" stroke={s} strokeWidth="1.45" strokeLinejoin="round" />
      <path d="M12 9.5C15.2 9.5 17 7.5 17 5.2C14.4 5.2 12.7 6.8 12 9.5Z" fill={`url(#${gradId})`} fillOpacity="0.65" stroke={s} strokeWidth="1.45" strokeLinejoin="round" />
      <path d="M12 15.2C8.4 15.2 6.4 13 6.4 10.6C9.3 10.6 11.2 12.2 12 15.2Z" fill={softFill} stroke={s} strokeWidth="1.45" strokeLinejoin="round" />
      <path d="M12 15.2C15.6 15.2 17.6 13 17.6 10.6C14.7 10.6 12.8 12.2 12 15.2Z" fill={softFill} stroke={s} strokeWidth="1.45" strokeLinejoin="round" />
      <circle cx="12" cy="4" r="1.4" fill={`url(#${gradId})`} stroke={s} strokeWidth="1.2" />
    </svg>
  );
}

/** 10. Navbar — Ana Sayfa (İspir Konağı & Güneş Arması) */
export function HomeEstateIcon({
  isActive = false,
  className = "w-4 h-4",
}: {
  isActive?: boolean;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, "");
  const s = isActive ? "#FFFDF8" : "#6B1D2F";
  const gStart = isActive ? "#FFE5A8" : "#E6B45E";
  const gEnd = isActive ? "#D49532" : "#B87720";
  const gradId = `pekefe-home-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={gStart} />
          <stop offset="100%" stopColor={gEnd} />
        </linearGradient>
      </defs>
      <path
        d="M3.5 11.2L12 4L20.5 11.2"
        stroke={s}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.8 10V18.8C5.8 19.5 6.3 20 7 20H17C17.7 20 18.2 19.5 18.2 18.8V10L12 4.8L5.8 10Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.45"
        stroke={s}
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M10 20V14.3C10 13.4 10.9 12.7 12 12.7C13.1 12.7 14 13.4 14 14.3V20"
        fill={isActive ? "rgba(255,253,248,0.22)" : "rgba(107,29,47,0.12)"}
        stroke={s}
        strokeWidth="1.5"
      />
    </svg>
  );
}

/** 11. Navbar — Hikâyemiz (Miras Kitabı & Altın Mühür Kurdelesi) */
export function HeritageBookIcon({
  isActive = false,
  className = "w-4 h-4",
}: {
  isActive?: boolean;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, "");
  const s = isActive ? "#FFFDF8" : "#6B1D2F";
  const gStart = isActive ? "#FFE5A8" : "#E6B45E";
  const gEnd = isActive ? "#D49532" : "#B87720";
  const gradId = `pekefe-book-${uid}`;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={gStart} />
          <stop offset="100%" stopColor={gEnd} />
        </linearGradient>
      </defs>
      <path
        d="M4.2 6.5C4.2 5.7 4.9 5 5.7 5H10.3C11.2 5 12 5.7 12 6.7V19C12 18.2 11.2 17.5 10.3 17.5H5.7C4.9 17.5 4.2 18.2 4.2 19V6.5Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.45"
        stroke={s}
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d="M19.8 6.5C19.8 5.7 19.1 5 18.3 5H13.7C12.8 5 12 5.7 12 6.7V19C12 18.2 12.8 17.5 13.7 17.5H18.3C19.1 17.5 19.8 18.2 19.8 19V6.5Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.45"
        stroke={s}
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path d="M7 9.2H9.5M14.5 9.2H17M7 12.2H9.5M14.5 12.2H17" stroke={s} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      <path d="M14.8 5V9.5L16.1 8.4L17.4 9.5V5" fill={`url(#${gradId})`} stroke={s} strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/** 12. Navbar — Özel Çift Tonlu Arama İkonu */
export function ArtisanSearchIcon({
  className = "w-4 h-4",
  stroke = "#6B1D2F",
  accent = "rgba(212, 149, 50, 0.24)",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill={accent} stroke={stroke} strokeWidth="1.7" />
      <path d="M8.8 8.8C9.4 8.2 10.2 7.8 11 7.8" stroke="#FFFDF8" strokeWidth="1.3" strokeLinecap="round" opacity="0.85" />
      <path d="M16 16L20.5 20.5" stroke={stroke} strokeWidth="1.95" strokeLinecap="round" />
    </svg>
  );
}

/** 13. Navbar — Özel Çift Tonlu Alışveriş Çantası İkonu */
export function ArtisanBagIcon({
  className = "w-4 h-4",
  stroke = "#6B1D2F",
  accent = "rgba(212, 149, 50, 0.28)",
}: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.5 8.5H18.5L19.5 19C19.6 20 18.8 20.8 17.8 20.8H6.2C5.2 20.8 4.4 20 4.5 19L5.5 8.5Z"
        fill={accent}
        stroke={stroke}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M8.8 8.5V6.8C8.8 5 10.2 3.6 12 3.6C13.8 3.6 15.2 5 15.2 6.8V8.5"
        stroke={stroke}
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <path d="M9.5 12.2H14.5" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}
