/**
 * PEKEFE VISUAL INTELLIGENCE — 16 Profesyonel Düzenlenebilir Tasarım Şablonu & Visual Brand Book Paleti
 * (Master Prompt Bölüm 3, 4 ve 9)
 */

export type VisualTemplateId =
  | 'premium-product-post'
  | 'product-carousel'
  | 'editorial-8-carousel'
  | 'grid-carousel-7'
  | 'cream-grid-7'
  | 'illustrated-3-stages'
  | 'desktop-mobile-showcase'
  | 'checklist-reel-card'
  | 'brand-story'
  | 'ispir-heritage'
  | 'traditional-production'
  | 'artisan-portrait'
  | 'educational-infographic'
  | 'customer-testimonial'
  | 'product-launch'
  | 'seasonal-campaign'
  | 'instagram-story'
  | 'reels-cover'
  | 'youtube-thumbnail'
  | 'youtube-documentary-cover'
  | 'pinterest-pin'
  | 'corporate-announcement';

export interface VisualTemplateSpec {
  id: VisualTemplateId;
  name: string;
  turkishName: string;
  platform: string;
  width: number;
  height: number;
  aspect: string;
  defaultEyebrow: string;
  defaultCta: string;
  maxHeadlineWords?: number;
  layoutKind:
    | 'portrait-card'
    | 'editorial-carousel-8'
    | 'grid-carousel-7'
    | 'cream-grid-7'
    | 'illustrated-3-stages'
    | 'desktop-mobile-split'
    | 'checklist-card'
    | 'story-vertical'
    | 'landscape-split'
    | 'youtube-thumb'
    | 'pinterest-vertical';
  description: string;
}

export const PEKEFE_VISUAL_TEMPLATES: VisualTemplateSpec[] = [
  {
    id: 'premium-product-post',
    name: 'Premium Product Post',
    turkishName: 'Premium Ürün Vitrini',
    platform: 'Instagram Feed',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'PEKEFE · İSPİR 2014',
    defaultCta: 'Keşfet · pekefe.com',
    layoutKind: 'portrait-card',
    description: 'Ana ürün vitrini, kanca başlığı ve gerçek ürün fotoğrafı kompozisyonu.',
  },
  {
    id: 'product-carousel',
    name: 'Product Carousel',
    turkishName: 'Ürün Karusel Slaytı',
    platform: 'Instagram Carousel',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'KAYDIR & KEŞFET · 01',
    defaultCta: 'Detaylar için kaydır →',
    layoutKind: 'portrait-card',
    description: 'Çok slaytlı ürün hikâyesi ve fark anlatımı için düzenli karusel şablonu.',
  },
  {
    id: 'editorial-8-carousel',
    name: '8-Slide Editorial Carousel',
    turkishName: '8 Slaytlı Viral Rehber',
    platform: 'Instagram 8-Slayt Carousel',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'İSPİR REÇETE REHBERİ · 01/08',
    defaultCta: 'Kaydet & Yoruma Anahtar Kelimeyi Yaz →',
    layoutKind: 'editorial-carousel-8',
    description: 'Kapak kancası, 5 kanıt kartı (01/05–05/05), 4 adımlı özet ve yorum DM kapanışından oluşan 8 slaytlık Instagram serisi.',
  },
  {
    id: 'desktop-mobile-showcase',
    name: 'Desktop + Mobile Build Showcase',
    turkishName: 'Masaüstü + Mobil Vitrin',
    platform: 'Instagram Reels / Post',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'MASAÜSTÜ + MOBİL VİTRİN · PEKEFE.COM',
    defaultCta: 'Yoruma Anahtar Kelimeyi Yaz →',
    layoutKind: 'desktop-mobile-split',
    description: 'Masaüstü tarayıcı ve mobil telefon çerçevesini eşzamanlı sunan, bilet/künye özetli ve çıkartma rozetli vitrin şablonu.',
  },
  {
    id: 'grid-carousel-7',
    name: '7-Slide Dark/Light Grid Carousel',
    turkishName: '7 Slaytlı Dark/Light Grid',
    platform: 'Instagram 7-Slayt Carousel',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'PEKEFE · İSPİR 2014',
    defaultCta: 'Yoruma Anahtar Kelimeyi Yaz →',
    layoutKind: 'grid-carousel-7',
    description: 'Koyu ve açık ızgara zeminde macOS tarayıcı maketleriyle ürün kanıtlarını sunan, 7. slaytta takip & DM CTA ile biten seri.',
  },
  {
    id: 'illustrated-3-stages',
    name: '3-Stage Illustrated Editorial Series',
    turkishName: '3 Aşamada İspir (İllüstrasyon)',
    platform: 'Instagram 3-Slayt Carousel / Reels',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'İSPİR ÜRETİM HİKÂYESİ',
    defaultCta: 'Yoruma Anahtar Kelimeyi Yaz →',
    layoutKind: 'illustrated-3-stages',
    description: 'El çizimi mürekkep & suluboya oda perspektifi, 1/3–3/3 sayaç rozeti ve beyaz hap altyazı diliyle 3 aşamalı İspir serisi.',
  },
  {
    id: 'cream-grid-7',
    name: '7-Slide Cream Grid 5-Pillars Carousel',
    turkishName: '5 Fark · 7 Slayt (Krem Izgara)',
    platform: 'Instagram 7-Slayt Carousel',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'İSPİR ÜRETİM REHBERİ',
    defaultCta: 'Yoruma Anahtar Kelimeyi Yaz →',
    layoutKind: 'cream-grid-7',
    description: 'Krem kare ızgara, büyük filigran sayaç (01–05), sert gölgeli vitrin kartı ve 5 tikli rozetle 7 slaytlık rehber.',
  },
  {
    id: 'checklist-reel-card',
    name: 'Checklist Progress Card',
    turkishName: '7 Noktalı Bilgi & İtiraz Kartı',
    platform: 'Instagram Carousel / Reels',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: '1 · GERÇEK İSPİR REHBERİ',
    defaultCta: 'Kaydet & Yoruma Anahtar Kelimeyi Yaz →',
    layoutKind: 'checklist-card',
    description: 'Üstte 7 noktalı ilerleme çubuğu, tek soru kancası, 3 onaylı check-list maddesi ve yorum CTA’sı.',
  },
  {
    id: 'brand-story',
    name: 'Brand Story',
    turkishName: 'Marka Hikâyesi',
    platform: 'Instagram / Facebook',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'İSPİR’DEN GELEN GELENEK · 2014',
    defaultCta: 'Hikâyemizi Keşfet → pekefe.com',
    layoutKind: 'portrait-card',
    description: 'PEKEFE 2014 kuruluş felsefesi, aile ustalığı ve kültürel miras anlatımı.',
  },
  {
    id: 'ispir-heritage',
    name: 'Ispir Heritage',
    turkishName: 'İspir & Çoruh Mirası',
    platform: 'Instagram / Pinterest',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'ÇORUH VADİSİ · COĞRAFİ MİRAS',
    defaultCta: 'Coğrafyanın İzinde → pekefe.com',
    layoutKind: 'portrait-card',
    description: 'İspir coğrafyası, yüksek rakım, iklim ve yöresel gastronomi kültürü.',
  },
  {
    id: 'traditional-production',
    name: 'Traditional Production',
    turkishName: 'Geleneksel Üretim Gerçeği',
    platform: 'Instagram / Facebook',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'DOĞRULANMIŞ ÜRETİM SÜRECİ',
    defaultCta: 'Üretim Kültürümüzü İncele →',
    layoutKind: 'portrait-card',
    description: 'Visual Truth uyumlu, gerçek üretim aşamasını anlatan belgesel kart.',
  },
  {
    id: 'artisan-portrait',
    name: 'Artisan Portrait',
    turkishName: 'Ustalık & Emek Portresi',
    platform: 'Instagram / LinkedIn',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'USTALIK VE EMEK · PEKEFE',
    defaultCta: 'Emeğin Hikâyesi → pekefe.com',
    layoutKind: 'portrait-card',
    description: 'Gerçek üretici ve zanaatkâr anlatımı için sıcak editoryal portre kartı.',
  },
  {
    id: 'educational-infographic',
    name: 'Educational Infographic',
    turkishName: 'Bilgilendirici İnfografik',
    platform: 'Instagram / Pinterest',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'GASTRONOMİ REHBERİ · BİLİYOR MUYDUNUZ?',
    defaultCta: 'Kaydet & Paylaş · pekefe.com',
    layoutKind: 'portrait-card',
    description: 'Brix, HMF, saklama koşulları ve ürün farkları için yüksek kaydetmeli infografik.',
  },
  {
    id: 'customer-testimonial',
    name: 'Customer Testimonial',
    turkishName: 'Gerçek Müşteri Deneyimi',
    platform: 'Instagram / Facebook',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'DOĞRULANMIŞ SOFRA DENEYİMİ',
    defaultCta: 'Siz de Keşfedin → pekefe.com',
    layoutKind: 'portrait-card',
    description: 'Yalnızca gerçek ve doğrulanmış müşteri yorumları için sade alıntı tasarımı.',
  },
  {
    id: 'product-launch',
    name: 'Product Launch',
    turkishName: 'Yeni Ürün / İlk Hasat',
    platform: 'Instagram / WhatsApp',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'YENİ MAHSUL · İLK HASAT',
    defaultCta: 'İlk Hasadı Keşfet → pekefe.com',
    layoutKind: 'portrait-card',
    description: 'Yeni ürün veya sezonun ilk hasadı için premium lansman kartı (fiyatsız).',
  },
  {
    id: 'seasonal-campaign',
    name: 'Seasonal Campaign',
    turkishName: 'Sezonluk Özel Seçki',
    platform: 'Instagram / Facebook',
    width: 1080,
    height: 1350,
    aspect: '4:5',
    defaultEyebrow: 'SEZONLUK SEÇKİ · PEKEFE İSPİR',
    defaultCta: 'Seçkiyi İncele → pekefe.com',
    layoutKind: 'portrait-card',
    description: 'Bayram, kış sofrası veya özel gün seçkileri için pazaryeri dili olmayan lüks kart.',
  },
  {
    id: 'instagram-story',
    name: 'Instagram Story',
    turkishName: 'Instagram Hikâye (9:16)',
    platform: 'Instagram Story',
    width: 1080,
    height: 1920,
    aspect: '9:16',
    defaultEyebrow: 'PEKEFE · HİKÂYE',
    defaultCta: 'Bağlantıya Dokun & Keşfet →',
    layoutKind: 'story-vertical',
    description: 'Üst/alt güvenli alan korumalı 9:16 dikey hikâye tasarımı.',
  },
  {
    id: 'reels-cover',
    name: 'Reels Cover',
    turkishName: 'Reels / TikTok Kapak',
    platform: 'Instagram Reels / TikTok',
    width: 1080,
    height: 1920,
    aspect: '9:16',
    defaultEyebrow: 'İSPİR’DEN KISA HİKÂYE · REELS',
    defaultCta: 'İzlemek İçin Dokun →',
    layoutKind: 'story-vertical',
    description: '4:5 profil ızgarasında ortalanan güvenli alanlı dikey video kapağı.',
  },
  {
    id: 'youtube-thumbnail',
    name: 'YouTube Thumbnail',
    turkishName: 'YouTube Kapak (Maks. 4 Kelime)',
    platform: 'YouTube (@pekefeispir)',
    width: 1280,
    height: 720,
    aspect: '16:9',
    defaultEyebrow: 'PEKEFE İSPİR',
    defaultCta: '@pekefeispir',
    maxHeadlineWords: 4,
    layoutKind: 'youtube-thumb',
    description: 'Abartısız, sıfır clickbait, en fazla 3–4 kelimelik sinematik YouTube kapağı.',
  },
  {
    id: 'youtube-documentary-cover',
    name: 'YouTube Documentary Cover',
    turkishName: 'YouTube Belgesel Kapağı',
    platform: 'YouTube (@pekefeispir)',
    width: 1920,
    height: 1080,
    aspect: '16:9',
    defaultEyebrow: 'BELGESEL · ÇORUH VADİSİ',
    defaultCta: 'PEKEFE BELGESEL SERİSİ',
    maxHeadlineWords: 4,
    layoutKind: 'youtube-thumb',
    description: 'Uzun metraj üretim hikâyesi ve röportajlar için 1920×1080 sinematik kapak.',
  },
  {
    id: 'pinterest-pin',
    name: 'Pinterest Pin',
    turkishName: 'Pinterest Gastronomi Pini',
    platform: 'Pinterest',
    width: 1000,
    height: 1500,
    aspect: '2:3',
    defaultEyebrow: 'ANADOLU GASTRONOMİSİ · İSPİR',
    defaultCta: 'Tarif & Ürün Detayı → pekefe.com',
    layoutKind: 'pinterest-vertical',
    description: '2:3 dikey arama odaklı tarif, servis fikri ve yöresel ürün pini.',
  },
  {
    id: 'corporate-announcement',
    name: 'Corporate Announcement',
    turkishName: 'Kurumsal & B2B Duyuru',
    platform: 'LinkedIn / Facebook',
    width: 1200,
    height: 627,
    aspect: '1.91:1',
    defaultEyebrow: 'PEKEFE KURUMSAL · 2014’TEN BERİ',
    defaultCta: 'Kurumsal Hikâyemiz → pekefe.com',
    layoutKind: 'landscape-split',
    description: 'LinkedIn ve kurumsal iş ortaklıkları için vakur yatay duyuru kartı.',
  },
];

export function getVisualTemplateSpec(id?: string | null): VisualTemplateSpec | null {
  if (!id) return null;
  return PEKEFE_VISUAL_TEMPLATES.find((t) => t.id === id) || null;
}

/**
 * PEKEFE Visual Brand Book Resmi 5 Tema Varyantı
 * Kestane Kahvesi #493326 · Güneş Kehribarı #C58B32 · Keten Kremi #F2EBDD · Koyu Antrasit #292A28 · Toprak #B69A76
 */
export const PEKEFE_CAROUSEL_8_SLIDE_LABELS = [
  '01 · Kapak Kancası',
  '02 · 01/05 Köken',
  '03 · 02/05 Yöntem',
  '04 · 03/05 Saflık',
  '05 · 04/05 Sunum',
  '06 · 05/05 Saklama',
  '07 · 4 Adım Özeti',
  '08 · Yorum CTA',
] as const;

export const PEKEFE_GRID_7_SLIDE_LABELS = [
  '01 · Kapak (Koyu Grid)',
  '02 · 01/05 Köken (Koyu)',
  '03 · 02/05 Üretim (Açık)',
  '04 · 03/05 Saflık (Koyu)',
  '05 · 04/05 Sunum (Açık)',
  '06 · 05/05 Güvence (Koyu)',
  '07 · Takip & DM CTA (Açık)',
] as const;

export const PEKEFE_ILLUSTRATED_3_STAGE_LABELS = [
  '01 · 1/3 Hasavan Kileri',
  '02 · 2/3 Güneş Atölyesi',
  '03 · 3/3 Sofraya Galeri',
] as const;

export const PEKEFE_CREAM_GRID_7_LABELS = [
  '01 · Kapak (5 Fark)',
  '02 · 01/05 Köken',
  '03 · 02/05 İşlem',
  '04 · 03/05 Saflık',
  '05 · 04/05 Saklama',
  '06 · 05/05 Güvence',
  '07 · Rehber & DM CTA',
] as const;

export const PEKEFE_BRAND_THEMES = [
  { label: 'Kestane Editoryal', dot: 'bg-[#493326]' },
  { label: 'Keten Kremi', dot: 'bg-[#F2EBDD] border border-[#B69A76]' },
  { label: 'Koyu Antrasit', dot: 'bg-[#292A28]' },
  { label: 'Toprak & Kehribar', dot: 'bg-[#B69A76]' },
  { label: 'Yayla Orman (Yardımcı)', dot: 'bg-[#234232]' },
] as const;
