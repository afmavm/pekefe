"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
// locale is hardcoded for admin panel

export interface Section {
  id: string;
  type: string;
  title: string;
  content: any;
}

export interface Page {
  id: string;
  name: string;
  slug: string;
  status: string;
  sections: Section[];
}

interface CMSData {
  heroTitle: string;
  heroSubtitle: string;
  buttonText: string;
  announcement: string;
  announcement2?: string;
  maintenanceMode: boolean;
  topBarText1?: string;
  topBarText2?: string;
  topBarItems?: string | any[];

  siteName: string;
  primaryColor: string;
  secondaryColor?: string;
  siteDescription: string;
  categoryTitle: string;
  categorySubtitle: string;
  appTitle: string;
  appSubtitle: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress?: string;
  socialInstagram?: string;
  socialWhatsapp?: string;
  socialFacebook?: string;
  socialYoutube?: string;
  logoUrl?: string;
  footerSlogan?: string;
  footerText?: string;
  etbisEnabled?: boolean;
  etbisRecordNo?: string;
  etbisVerificationUrl?: string;
  etbisBadgeNote?: string;
  mapCoordinates?: string;
  logoFont?: string;
  logoSize?: number;
  logoWeight?: string;
  borderRadius?: number;
  announcementActive?: boolean;
  announcementSpeed?: number;
  layoutWidth?: string;
  heroAlignment?: string;
  pricingRules?: string;
  faqData?: any;
  shippingThreshold?: number;
  shippingFee?: number;
  shippingCarriers?: string;
  themeTemplates?: string;
  contentAnywhereRules?: string;
  savedSectionTemplates?: string;
  popupConfig?: string;
  // Fırsat Ürünleri Bölümü
  dealSectionActive?: boolean;
  dealProductIds?: string;
  [key: string]: any; // Dil bazlı alanlar için (örn: heroTitle_en)
}

interface CMSContextType {
  cmsData: CMSData;
  pages: Page[];
  updateCMSData: (newData: Partial<CMSData>) => void;
  toggleMaintenance: () => void;
  fetchPages: () => Promise<void>;
  getT: (field: string) => any;
}

const defaultCMSData: CMSData = {
  heroTitle: "İspir'in Doğal Mirası.",
  heroSubtitle: "Erzurum İspir'den güneşte yoğunlaşan Dut Gün Pekmezi, katkısız pestil, cevizli köme ve coğrafi işaretli İspir şeker fasulyesi.",
  buttonText: "Ürünleri Keşfet",
  announcement: "Türkiye'nin Her Yerine Özenli Paketleme ve Hızlı Kargo",
  announcement2: "İspir Yaylalarından Katkısız Doğal Mahsuller",
  announcementActive: false,
  maintenanceMode: false,
  topBarText1: "Türkiye'nin Her Yerine Güvenli Sevkiyat",
  topBarText2: "Erzurum İspir Yöresel Üretim · 2014'ten Beri",
  logoUrl: "/logo.png",
  siteName: "PEKEFE İspir Yöresel Ürünler",
  primaryColor: "#493326",
  footerSlogan: "İspir'in Doğal Lezzet Mirası",
  footerText: "© 2026 Pekefe Geleneksel Ürünler. Tüm Hakları Saklıdır.",
  etbisEnabled: true,
  etbisRecordNo: "",
  etbisVerificationUrl: "https://etbis.ticaret.gov.tr/",
  etbisBadgeNote: "",
  siteDescription: "2014'ten bu yana Erzurum İspir yaylalarından sofranıza uzanan katkısız dut gün pekmezi, yaprak dut pestili, cevizli köme, Horis ve coğrafi işaretli İspir şeker fasulyesi.",
  categoryTitle: "Ürün gruplarını hızlıca keşfedin.",
  categorySubtitle: "İspir yaylalarından özenle seçilen geleneksel mahsullerimizi inceleyin.",
  appTitle: "iOS ve Android ile hızlı sipariş takibi.",
  appSubtitle: "Akıllı liste özelliği ile sürekli aldığınız ürünleri kaydedin, tek tıkla sipariş verin. Teslimatınızı adım adım izleyin.",
  contactPhone: "+90 537 440 85 70",
  contactEmail: "info@pekefe.com",
  socialInstagram: "https://www.instagram.com/pekefe.ispir",
  socialWhatsapp: "905374408570",
  socialFacebook: "",
  socialYoutube: "https://www.youtube.com/@pekefeispir",
  faqData: [
    {
      category: "Sipariş ve Kargo",
      iconName: "Truck",
      questions: [
        { q: "Siparişim ne zaman kargoya verilir?", a: "Hafta içi saat 15:00'e kadar verilen siparişler aynı gün kargoya teslim edilmektedir." },
        { q: "Kargomu nasıl takip edebilirim?", a: "Sitemizin alt kısmında bulunan 'Kargom Nerede?' sayfasından veya Hesabım > Siparişlerim menüsünden takip edebilirsiniz." }
      ]
    },
    {
      category: "İade ve Değişim",
      iconName: "RefreshCw",
      questions: [
        { q: "İade şartlarınız nelerdir?", a: "Açılmamış orijinal ambalajlı yöresel ürünlerde 14 gün koşulsuz iade ve destek güvencesi bulunmaktadır." }
      ]
    }
  ],
  pricingRules: "[]",
  shippingThreshold: 5000,
  shippingFee: 150,
  shippingCarriers: `[
    {
      "id": "yurtici",
      "name": "Yurtiçi Kargo",
      "logo": "truck",
      "isActive": true,
      "freeThreshold": 3000,
      "fallbackFee": 120,
      "tiers": [
        {"minDesi": 0, "maxDesi": 5, "price": 80},
        {"minDesi": 5.01, "maxDesi": 15, "price": 120},
        {"minDesi": 15.01, "maxDesi": 30, "price": 180},
        {"minDesi": 30.01, "maxDesi": 100, "price": 350}
      ]
    },
    {
      "id": "mng",
      "name": "MNG Kargo",
      "logo": "truck",
      "isActive": true,
      "freeThreshold": 2500,
      "fallbackFee": 110,
      "tiers": [
        {"minDesi": 0, "maxDesi": 5, "price": 75},
        {"minDesi": 5.01, "maxDesi": 15, "price": 110},
        {"minDesi": 15.01, "maxDesi": 30, "price": 160},
        {"minDesi": 30.01, "maxDesi": 100, "price": 300}
      ]
    },
    {
      "id": "aras",
      "name": "Aras Kargo",
      "logo": "truck",
      "isActive": true,
      "freeThreshold": 3500,
      "fallbackFee": 130,
      "tiers": [
        {"minDesi": 0, "maxDesi": 5, "price": 85},
        {"minDesi": 5.01, "maxDesi": 15, "price": 125},
        {"minDesi": 15.01, "maxDesi": 30, "price": 190},
        {"minDesi": 30.01, "maxDesi": 100, "price": 380}
      ]
    }
  ]`,
  themeTemplates: `[
    {"id":"tmpl-1","name":"Global Header Deluxe","type":"header","isActive":true,"targetPage":"Tüm Sayfalar","lastUpdated":"2 saat önce"},
    {"id":"tmpl-2","name":"Global Footer Carbon","type":"footer","isActive":true,"targetPage":"Tüm Sayfalar","lastUpdated":"Dün"},
    {"id":"tmpl-3","name":"Pekefe Detay Ürün Sayfası","type":"product_page","isActive":true,"targetPage":"Katalog Detay","lastUpdated":"3 gün önce"},
    {"id":"tmpl-4","name":"Modern Ürün Listeleme Grid","type":"product_loop","isActive":false,"targetPage":"Kategori Sayfaları","lastUpdated":"1 hafta önce"}
  ]`,
  contentAnywhereRules: `[
    {"id":"rule-1","name":"Üst Sepet Duyuru Hattı","hook":"displayHeaderBefore","templateId":"tmpl-5","targetGroup":"B2B","isActive":true},
    {"id":"rule-2","name":"Satın Alma Buton Altı Lojistik Detay","hook":"displayProductButtons","templateId":"tmpl-6","targetGroup":"All","isActive":true},
    {"id":"rule-3","name":"Sepet Yan Panel Kargo Muafiyet Kartı","hook":"displayCartSidebar","templateId":"tmpl-7","targetGroup":"B2C","isActive":false}
  ]`,
  savedSectionTemplates: `[
    {"id":"tmpl-5","name":"Hızlı Toptan Destek Bandı","blocksCount":3,"category":"Marketing","lastUpdated":"2 saat önce"},
    {"id":"tmpl-6","name":"Güneş Kurutma & Saf İçerik Güvence Kartı","blocksCount":2,"category":"Layout","lastUpdated":"5 gün önce"},
    {"id":"tmpl-7","name":"Kargo Barem Tamamlama Widgetı","blocksCount":4,"category":"B2B Specific","lastUpdated":"2 hafta önce"}
  ]`,
  popupConfig: `{"isActive":false,"title":"Yeni Hasat Seçkisi","description":"İspir yaylalarından doğal gün pekmezi ve yöresel mahsullerimizi keşfedin.","imageUrl":"/pekefe-dut-pekmezi-kavanoz-tr.jpg","buttonText":"Koleksiyonu İncele","buttonLink":"/kategoriler"}`,
  mapCoordinates: ""
};

const CMSContext = createContext<CMSContextType | undefined>(undefined);

export interface CMSProviderProps {
  children: React.ReactNode;
  initialCMSData?: CMSData | null;
  initialPages?: Page[] | null;
}

function parseCMSData(data: any): any {
  if (!data) return data;
  const copy = { ...data };
  if (copy.companyName && copy.companyName.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(copy.companyName);
      copy.companyNameRaw = copy.companyName;
      copy.companyName = parsed.name || "";
      copy.companyVkn = parsed.vkn || "";
      copy.companyTaxOffice = parsed.taxOffice || "";
      copy.companyMersis = parsed.mersis || "";
    } catch (e) {
      copy.companyVkn = "";
      copy.companyTaxOffice = "";
      copy.companyMersis = "";
    }
  } else {
    copy.companyVkn = "";
    copy.companyTaxOffice = "";
    copy.companyMersis = "";
  }
  return copy;
}

export function CMSProvider({ children, initialCMSData, initialPages }: CMSProviderProps) {
  const [cmsData, setCmsData] = useState<CMSData>(() => parseCMSData(initialCMSData || defaultCMSData));
  const [pages, setPages] = useState<Page[]>(initialPages || []);
  const locale = 'tr'; // hardcoded for admin panel

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const cached = localStorage.getItem("pekefe_cms_cached_data");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          Promise.resolve().then(() => setCmsData(parseCMSData(parsed)));
        }
      }
    } catch (e) {}
  }, []);

  const fetchCMSData = async () => {
    try {
      const res = await fetch(`/api/settings?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data && typeof data === 'object' && !data.error) {
        const parsed = parseCMSData(data);
        setCmsData(parsed);
        if (typeof window !== "undefined") {
          try { localStorage.setItem("pekefe_cms_cached_data", JSON.stringify(parsed)); } catch (e) {}
        }
      }
    } catch (err) { console.error(err); }
  };

  const fetchPages = async () => {
    // Silently skip if no API endpoint
  };

  // Sync state when SSR-provided props change
  useEffect(() => {
    if (initialCMSData) {
      setCmsData(parseCMSData(initialCMSData));
    }
  }, [initialCMSData]);

  useEffect(() => {
    if (initialPages && initialPages.length > 0) {
      setPages(initialPages);
    }
  }, [initialPages]);

  // Always fetch fresh data from API on mount
  useEffect(() => {
    fetchCMSData();
  }, []);

  const updateCMSData = async (newData: Partial<CMSData>) => {
    const updated = { ...cmsData, ...newData };
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP ${res.status}`);
    }
    await fetchCMSData();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("settings-updated"));
      try {
        localStorage.setItem("pekefe_settings_updated", String(Date.now()));
      } catch {}
    }
  };


  const toggleMaintenance = async () => {
    await updateCMSData({ maintenanceMode: !cmsData.maintenanceMode });
  };

  // Dile göre otomatik içerik getiren yardımcı fonksiyon
  const getT = (field: string) => {
    const localizedKey = `${field}_${locale}`;
    return cmsData[localizedKey] || cmsData[field];
  };

  return (
    <CMSContext.Provider value={{ cmsData, pages, updateCMSData, toggleMaintenance, fetchPages, getT }}>
      {children}
    </CMSContext.Provider>
  );
}

export function useCMS() {
  const context = useContext(CMSContext);
  if (!context) {
    return {
      cmsData: defaultCMSData,
      pages: [],
      updateCMSData: () => {},
      toggleMaintenance: () => {},
      fetchPages: async () => {},
      getT: (field: string) => defaultCMSData[field],
    };
  }
  return context;
}
