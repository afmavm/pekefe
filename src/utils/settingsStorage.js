"use client";

const SETTINGS_KEY = "pekefe_global_settings";

export const DEFAULT_SETTINGS = {
  email: "info@pekefe.com",
  phone: "0537 440 85 70",
  address: "Çamlıca Mahallesi, İspir / Erzurum",
  companyTitle: "Pekefe Geleneksel Gıda Ürünleri Ltd. Şti.",
  shippingNote: "Pazartesi-Perşembe günleri saat 14:00'e kadar verilen siparişler aynı gün, diğer günlerdeki siparişler ise ürünlerin tazeliğini korumak amacıyla takip eden ilk iş günü kargoya teslim edilir.",
  mapsLink: "https://maps.google.com/?q=Çamlıca+Mahallesi+İspir+Erzurum",
  instagram: "https://www.instagram.com/pekefe.ispir",
  whatsapp: "https://wa.me/905374408570",
  facebook: "https://www.facebook.com/profile.php?id=61596982989457",
  youtube: "https://www.youtube.com/@pekefeispir",
  etbisEnabled: true,
  etbisRecordNo: "",
  etbisVerificationUrl: "https://etbis.ticaret.gov.tr/",
  etbisBadgeNote: "",
};

/** Normalizes any phone number, wa.me path, or URL into a valid https://wa.me/... link. */
export function formatWhatsAppUrl(rawValue, fallbackDigits = "905374408570") {
  const raw = String(rawValue || "").trim();
  if (!raw) return `https://wa.me/${fallbackDigits}`;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("wa.me/")) return `https://${raw}`;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 11) {
    digits = `90${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith("5")) {
    digits = `90${digits}`;
  }
  return `https://wa.me/${digits || fallbackDigits}`;
}

/** Strips No:00 placeholders and unbroken underscore/dash divider lines from CMS addresses. */
export function formatStoreAddress(rawAddress) {
  return String(rawAddress || "Çamlıca Mahallesi, İspir / Erzurum")
    .replace(/\bNo\s*:\s*0+\b/gi, "")
    .replace(/[_—-]{4,}/g, "\n")
    .split(/\r?\n/)
    .map((line) => line.replace(/\s{2,}/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/** Normalizes CMS Google Maps URLs by removing No:00 placeholders. */
export function formatMapsLink(rawLink) {
  return String(rawLink || DEFAULT_SETTINGS.mapsLink)
    .replace(/No(?:%3A|:)(?:%20|\s)*0+(?:%20|\s)*/gi, "");
}

export function getSettings() {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings) {
  if (typeof window === "undefined") return;
  try {
    const current = getSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("pekefe_settings_changed"));
  } catch (e) {
    console.error("Error saving settings", e);
  }
}

export async function fetchLiveSettings() {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const res = await fetch(`/api/settings?t=${Date.now()}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data) {
        const liveSettings = {
          email: data.contactEmail || DEFAULT_SETTINGS.email,
          phone: data.contactPhone || DEFAULT_SETTINGS.phone,
          address: data.contactAddress || DEFAULT_SETTINGS.address,
          companyTitle: data.companyName || (data.siteName ? `${data.siteName} Ltd. Şti.` : DEFAULT_SETTINGS.companyTitle),
          taxOffice: data.companyTaxOffice || "",
          taxNo: data.companyTaxNo || data.companyVkn || "",
          mersisNo: data.companyMersisNo || data.companyMersis || "",
          website: data.companyWebsite ? data.companyWebsite.replace(/^https?:\/\//, '').replace(/\/$/, '') : "www.pekefe.com",
          shippingCarriers: data.shippingCarriers,
          shippingThreshold: data.shippingThreshold,
          shippingFee: data.shippingFee,
          bankTransferDiscountRate: data.bankTransferDiscountRate,
          cartDiscountType: data.cartDiscountType,
          cartDiscountValue: data.cartDiscountValue,
          campaignsBannerTitle: data.campaignsBannerTitle,
          campaignsBannerDesc: data.campaignsBannerDesc,
          paymentMethodsConfig: data.paymentMethodsConfig,
          cashOnDeliveryFee: data.cashOnDeliveryFee,
          cashOnDeliveryEnabled: data.cashOnDeliveryEnabled,
          mapsLink: data.mapCoordinates
            ? `https://maps.google.com/?q=${encodeURIComponent(data.mapCoordinates)}`
            : data.contactAddress
            ? `https://maps.google.com/?q=${encodeURIComponent(data.contactAddress)}`
            : DEFAULT_SETTINGS.mapsLink,
          instagram: data.socialInstagram || DEFAULT_SETTINGS.instagram,
          whatsapp: data.socialWhatsapp || data.contactPhone || DEFAULT_SETTINGS.whatsapp,
          facebook: data.socialFacebook || DEFAULT_SETTINGS.facebook,
          youtube: data.socialYoutube || DEFAULT_SETTINGS.youtube,
          footerText: data.footerText || "",
          etbisEnabled: data.etbisEnabled !== undefined ? Boolean(data.etbisEnabled) : DEFAULT_SETTINGS.etbisEnabled,
          etbisRecordNo: data.etbisRecordNo || "",
          etbisVerificationUrl: data.etbisVerificationUrl || DEFAULT_SETTINGS.etbisVerificationUrl,
          etbisBadgeNote: data.etbisBadgeNote || "",
        };
        saveSettings(liveSettings);
        return liveSettings;
      }
    }
  } catch (err) {
    console.error("Error fetching live settings from DB:", err);
  }
  return getSettings();
}
