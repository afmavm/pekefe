/**
 * Resmi Türkiye kargo firması canlı takip bağlantısı üretici.
 * Sahte/simülasyon verisi yerine kullanıcıyı doğrudan kargo firmasının resmi sorgulama sayfasına yönlendirir.
 */

export function getOfficialCargoTrackingUrl(
  carrierName?: string | null,
  trackingNo?: string | null
): { url: string; carrierLabel: string } {
  const cleanCode = String(trackingNo || "").trim();
  const encoded = encodeURIComponent(cleanCode);
  const c = String(carrierName || "").toLocaleLowerCase("tr-TR");

  if (c.includes("sürat") || c.includes("surat")) {
    return {
      carrierLabel: "Sürat Kargo",
      url: cleanCode
        ? `https://www.suratkargo.com.tr/KargoTakip/?kargotakipno=${encoded}`
        : "https://www.suratkargo.com.tr/KargoTakip/",
    };
  }
  if (c.includes("yurtiçi") || c.includes("yurtici")) {
    return {
      carrierLabel: "Yurtiçi Kargo",
      url: cleanCode
        ? `https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=${encoded}`
        : "https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula",
    };
  }
  if (c.includes("aras")) {
    return {
      carrierLabel: "Aras Kargo",
      url: cleanCode
        ? `https://kargotakip.araskargo.com.tr/mainpage.aspx?code=${encoded}`
        : "https://kargotakip.araskargo.com.tr/",
    };
  }
  if (c.includes("mng") || c.includes("dhl")) {
    return {
      carrierLabel: c.includes("dhl") ? "DHL eCommerce / MNG" : "MNG Kargo",
      url: cleanCode
        ? `https://kargotakip.mngkargo.com.tr/?takipNo=${encoded}`
        : "https://kargotakip.mngkargo.com.tr/",
    };
  }
  if (c.includes("ptt")) {
    return {
      carrierLabel: "PTT Kargo",
      url: cleanCode
        ? `https://gonderitakip.ptt.gov.tr/Track/Verify?q=${encoded}`
        : "https://gonderitakip.ptt.gov.tr/",
    };
  }
  if (c.includes("ups")) {
    return {
      carrierLabel: "UPS Kargo",
      url: cleanCode
        ? `https://www.ups.com.tr/WaybillSorgu.aspx?Waybill=${encoded}`
        : "https://www.ups.com.tr/gonderi-takip.aspx",
    };
  }
  if (c.includes("kolay")) {
    return {
      carrierLabel: "Kolay Gelsin",
      url: cleanCode
        ? `https://esube.kolaygelsin.com/shipments/${encoded}`
        : "https://esube.kolaygelsin.com/",
    };
  }
  if (c.includes("hepsijet") || c.includes("hepsi")) {
    return {
      carrierLabel: "HepsiJET",
      url: cleanCode
        ? `https://www.hepsijet.com/gonderi-takibi/${encoded}`
        : "https://www.hepsijet.com/gonderi-takibi",
    };
  }
  if (c.includes("kargoist")) {
    return {
      carrierLabel: "Kargoist",
      url: cleanCode
        ? `https://kargotakip.kargoist.com/?code=${encoded}`
        : "https://kargotakip.kargoist.com/",
    };
  }

  return {
    carrierLabel: carrierName?.trim() || "Kargo",
    url: cleanCode
      ? `https://www.google.com/search?q=${encodeURIComponent(`${carrierName || "kargo"} takip ${cleanCode}`)}`
      : "https://www.google.com/search?q=kargo+takip",
  };
}

export function buildCarrierTrackingUrl(
  carrierName?: string | null,
  trackingNo?: string | null
): string | null {
  const cleanCode = String(trackingNo || "").trim();
  if (!cleanCode || cleanCode === "—" || cleanCode === "-") return null;
  return getOfficialCargoTrackingUrl(carrierName, cleanCode).url;
}
