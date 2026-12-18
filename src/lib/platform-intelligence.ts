import type { ProductTruthRecord } from '@/lib/product-truth';

/**
 * PEKEFE PLATFORM INTELLIGENCE (Bölüm 8)
 *
 * 10 sosyal medya platformu için:
 * - Gerçek API durumu şeffaflığı (API olmayan platformlar ASLA bağlı/otomatik yayınlı gösterilmez)
 * - Her platformun kullanıcı davranışına özel özgün içerik şeması ve üreticisi
 * - YouTube @pekefeispir belgesel/timestamps + maks. 3–4 kelimelik thumbnail standardı
 */

export type SocialPlatformId =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'tiktok'
  | 'x'
  | 'threads'
  | 'pinterest'
  | 'linkedin'
  | 'whatsapp'
  | 'googleBusiness';

export interface PlatformCapabilitySpec {
  id: SocialPlatformId;
  name: string;
  handle: string;
  formats: string[];
  apiStatus: 'REAL_API' | 'WEBHOOK_ONLY' | 'CONTENT_ONLY';
  apiStatusLabel: string;
  supportsAutoPublish: boolean;
  supportsInsights: boolean;
  notes: string;
}

export const PLATFORM_CAPABILITIES: PlatformCapabilitySpec[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    handle: '@pekefe.ispir',
    formats: ['Feed 1080×1350 (4:5)', 'Kare 1080×1080', 'Carousel 4:5', 'Story 1080×1920', 'Reels 9:16'],
    apiStatus: 'REAL_API',
    apiStatusLabel: 'Meta Graph API v21 (Aktif)',
    supportsAutoPublish: true,
    supportsInsights: true,
    notes: 'Post ve Story doğrudan Meta Graph API v21 üzerinden yayınlanır; yönetici onayı zorunludur.',
  },
  {
    id: 'facebook',
    name: 'Facebook Sayfa',
    handle: 'Pekefe İspir Yöresel Ürünler',
    formats: ['Yatay 1200×630', 'Kare 1080×1080', 'Story 9:16', 'Reels'],
    apiStatus: 'REAL_API',
    apiStatusLabel: 'Meta Graph API v21 (Aktif)',
    supportsAutoPublish: true,
    supportsInsights: true,
    notes: 'System User token otomatik Page Access Token’a dönüştürülerek yayınlanır.',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp Business',
    handle: '+90 537 440 85 70',
    formats: ['Kare Kart 1080×1080', 'Katalog / Ürün Bilgilendirme'],
    apiStatus: 'REAL_API',
    apiStatusLabel: 'Meta Cloud API / wa.me (Aktif)',
    supportsAutoPublish: true,
    supportsInsights: false,
    notes: 'Müşteri hattı +90 537 440 85 70 (wa.me); Meta Cloud API otomasyon hattı +90 531 967 54 73.',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    handle: '@pekefeispir',
    formats: ['Uzun Video 1920×1080', 'Shorts 1080×1920', 'Thumbnail 1280×720 (≤4 kelime)'],
    apiStatus: 'WEBHOOK_ONLY',
    apiStatusLabel: 'İçerik Hazır (Doğrudan API Yok · Opsiyonel Webhook)',
    supportsAutoPublish: false,
    supportsInsights: false,
    notes: 'YouTube Data API OAuth bağlı değildir; SEO açıklaması, timestamps ve kapak hazırlanır.',
  },
  {
    id: 'googleBusiness',
    name: 'Google Business Profile',
    handle: 'PEKEFE İspir Yöresel Ürünler',
    formats: ['Yatay 1200×900 (4:3)', 'Yerel İşletme Güncellemesi'],
    apiStatus: 'WEBHOOK_ONLY',
    apiStatusLabel: 'İçerik Hazır (Doğrudan API Yok · Opsiyonel Webhook)',
    supportsAutoPublish: false,
    supportsInsights: false,
    notes: 'GBP API bağlı değildir; yerel SEO metni ve görseli manuel veya webhook ile yayınlanır.',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    handle: '@pekefeispir',
    formats: ['Dikey Video 1080×1920 (9:16)', 'ASMR / Üretim Hikâyesi'],
    apiStatus: 'CONTENT_ONLY',
    apiStatusLabel: 'İçerik & Senaryo Hazır (Doğrudan API Yok)',
    supportsAutoPublish: false,
    supportsInsights: false,
    notes: 'TikTok Content Posting API bağlı değildir; doku/ASMR senaryosu ve kapak hazırlanır.',
  },
  {
    id: 'x',
    name: 'X (Twitter)',
    handle: '@pekefe',
    formats: ['Tekil Gönderi (≤280 krk)', 'Bilgilendirici Flood (3–5 tweet)'],
    apiStatus: 'CONTENT_ONLY',
    apiStatusLabel: 'Metin & Flood Hazır (Doğrudan API Yok)',
    supportsAutoPublish: false,
    supportsInsights: false,
    notes: 'X API bağlı değildir; metin odaklı kısa gönderi ve flood üretilir.',
  },
  {
    id: 'threads',
    name: 'Threads',
    handle: '@pekefe.ispir',
    formats: ['Kısa Sohbet Gönderisi', '4:5 Görsel Eşlikli'],
    apiStatus: 'CONTENT_ONLY',
    apiStatusLabel: 'Sohbet Metni Hazır (Doğrudan API Yok)',
    supportsAutoPublish: false,
    supportsInsights: false,
    notes: 'Threads API bağlı değildir; samimi, hashtagsiz sohbet metni üretilir.',
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    handle: 'PEKEFE İspir',
    formats: ['Dikey Pin 1000×1500 (2:3)'],
    apiStatus: 'CONTENT_ONLY',
    apiStatusLabel: 'Pin & SEO Metni Hazır (Doğrudan API Yok)',
    supportsAutoPublish: false,
    supportsInsights: false,
    notes: 'Pinterest API bağlı değildir; 2:3 Pin görseli, pano önerisi ve tarif/SEO açıklaması üretilir.',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    handle: 'PEKEFE Geleneksel Ürünler',
    formats: ['Kurumsal Kart 1200×627', 'Marka & Üretim Hikâyesi'],
    apiStatus: 'CONTENT_ONLY',
    apiStatusLabel: 'Kurumsal Metin Hazır (Doğrudan API Yok)',
    supportsAutoPublish: false,
    supportsInsights: false,
    notes: 'LinkedIn API bağlı değildir; kurumsal marka hikâyesi ve B2B güven metni üretilir.',
  },
];

export interface ExtendedPlatformsContent {
  tiktok: {
    hook0_2s: string;
    asmrAndVisualFlow: string;
    voiceoverScript: string;
    caption: string;
    hashtags: string[];
  };
  x: {
    singlePost: string;
    thread: string[];
  };
  threads: {
    postText: string;
    conversationPrompt: string;
  };
  pinterest: {
    pinTitle: string;
    pinDescription: string;
    boardSuggestion: string;
    keywords: string[];
    linkUrl: string;
  };
  linkedin: {
    headline: string;
    postText: string;
    hashtags: string[];
  };
}

export function enforceYoutubeThumbnailWordLimit(text: string, maxWords = 4): string {
  const words = String(text || '')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return words.slice(0, maxWords).join(' ') || "İspir'in Gerçek Mirası";
}

export function buildDefaultYoutubeTimestamps(productName: string): string {
  return [
    '00:00 İspir ve Çoruh Vadisi’nden Başlangıç',
    `00:25 ${productName} Neden Farklı?`,
    '01:10 Geleneksel Üretim ve Ustalık Detayları',
    '02:05 Servis, Tüketim ve Saklama Önerileri',
    '02:45 PEKEFE İspir Hikâyesi ve İletişim',
  ].join('\n');
}

export function buildFallbackExtendedPlatforms(params: {
  productName: string;
  productUrl: string;
  hook: string;
  truth: ProductTruthRecord | null;
}): ExtendedPlatformsContent {
  const { productName, productUrl, hook, truth } = params;
  const origin = truth?.geographicalOrigin || 'İspir / Erzurum';
  const method =
    truth?.productionMethod && !/NEEDS_VERIFICATION/i.test(truth.productionMethod)
      ? truth.productionMethod
      : `${origin} geleneksel üretim kültürüyle katkısız hazırlanır.`;
  const serving =
    truth?.servingSuggestions?.find((s) => !/NEEDS_VERIFICATION/i.test(s)) ||
    'Geleneksel kahvaltı ve seçkin Anadolu sofralarında özenle servis edilir.';
  const story =
    truth?.verifiedBrandStory ||
    `2014'ten beri Erzurum İspir ve Çoruh Vadisi'nin geleneksel mutfak kültürünü sofralara taşıyoruz.`;

  return {
    tiktok: {
      hook0_2s: `${hook} (Yakın plan doku & doğal ses açılışı)`,
      asmrAndVisualFlow: `0-2sn: Kavanoz/paket açılış sesi ve makro doku · 2-10sn: Servis anı ve doğal gün ışığında detay · 10-18sn: Sofrada sunum + "İspir'den Gelen Gelenek" kapanışı.`,
      voiceoverScript: `${hook} ${method} ${serving} Detaylar pekefe.com'da.`,
      caption: `${hook}\n${origin} geleneksel ustalığıyla ${productName}.`,
      hashtags: ['#pekefe', '#ispir', '#yoresellezzetler', '#anadolumutfagi', '#gelenekseluretim'],
    },
    x: {
      singlePost: `${hook}\n\n${origin} mutfak kültüründen ${productName}. ${serving}\n\nİspir'den Gelen Gelenek · ${productUrl}`.slice(0, 278),
      thread: [
        `1/3 ${hook}`,
        `2/3 ${method} PEKEFE olarak 2014'ten beri bu coğrafyanın üretim gerçekliğine sadık kalıyoruz.`,
        `3/3 Servis notu: ${serving}\n\nÜrünün hikâyesini incelemek için: ${productUrl}`,
      ],
    },
    threads: {
      postText: `${hook}\n\nBizce bir yöresel ürünü özel kılan şey sadece tadı değil, geldiği toprağın ve emeğin hikâyesidir. ${productName} için ${origin} geleneğini bozmadan çalışıyoruz.`,
      conversationPrompt: `Siz sofranızda en çok hangi geleneksel İspir lezzetini özlersiniz?`,
    },
    pinterest: {
      pinTitle: `${productName} | ${origin} Geleneksel Gastronomi & Servis Rehberi`.slice(0, 96),
      pinDescription: `${story} ${serving} PEKEFE Geleneksel Ürünler ile İspir ve Çoruh Vadisi’nin doğal lezzetlerini keşfedin.`.slice(0, 480),
      boardSuggestion: 'Anadolu Yöresel Gastronomi & İspir Sofrası',
      keywords: ['İspir yöresel ürünler', productName, 'Anadolu gastronomisi', 'PEKEFE', 'geleneksel sofra'],
      linkUrl: productUrl,
    },
    linkedin: {
      headline: `Yerel Gastronomi Mirasını Sürdürülebilir Marka Değerine Dönüştürmek: ${productName}`,
      postText: [
        `Anadolu'nun yöresel gıda mirası, ancak şeffaf üretim standartları ve coğrafi kimliğe saygıyla gelecek kuşaklara taşınabilir.`,
        '',
        `PEKEFE Geleneksel Ürünler olarak 2014'ten bu yana Erzurum İspir ve Çoruh Vadisi'nde yerel üretim ustalığını koruyor; ${productName} özelinde de ${method.toLowerCase()}`,
        '',
        `Fiyat rekabeti yerine köken, ustalık ve güven odaklı bir gastronomi markası inşa etmeye devam ediyoruz.`,
        '',
        `Kurumsal hikâyemiz ve ürün seçkimiz: ${productUrl}`,
      ].join('\n'),
      hashtags: ['#PEKEFE', '#Gastronomi', '#YerelÜretim', '#MarkaHikayesi', '#AnadoluMirası'],
    },
  };
}

export function normalizeExtendedPlatforms(
  parsed: any,
  fallback: ExtendedPlatformsContent,
  cleanFn: (s?: string) => string
): ExtendedPlatformsContent {
  return {
    tiktok: {
      hook0_2s: cleanFn(parsed?.tiktok?.hook0_2s || fallback.tiktok.hook0_2s),
      asmrAndVisualFlow: cleanFn(parsed?.tiktok?.asmrAndVisualFlow || fallback.tiktok.asmrAndVisualFlow),
      voiceoverScript: cleanFn(parsed?.tiktok?.voiceoverScript || fallback.tiktok.voiceoverScript),
      caption: cleanFn(parsed?.tiktok?.caption || fallback.tiktok.caption),
      hashtags:
        Array.isArray(parsed?.tiktok?.hashtags) && parsed.tiktok.hashtags.length
          ? parsed.tiktok.hashtags.map((h: any) => String(h))
          : fallback.tiktok.hashtags,
    },
    x: {
      singlePost: cleanFn(parsed?.x?.singlePost || fallback.x.singlePost).slice(0, 280),
      thread:
        Array.isArray(parsed?.x?.thread) && parsed.x.thread.length
          ? parsed.x.thread.map((t: any) => cleanFn(String(t)).slice(0, 280))
          : fallback.x.thread,
    },
    threads: {
      postText: cleanFn(parsed?.threads?.postText || fallback.threads.postText),
      conversationPrompt: cleanFn(parsed?.threads?.conversationPrompt || fallback.threads.conversationPrompt),
    },
    pinterest: {
      pinTitle: cleanFn(parsed?.pinterest?.pinTitle || fallback.pinterest.pinTitle).slice(0, 100),
      pinDescription: cleanFn(parsed?.pinterest?.pinDescription || fallback.pinterest.pinDescription).slice(0, 500),
      boardSuggestion: cleanFn(parsed?.pinterest?.boardSuggestion || fallback.pinterest.boardSuggestion),
      keywords:
        Array.isArray(parsed?.pinterest?.keywords) && parsed.pinterest.keywords.length
          ? parsed.pinterest.keywords.map((k: any) => String(k))
          : fallback.pinterest.keywords,
      linkUrl: fallback.pinterest.linkUrl,
    },
    linkedin: {
      headline: cleanFn(parsed?.linkedin?.headline || fallback.linkedin.headline),
      postText: cleanFn(parsed?.linkedin?.postText || fallback.linkedin.postText),
      hashtags:
        Array.isArray(parsed?.linkedin?.hashtags) && parsed.linkedin.hashtags.length
          ? parsed.linkedin.hashtags.map((h: any) => String(h))
          : fallback.linkedin.hashtags,
    },
  };
}
