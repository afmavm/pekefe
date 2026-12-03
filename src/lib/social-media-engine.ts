import { prisma, withTimeout } from '@/lib/prisma';
import { WhatsAppNotificationService } from '@/lib/whatsapp-service';
import { slugifyTr } from '@/lib/category-utils';
import { resolveWebRetailPrice } from '@/lib/pricing-resolver';
import fs from 'fs';
import path from 'path';

const INTEGRATION_ID = 'pekefe-social-media-engine';
const LOCAL_STORE_PATH = path.join(process.cwd(), 'data', 'social_media_engine.json');
const SITE_URL = 'https://www.pekefe.com';
const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

export interface SocialProductInput {
  id: string;
  name: string;
  slug?: string;
  category?: string;
  price?: number;
  image?: string;
  desc?: string;
  shortDesc?: string;
}

export interface SocialPackVisuals {
  instagramPost: string;
  instagramStory1: string;
  instagramStory2: string;
  instagramStory3: string;
  instagramReelsCover: string;
  facebookPost: string;
  whatsappCard: string;
  youtubeShortsCover: string;
  googleBusinessPost: string;
}

export function buildSocialVisualUrls(packId: string, absolute = false): SocialPackVisuals {
  const prefix = absolute ? SITE_URL : '';
  const enc = encodeURIComponent(packId);
  return {
    instagramPost: `${prefix}/api/social-media/visual?packId=${enc}&format=ig-post`,
    instagramStory1: `${prefix}/api/social-media/visual?packId=${enc}&format=ig-story-1`,
    instagramStory2: `${prefix}/api/social-media/visual?packId=${enc}&format=ig-story-2`,
    instagramStory3: `${prefix}/api/social-media/visual?packId=${enc}&format=ig-story-3`,
    instagramReelsCover: `${prefix}/api/social-media/visual?packId=${enc}&format=ig-reels`,
    facebookPost: `${prefix}/api/social-media/visual?packId=${enc}&format=fb-post`,
    whatsappCard: `${prefix}/api/social-media/visual?packId=${enc}&format=wa-card`,
    youtubeShortsCover: `${prefix}/api/social-media/visual?packId=${enc}&format=yt-shorts`,
    googleBusinessPost: `${prefix}/api/social-media/visual?packId=${enc}&format=gbp-post`,
  };
}

export type SocialTone = 'viral' | 'heritage' | 'promo' | 'luxury' | 'ugc';

export interface AiGeneratedVisualItem {
  id: string;
  url: string;
  format: string;
  style: string;
  mode: 'branded' | 'scene-only';
  provider: 'google-gemini' | 'google-imagen' | 'flux-free';
  prompt: string;
  createdAt: string;
}

export interface GeneratedSocialPack {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productUrl: string;
  productImage: string;
  productPrice: number;
  productCategory: string;
  generatedBy: 'gemini' | 'template';
  modelUsed?: string;
  tone?: SocialTone;
  customBrief?: string;
  aiScenePrompt?: string;
  aiGeneratedVisuals?: AiGeneratedVisualItem[];
  createdAt: string;
  visuals?: SocialPackVisuals;
  instagram: {
    post: {
      hook: string;
      caption: string;
      hashtags: string[];
      cta: string;
    };
    story: {
      slides: Array<{
        slideNo: number;
        type: 'hook' | 'benefit' | 'cta';
        headline: string;
        body: string;
        stickerSuggestion: string;
      }>;
    };
    reels: {
      hook0_3s: string;
      body3_15s: string;
      cta15_25s: string;
      visualDirection: string;
      caption: string;
      hashtags: string[];
    };
  };
  facebook: {
    hook: string;
    postText: string;
    questionForEngagement: string;
    hashtags: string[];
    linkUrl: string;
  };
  whatsapp: {
    broadcastText: string;
    statusCaption: string;
    waShareUrl: string;
  };
  youtube: {
    shortsTitle: string;
    seoDescription: string;
    script0_30s: string;
    tags: string[];
  };
  googleBusiness: {
    summary: string;
    ctaType: 'ORDER' | 'LEARN_MORE' | 'SHOP';
    ctaUrl: string;
    localKeywords: string[];
  };
  publishStatus: {
    instagramPost?: { status: 'published' | 'failed' | 'pending'; externalId?: string; message?: string; at?: string };
    instagramStory?: { status: 'published' | 'failed' | 'pending'; externalId?: string; message?: string; at?: string };
    facebookPost?: { status: 'published' | 'failed' | 'pending'; externalId?: string; message?: string; at?: string };
    whatsapp?: { status: 'published' | 'failed' | 'pending'; message?: string; at?: string };
    youtube?: { status: 'published' | 'failed' | 'pending'; message?: string; at?: string };
    googleBusiness?: { status: 'published' | 'failed' | 'pending'; message?: string; at?: string };
  };
}

export interface SocialMediaConfig {
  enabled: boolean;
  autoGenerateOnNewProduct: boolean;
  autoPublishOnNewProduct: boolean;
  instagram: {
    enabled: boolean;
    accountId: string;
    accessToken: string;
    publishPost: boolean;
    publishStory: boolean;
  };
  facebook: {
    enabled: boolean;
    pageId: string;
    pageAccessToken: string;
  };
  whatsapp: {
    enabled: boolean;
    broadcastPhones: string; // comma separated phones for auto broadcast
  };
  youtube: {
    enabled: boolean;
    channelHandle: string;
    webhookUrl: string;
  };
  googleBusiness: {
    enabled: boolean;
    locationName: string;
    webhookUrl: string;
  };
  universalWebhookUrl: string; // Optional Make.com / n8n / Zapier webhook receiving full 5-platform JSON
  packs: GeneratedSocialPack[];
}

function createDefaultSocialConfig(): SocialMediaConfig {
  return {
    enabled: true,
    autoGenerateOnNewProduct: true,
    autoPublishOnNewProduct: true,
    instagram: {
      enabled: true,
      accountId: '',
      accessToken: '',
      publishPost: true,
      publishStory: true,
    },
    facebook: {
      enabled: true,
      pageId: '',
      pageAccessToken: '',
    },
    whatsapp: {
      enabled: true,
      broadcastPhones: '',
    },
    youtube: {
      enabled: true,
      channelHandle: '@pekefe',
      webhookUrl: '',
    },
    googleBusiness: {
      enabled: true,
      locationName: 'PEKEFE İspir Yöresel Ürünler',
      webhookUrl: '',
    },
    universalWebhookUrl: '',
    packs: [],
  };
}

function readLocalStore(): Partial<SocialMediaConfig> | null {
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      return JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, 'utf-8'));
    }
  } catch {}
  return null;
}

function writeLocalStore(cfg: SocialMediaConfig): void {
  try {
    const dir = path.dirname(LOCAL_STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(cfg, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[SOCIAL] Local store write error:', err);
  }
}

async function persistSocialConfig(next: SocialMediaConfig): Promise<void> {
  writeLocalStore(next);
  try {
    await withTimeout(
      prisma.integration.upsert({
        where: { id: INTEGRATION_ID },
        update: {
          status: next.enabled ? 'active' : 'paused',
          lastSync: new Date().toISOString(),
          settings: next as any,
        },
        create: {
          id: INTEGRATION_ID,
          name: 'PEKEFE Social Media Automation',
          type: 'social',
          status: next.enabled ? 'active' : 'paused',
          lastSync: new Date().toISOString(),
          logo: 'social',
          settings: next as any,
        },
      }),
      2000,
      null
    );
  } catch (err) {
    console.warn('[SOCIAL] DB save warning:', err);
  }
}

export async function getSocialMediaConfig(): Promise<SocialMediaConfig> {
  const defaults = createDefaultSocialConfig();
  let dbData: Partial<SocialMediaConfig> | null = null;

  try {
    const row = await withTimeout(
      prisma.integration.findUnique({ where: { id: INTEGRATION_ID } }),
      1500,
      null
    );
    if (row?.settings && typeof row.settings === 'object') {
      dbData = row.settings as Partial<SocialMediaConfig>;
    }
  } catch {}

  const localData = readLocalStore();
  return {
    ...defaults,
    ...(localData || {}),
    ...(dbData || {}),
    instagram: { ...defaults.instagram, ...(localData?.instagram || {}), ...(dbData?.instagram || {}) },
    facebook: { ...defaults.facebook, ...(localData?.facebook || {}), ...(dbData?.facebook || {}) },
    whatsapp: { ...defaults.whatsapp, ...(localData?.whatsapp || {}), ...(dbData?.whatsapp || {}) },
    youtube: { ...defaults.youtube, ...(localData?.youtube || {}), ...(dbData?.youtube || {}) },
    googleBusiness: {
      ...defaults.googleBusiness,
      ...(localData?.googleBusiness || {}),
      ...(dbData?.googleBusiness || {}),
    },
    packs: (Array.isArray(dbData?.packs)
      ? dbData!.packs
      : Array.isArray(localData?.packs)
        ? localData!.packs
        : []
    ).map((p) => ({
      ...p,
      visuals: p.visuals || buildSocialVisualUrls(p.id, false),
    })),
  };
}

export async function saveSocialMediaConfig(
  patch: Partial<SocialMediaConfig>
): Promise<SocialMediaConfig> {
  const current = await getSocialMediaConfig();
  const next: SocialMediaConfig = {
    ...current,
    ...patch,
    instagram: patch.instagram ? { ...current.instagram, ...patch.instagram } : current.instagram,
    facebook: patch.facebook ? { ...current.facebook, ...patch.facebook } : current.facebook,
    whatsapp: patch.whatsapp ? { ...current.whatsapp, ...patch.whatsapp } : current.whatsapp,
    youtube: patch.youtube ? { ...current.youtube, ...patch.youtube } : current.youtube,
    googleBusiness: patch.googleBusiness
      ? { ...current.googleBusiness, ...patch.googleBusiness }
      : current.googleBusiness,
    packs: (patch.packs ?? current.packs).slice(0, 50),
  };
  await persistSocialConfig(next);
  return next;
}

function stripHtml(str = ''): string {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toAbsoluteUrl(url?: string): string {
  if (!url) return `${SITE_URL}/pekefe-dut-pekmezi-kavanoz-tr.jpg`;
  const trimmed = String(url).trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `${SITE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

function stripPriceMentions(str = ''): string {
  return String(str || '')
    .split('\n')
    .filter((line) => !/^\s*(?:💰\s*)?(?:güncel\s+)?\*?fiyat\*?\s*:/i.test(line))
    .join('\n')
    .replace(/\(\s*(?:₺\s*[\d.,]+|[\d.,]+\s*(?:TL|₺))\s*\)/gi, '')
    .replace(/(?:güncel\s+)?fiyat[ıi]?\s*:\s*(?:₺\s*[\d.,]+|[\d.,]+\s*(?:TL|₺))\.?/gi, '')
    .replace(/₺\s*\d[\d.,]*/g, '')
    .replace(/\b\d[\d.,]*\s*(?:TL|₺)\b/gi, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildTemplatePack(product: SocialProductInput): Omit<GeneratedSocialPack, 'id' | 'createdAt' | 'publishStatus'> {
  const slug = product.slug || slugifyTr(product.name || product.id);
  const productUrl = `${SITE_URL}/urun/${slug}`;
  const productImage = toAbsoluteUrl(product.image);
  const price = resolveWebRetailPrice(product);
  const category = product.category || 'İspir Yöresel Ürünler';
  const cleanSummary = stripHtml(product.shortDesc || product.desc || '').slice(0, 220) ||
    `Erzurum İspir yaylalarından geleneksel yöntemlerle, katkısız ve doğal hazırlanan ${product.name}.`;

  const lower = `${product.name} ${category} ${cleanSummary}`.toLocaleLowerCase('tr-TR');
  const isHoris = /(horis|hores|peynir helva)/i.test(lower);
  const isLegume = /(fasulye|bakliyat)/i.test(lower);
  const isDairy = !isHoris && /(kaymak|tereyağ|tereyag|peynir|süt\b|sut\b)/i.test(lower);
  const isHerb = /(reyhan|kekik|nane|baharat|çay\b|cay\b)/i.test(lower);
  const isPekmez = /(pekmez|dut\b|pestil|köme|kome|cevizli sucuk)/i.test(lower);

  const hookHeadline = isHoris
    ? `Her helva tatlı değildir: Isıtınca lif lif uzayan İspir Horis'i hiç denediniz mi?`
    : isLegume
      ? `Neden gerçek İspir fasulyesi pişerken kabuk atmaz? İşte Coğrafi İşaret sırrı!`
      : isDairy
        ? `Sıradan kahvaltılıkları unutun: Yüksek yayla sütünden gerçek İspir kuru kaymağı!`
        : isHerb
          ? `Bir tutamı tüm mutfağı sarar: İspir'in yüksek rakım mor dağ reyhanını kokladınız mı?`
          : isPekmez
            ? `Ateşte yakmadan, sadece İspir güneşinde yoğunlaştırılan gerçek lezzetle tanışın!`
            : `Market raflarındaki sıradan ürünleri unutun: ${product.name} gerçek İspir usulüyle sofranızda!`;

  const benefitBullet = isHoris
    ? `• Civil peyniri ve süt kaymağıyla hafif tuzlu kahvaltılık\n• Hafif ısıtıldığında lif lif uzayan eşsiz kıvam\n• Koruyucu ve yapay aroma içermez`
    : isLegume
      ? `• Resmî Coğrafi İşaretli hakiki İspir şeker fasulyesi\n• İnce kabuklu, pişerken kabuk atmayan ve kolay pişen yapı\n• Yeni mahsul, ilk hasat özenle seçilmiş taneler`
      : isDairy
        ? `• Erzurum İspir yayla sütlerinden geleneksel üretim\n• Katkısız, koruyucusuz saf süt aroması\n• Kahvaltılarda bal ve pekmezle eşsiz uyum`
        : isHerb
          ? `• Gölgede doğal kurutma ile korunan yoğun uçucu aroma\n• Yüksek rakım İspir dağlarından mevsiminde hasat\n• %100 doğal, katkısız ve taze paketleme`
          : `• Sıfır ilave şeker, sıfır glikoz şurubu\n• İspir'in temiz dağ güneşiyle geleneksel hazırlık\n• Koruyucu & renklendirici içermez`;

  const baseHashtags = isLegume
    ? ['#pekefe', '#ispirfasulyesi', '#cografiisaret', '#ispir', '#erzurum', '#yoreselurunler', '#sekerfasulye', '#dogallezzet', '#anadolumutfagi', '#katkisiz']
    : isHoris
      ? ['#pekefe', '#horis', '#ispirpeynirhelvasi', '#ispir', '#erzurum', '#kahvaltilik', '#yoreselurunler', '#dogallezzet', '#anadolumutfagi', '#katkisiz']
      : ['#pekefe', '#ispir', '#erzurum', '#yoreselurunler', '#dogallezzet', '#katkisiz', '#dutpekmezi', '#pestil', '#kome', '#dogalbeslenme', '#anadolumutfagi', '#gunpekmezi'];

  const igPostHook = hookHeadline;
  const igPostCaption = [
    igPostHook,
    '',
    `✨ ${cleanSummary}`,
    '',
    `✅ %100 Katkısız • Erzurum İspir Üretimi`,
    `🏔️ 2014'ten beri değişmeyen geleneksel ustalık`,
    `📦 Özenli ambalaj & Türkiye'nin her yerine hızlı kargo`,
    '',
    `👇 Sizce gerçek yöresel lezzeti sıradan olandan ayıran ilk detay nedir? Yorumlarda buluşalım!`,
    `🔗 Ürünün hikayesini ve detaylarını incelemek için profildeki bağlantıya veya pekefe.com'a göz atın: ${productUrl}`,
  ]
    .filter((l) => l !== '')
    .join('\n');

  const waBroadcast = [
    `✨ *${hookHeadline}*`,
    '',
    `*${product.name}*`,
    cleanSummary,
    '',
    `✅ %100 Doğal • Katkısız • Erzurum İspir Üretimi`,
    `🔗 Detayları İncele & Keşfet:\n${productUrl}`,
    `_PEKEFE İspir Yöresel Ürünler_`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    productId: String(product.id),
    productName: product.name,
    productSlug: slug,
    productUrl,
    productImage,
    productPrice: price,
    productCategory: category,
    generatedBy: 'template',
    instagram: {
      post: {
        hook: igPostHook,
        caption: igPostCaption,
        hashtags: baseHashtags,
        cta: `Profildeki bağlantıdan veya pekefe.com üzerinden bu eşsiz İspir lezzetini keşfedin!`,
      },
      story: {
        slides: [
          {
            slideNo: 1,
            type: 'hook',
            headline: hookHeadline.slice(0, 78),
            body: `Çoğu kişi aradaki farkı ilk lokmada anlıyor. Kaydırın ve nedenini görün.`,
            stickerSuggestion: 'Anket Çıkartması: "Daha önce denedim 😍" / "İlk kez göreceğim 👀"',
          },
          {
            slideNo: 2,
            type: 'benefit',
            headline: `Sıradan ürünlerle farkı ne?`,
            body: benefitBullet,
            stickerSuggestion: 'Emoji Kaydırıcı (🔥)',
          },
          {
            slideNo: 3,
            type: 'cta',
            headline: `Gerçek İspir farkını sofranızda yaşayın`,
            body: `Taze üretim detaylarını incelemek için aşağıdaki bağlantıya dokunun.`,
            stickerSuggestion: `Bağlantı Çıkartması → ${productUrl}`,
          },
        ],
      },
      reels: {
        hook0_3s: `"${hookHeadline}" (Yakın plan doku ve servis açılışı)`,
        body3_15s: `Erzurum İspir'in temiz dağ havasında, katkı ve koruyucu kullanmadan geleneksel yöntemlerle hazırlanıyor. ${cleanSummary.slice(0, 110)}`,
        cta15_25s: `Bu eşsiz İspir lezzetinin tüm detaylarını keşfetmek için profildeki bağlantıya dokunun veya pekefe.com'u ziyaret edin!`,
        visualDirection: '0-3sn: Yakın plan ürün dokusu / kesit · 3-10sn: Kavanoz/paket açılışı ve servis anı · 10-20sn: Sofrada sunum + PEKEFE logosu.',
        caption: `${hookHeadline}\n\n${cleanSummary}\n\n🔗 Keşfet: ${productUrl}`,
        hashtags: [...baseHashtags.slice(0, 8), '#reels', '#keşfet', '#yoreseltatlar'],
      },
    },
    facebook: {
      hook: hookHeadline,
      postText: [
        hookHeadline,
        '',
        cleanSummary,
        '',
        `2014'ten bu yana Erzurum İspir'de geleneksel üretim kültürümüze sadık kalarak; koruyucu ve katkı maddesi kullanmadan hazırlıyoruz.`,
        '',
        `Ürünü yakından incelemek ve hikayesini keşfetmek için:`,
        productUrl,
      ]
        .filter((l) => l !== '')
        .join('\n'),
      questionForEngagement: `Sizce sofrada gerçek yöresel lezzeti tek lokmada ele veren en önemli detay nedir? Yorumlarda paylaşın 👇`,
      hashtags: ['#PEKEFE', '#İspir', '#ErzurumYöresel', '#DoğalÜrünler', '#Katkısız'],
      linkUrl: productUrl,
    },
    whatsapp: {
      broadcastText: waBroadcast,
      statusCaption: `✨ ${hookHeadline} • ${product.name} 👉 ${productUrl}`,
      waShareUrl: `https://wa.me/?text=${encodeURIComponent(waBroadcast)}`,
    },
    youtube: {
      shortsTitle: `${hookHeadline.slice(0, 62)} | PEKEFE İspir #shorts`.slice(0, 95),
      seoDescription: `${product.name} neden diğerlerinden farklı?\n\n${cleanSummary}\n\n🔗 Detayları İncele: ${productUrl}\n🌐 Tüm İspir Yöresel Ürünlerimiz: ${SITE_URL}\n\n#pekefe #ispir #yoreselurunler #dogallezzet #shorts`,
      script0_30s: `[0-3sn KANCA] ${hookHeadline}\n[3-18sn GÖVDE] Erzurum İspir'in temiz dağ havasında, katkı ve koruyucu eklemeden geleneksel yöntemle hazırlanan PEKEFE ${product.name}, gerçek yöresel aromasını korur.\n[18-30sn CTA] Açıklamadaki bağlantıdan ürünü yakından inceleyebilirsiniz. Kanalımıza abone olmayı unutmayın!`,
      tags: ['pekefe', 'ispir', 'erzurum yöresel ürünler', product.name.toLowerCase(), 'doğal gıda', 'katkısız', 'yöresel lezzetler'],
    },
    googleBusiness: {
      summary: `${hookHeadline} ${cleanSummary} Erzurum İspir'den %100 katkısız üretim ve Türkiye'nin her yerine özenli ambalajla hızlı gönderim. Detaylar pekefe.com'da.`,
      ctaType: 'LEARN_MORE',
      ctaUrl: productUrl,
      localKeywords: ['Erzurum İspir yöresel ürünler', product.name, 'PEKEFE', 'katkısız doğal ürünler'],
    },
  };
}

export function buildUtmUrl(baseUrl: string, source: string, medium = 'social', campaign = 'pekefe-studio'): string {
  try {
    const u = new URL(baseUrl);
    u.searchParams.set('utm_source', source);
    u.searchParams.set('utm_medium', medium);
    u.searchParams.set('utm_campaign', campaign);
    return u.toString();
  } catch {
    return baseUrl;
  }
}

export async function updateSocialPackContent(
  packId: string,
  patch: Partial<Pick<GeneratedSocialPack, 'instagram' | 'facebook' | 'whatsapp' | 'youtube' | 'googleBusiness'>>
): Promise<GeneratedSocialPack | null> {
  const config = await getSocialMediaConfig();
  const idx = config.packs.findIndex((p) => p.id === packId);
  if (idx === -1) return null;

  const existing = config.packs[idx];
  const updated: GeneratedSocialPack = {
    ...existing,
    instagram: patch.instagram
      ? {
          post: { ...existing.instagram.post, ...(patch.instagram.post || {}) },
          story: patch.instagram.story?.slides ? patch.instagram.story : existing.instagram.story,
          reels: { ...existing.instagram.reels, ...(patch.instagram.reels || {}) },
        }
      : existing.instagram,
    facebook: patch.facebook ? { ...existing.facebook, ...patch.facebook } : existing.facebook,
    whatsapp: patch.whatsapp
      ? {
          ...existing.whatsapp,
          ...patch.whatsapp,
          waShareUrl: `https://wa.me/?text=${encodeURIComponent(
            patch.whatsapp.broadcastText ?? existing.whatsapp.broadcastText
          )}`,
        }
      : existing.whatsapp,
    youtube: patch.youtube ? { ...existing.youtube, ...patch.youtube } : existing.youtube,
    googleBusiness: patch.googleBusiness
      ? { ...existing.googleBusiness, ...patch.googleBusiness }
      : existing.googleBusiness,
  };

  const nextPacks = [...config.packs];
  nextPacks[idx] = updated;
  await persistSocialConfig({ ...config, packs: nextPacks });
  return updated;
}

const TONE_INSTRUCTIONS: Record<SocialTone, string> = {
  viral: 'TON: Dikkat çekici, merak uyandıran viral kanca (hook) odaklı, yüksek kaydetme/paylaşma ve satış dönüşümü hedefleyen dinamik dil.',
  heritage: 'TON: Erzurum İspir yaylalarının 2014\'ten beri süregelen doğal üretim mirasını, güneşin doğal sıcaklığını, katkısızlığı ve güveni öne çıkaran sıcak hikaye anlatımı.',
  promo: 'TON: Sınırlı taze hasat, fırsat ve aciliyet hissi oluşturan, net aksiyon çağrılı (CTA) kampanya ve satış odaklı dil.',
  luxury: 'TON: Gurme, rafine, seçkin sofra kültürü ve hediyelik değerini vurgulayan premium lüks marka dili.',
  ugc: 'TON: Gerçek bir müşteri/deneyim paylaşımı gibi samimi, doğal, abartısız ve doğrudan sohbet havasında UGC dili.',
};

/**
 * Google Gemini 2.5 Flash (otomatik yedekli) ile 5 platform
 * (Instagram Post/Story/Reels, Facebook, WhatsApp, YouTube Shorts, Google Business)
 * icin kanca yontemli, SEO uyumlu, etkilesim odakli icerik paketi ve AI gorsel sahne promptu uretir.
 */
export async function generateSocialPackForProduct(
  product: SocialProductInput,
  options?: { tone?: SocialTone; customBrief?: string }
): Promise<GeneratedSocialPack> {
  const tone: SocialTone = options?.tone || 'viral';
  const customBrief = String(options?.customBrief || '').trim().slice(0, 300);
  const fallback = buildTemplatePack(product);
  const apiKey = process.env.GEMINI_API_KEY || '';

  let finalCore: Omit<GeneratedSocialPack, 'id' | 'createdAt' | 'publishStatus'> = {
    ...fallback,
    tone,
    customBrief: customBrief || undefined,
    aiScenePrompt: `Editorial luxury Turkish gourmet food photography of ${product.name}, warm sunlit Anatolian walnut wood table, natural morning sunbeams, soft golden bokeh, shallow depth of field, 8k commercial studio lighting, ultra detailed, no text, no watermark`,
  };

  if (apiKey) {
    const lowerCheck = `${product.name} ${fallback.productCategory} ${product.shortDesc || ''} ${product.desc || ''}`.toLocaleLowerCase('tr-TR');
    const isHoris = /(horis|hores|peynir helva)/i.test(lowerCheck);
    const isDairy = !isHoris && /(kaymak|tereyağ|tereyag|peynir|süt\b|sut\b)/i.test(lowerCheck);
    const isHerb = /(reyhan|kekik|nane|baharat|çay\b|cay\b)/i.test(lowerCheck);
    const isLegume = /(fasulye|bakliyat)/i.test(lowerCheck);
    const isDriedFruit = /(aşma|asma|kayısı|kayisi|kuru dut|dut kurusu|kurusu)/i.test(lowerCheck);

    const productSpecialGuidance = isHoris
      ? `KRİTİK ÜRÜN KURALI (HORİS / İSPİR PEYNİR HELVASI):
- Horis ASLA tatlı değildir! Metinlerin HİÇBİRİNDE "tatlı", "tatlısı", "şerbetli" veya "çay yanı tatlısı" DEME!
- Horis: Civil peyniri, süt kaymağı, un ve tuz ile hazırlanan; HAFİF TUZLU, yoğun süt ve peynir aromalı, hafif ısıtıldığında LİF LİF UZAYAN geleneksel İspir KAHVALTILIĞIDIR. ("Her helva tatlı değildir!")
- Tüketim: Kahvaltıda sıcak ekmek veya kete ile, hafif ısıtılarak servis edilir.
- Alerjen: Süt ve gluten içerir.
- PEKEFE Horis ürününü otomatik olarak "resmî coğrafi işaretli" olarak etiketleme.`
      : isDairy
        ? `ÜRÜN KURALI (SÜT / KURU KAYMAK): Yayla sütünden geleneksel kurutma ile hazırlanır; "dut şırası" veya "güneşte yoğunlaştırma" ifadelerini KULLANMA!`
        : isHerb
          ? `ÜRÜN KURALI (DAĞ REYHANI / BAHARAT): Gölgede doğal kurutma yapılır, yüksek rakım aroması korunur; "dut şırası" veya "tatlı" ifadelerini KULLANMA!`
          : isLegume
            ? `ÜRÜN KURALI (İSPİR FASULYESİ): Coğrafi İşaretli İspir şeker fasulyesi, ince kabuklu, kabuk atmayan, kolay pişen bakliyat; "dut şırası" veya "tatlı" ifadelerini KULLANMA!`
            : isDriedFruit
              ? `ÜRÜN KURALI (EKŞİ/TATLI AŞMA / KURU MEYVE): Kükürtsüz, ilave şekersiz, İspir güneşinde doğal kurutulmuş kuru meyve; komposto, hoşaf veya sağlıklı atıştırmalık olarak sunulur.`
              : `ÜRÜN KURALI: Ürünün kendi kategorisine ve gerçek içeriğine %100 sadık kal. Pekmezler yüksek ateşte kaynatılmadan güneşin doğal sıcaklığında yoğunlaştırılır (Gün Pekmezi).`;

    const prompt = `Sen Türkiye'nin en iyi D2C e-ticaret sosyal medya, görsel yönetmen ve SEO stratejistisin.
Marka: PEKEFE İspir Yöresel Ürünler (Erzurum İspir, 2014'ten beri %100 doğal, katkısız geleneksel İspir lezzetleri: dut gün pekmezi, yaprak pestil, cevizli köme, Coğrafi İşaretli İspir şeker fasulyesi, kuru kaymak, İspir peynir helvası/Horis, mor dağ reyhanı, güneş kurusu aşma, ham bal).

MARKA ANAYASASI (KESİN YASAKLAR):
- ASLA "odun ateşi", "meşe odunu", "bakır kazan", "arı körüğü", "vakumlu düşük ısı", "şifa", "dut sirkesi" ifadelerini kullanma!
- ASLA FİYAT YAZMA: Hiçbir gönderide, başlıkta, kancada, hikaye slaytında, Reels senaryosunda, WhatsApp mesajında veya Google İşletme özetinde fiyat, "TL", "₺", "sadece X TL" veya rakamsal ücret bilgisi YER ALMASIN! Amacımız fiyatla değil, merak ve kalite algısıyla kullanıcıyı pekefe.com'a çekmek.

KANCA TAKTİĞİ (SCROLL-STOPPING HOOK KURALI):
- Her platformun ilk cümlesi (hook) kullanıcıyı akışta anında durduran keskin bir MERAK, ZITLIK, EZBER BOZMA veya SORU kancası olmalı.
- "Geleneksel lezzetlerin en seçkin hali", "Yeni ürünümüz stoklarımızda", "Harika bir lezzet" gibi sıkıcı, jenerik girişleri ASLA KULLANMA!
- Kancalar (instagram.post.hook, facebook.hook, story.slides[0].headline) doğrudan tasarım görselinin ana başlığına basılacağı için 6-11 kelimelik, vurucu, merak ettiren ve tek bakışta okunan cümleler olsun.
${productSpecialGuidance}

Ürün Adı: ${product.name}
Kategori: ${fallback.productCategory}
Ürün URL: ${fallback.productUrl}
Açıklama: ${stripHtml(product.shortDesc || product.desc || '').slice(0, 450)}
${TONE_INSTRUCTIONS[tone]}
${customBrief ? `ÖZEL KAMPANYA VURGUSU / NOT: ${customBrief}` : ''}

Bu ürün için 5 platforma özel, HER PLATFORMUN KENDİ KURALLARINA VE SEO YAPISINA UYGUN, FİYATSIZ, GÜÇLÜ KANCA (HOOK) YÖNTEMLİ Türkçe içerik paketi ve İngilizce 1 adet fotogerçekçi reklam fotoğrafı arka plan sahne promptu ("aiScenePrompt", kesinlikle metin/yazı içermesin) üret.
Sadece geçerli JSON döndür (markdown kod bloğu kullanma), şema:
{
  "aiScenePrompt": "Photorealistic luxury editorial food photography background scene in English, no text, no logos...",
  "instagram": {
    "post": { "hook": "...", "caption": "...", "hashtags": ["#..."], "cta": "..." },
    "story": { "slides": [
      { "slideNo": 1, "type": "hook", "headline": "...", "body": "...", "stickerSuggestion": "..." },
      { "slideNo": 2, "type": "benefit", "headline": "...", "body": "...", "stickerSuggestion": "..." },
      { "slideNo": 3, "type": "cta", "headline": "...", "body": "...", "stickerSuggestion": "..." }
    ]},
    "reels": { "hook0_3s": "...", "body3_15s": "...", "cta15_25s": "...", "visualDirection": "...", "caption": "...", "hashtags": ["#..."] }
  },
  "facebook": { "hook": "...", "postText": "...", "questionForEngagement": "...", "hashtags": ["#..."], "linkUrl": "${fallback.productUrl}" },
  "whatsapp": { "broadcastText": "...", "statusCaption": "..." },
  "youtube": { "shortsTitle": "...", "seoDescription": "...", "script0_30s": "...", "tags": ["..."] },
  "googleBusiness": { "summary": "...", "ctaType": "LEARN_MORE", "ctaUrl": "${fallback.productUrl}", "localKeywords": ["..."] }
}`;

    const candidateModels = [
      'gemini-flash-lite-latest',
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-flash-latest',
    ];
    for (const modelName of candidateModels) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.78,
                responseMimeType: 'application/json',
              },
            }),
          }
        );

        if (!res.ok) continue;

        const json = await res.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const parsed = JSON.parse(cleaned);
        if (parsed?.instagram?.post && parsed?.facebook && parsed?.youtube && parsed?.googleBusiness) {
          const cleanWaBroadcast = stripPriceMentions(parsed.whatsapp?.broadcastText || fallback.whatsapp.broadcastText);
          finalCore = {
            ...finalCore,
            generatedBy: 'gemini',
            modelUsed: modelName,
            aiScenePrompt:
              typeof parsed.aiScenePrompt === 'string' && parsed.aiScenePrompt.trim().length > 20
                ? parsed.aiScenePrompt.trim()
                : finalCore.aiScenePrompt,
            instagram: {
              post: {
                ...fallback.instagram.post,
                ...parsed.instagram.post,
                hook: stripPriceMentions(parsed.instagram.post.hook || fallback.instagram.post.hook),
                caption: stripPriceMentions(parsed.instagram.post.caption || fallback.instagram.post.caption),
                cta: stripPriceMentions(parsed.instagram.post.cta || fallback.instagram.post.cta),
              },
              story: parsed.instagram.story?.slides?.length
                ? {
                    slides: parsed.instagram.story.slides.map((s: any, idx: number) => ({
                      ...s,
                      slideNo: s.slideNo || idx + 1,
                      headline: stripPriceMentions(s.headline || ''),
                      body: stripPriceMentions(s.body || ''),
                      stickerSuggestion: stripPriceMentions(s.stickerSuggestion || ''),
                    })),
                  }
                : fallback.instagram.story,
              reels: {
                ...fallback.instagram.reels,
                ...parsed.instagram.reels,
                hook0_3s: stripPriceMentions(parsed.instagram.reels?.hook0_3s || fallback.instagram.reels.hook0_3s),
                body3_15s: stripPriceMentions(parsed.instagram.reels?.body3_15s || fallback.instagram.reels.body3_15s),
                cta15_25s: stripPriceMentions(parsed.instagram.reels?.cta15_25s || fallback.instagram.reels.cta15_25s),
                caption: stripPriceMentions(parsed.instagram.reels?.caption || fallback.instagram.reels.caption),
              },
            },
            facebook: {
              ...fallback.facebook,
              ...parsed.facebook,
              hook: stripPriceMentions(parsed.facebook.hook || fallback.facebook.hook),
              postText: stripPriceMentions(parsed.facebook.postText || fallback.facebook.postText),
              questionForEngagement: stripPriceMentions(parsed.facebook.questionForEngagement || fallback.facebook.questionForEngagement),
              linkUrl: fallback.productUrl,
            },
            whatsapp: {
              broadcastText: cleanWaBroadcast,
              statusCaption: stripPriceMentions(parsed.whatsapp?.statusCaption || fallback.whatsapp.statusCaption),
              waShareUrl: `https://wa.me/?text=${encodeURIComponent(cleanWaBroadcast)}`,
            },
            youtube: {
              ...fallback.youtube,
              ...parsed.youtube,
              shortsTitle: stripPriceMentions(parsed.youtube.shortsTitle || fallback.youtube.shortsTitle),
              seoDescription: stripPriceMentions(parsed.youtube.seoDescription || fallback.youtube.seoDescription),
              script0_30s: stripPriceMentions(parsed.youtube.script0_30s || fallback.youtube.script0_30s),
            },
            googleBusiness: {
              ...fallback.googleBusiness,
              ...parsed.googleBusiness,
              summary: stripPriceMentions(parsed.googleBusiness.summary || fallback.googleBusiness.summary),
              ctaUrl: fallback.productUrl,
            },
          };
          break;
        }
      } catch (aiErr) {
        console.warn(`[SOCIAL AI] ${modelName} failed, trying fallback:`, aiErr);
      }
    }
  }

  const config = await getSocialMediaConfig();
  const existingForProduct = config.packs.find((p) => p.productId === String(product.id));

  const packId = `soc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const pack: GeneratedSocialPack = {
    ...finalCore,
    id: packId,
    createdAt: new Date().toISOString(),
    visuals: buildSocialVisualUrls(packId, false),
    aiGeneratedVisuals: existingForProduct?.aiGeneratedVisuals || [],
    publishStatus: {},
  };

  const nextPacks = [pack, ...config.packs.filter((p) => p.productId !== pack.productId)].slice(0, 50);
  await saveSocialMediaConfig({ packs: nextPacks });

  return pack;
}

/**
 * Bir icerik paketini secili platforma (veya 'all' ile bagli tum platformlara) otomatik yayinlar.
 */
export async function publishSocialPack(
  packId: string,
  target: 'all' | 'instagramPost' | 'instagramStory' | 'facebookPost' | 'whatsapp' | 'youtube' | 'googleBusiness' = 'all'
): Promise<{ pack: GeneratedSocialPack; results: Record<string, any> }> {
  const config = await getSocialMediaConfig();
  const idx = config.packs.findIndex((p) => p.id === packId);
  if (idx < 0) throw new Error('İçerik paketi bulunamadı.');

  const pack = { ...config.packs[idx], publishStatus: { ...(config.packs[idx].publishStatus || {}) } };
  const absVisuals = buildSocialVisualUrls(pack.id, true);
  const results: Record<string, any> = {};
  const nowIso = new Date().toISOString();

  // 1. Instagram Post (Meta Graph API v21 — 1080x1350 Marka Görseli)
  if ((target === 'all' || target === 'instagramPost') && config.instagram.enabled && config.instagram.publishPost) {
    if (config.instagram.accountId && config.instagram.accessToken) {
      try {
        const caption = `${pack.instagram.post.caption}\n\n${pack.instagram.post.hashtags.join(' ')}`;
        const createRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}/media`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              image_url: absVisuals.instagramPost,
              caption,
              access_token: config.instagram.accessToken,
            }),
          }
        );
        const createData = await createRes.json();
        if (!createRes.ok || !createData.id) {
          throw new Error(createData?.error?.message || 'Instagram medya konteyneri oluşturulamadı.');
        }

        const pubRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}/media_publish`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              creation_id: createData.id,
              access_token: config.instagram.accessToken,
            }),
          }
        );
        const pubData = await pubRes.json();
        if (!pubRes.ok || !pubData.id) {
          throw new Error(pubData?.error?.message || 'Instagram gönderisi yayınlanamadı.');
        }

        pack.publishStatus.instagramPost = {
          status: 'published',
          externalId: String(pubData.id),
          message: 'Instagram Post olarak yayınlandı.',
          at: nowIso,
        };
        results.instagramPost = { ok: true, id: pubData.id };
      } catch (err: any) {
        pack.publishStatus.instagramPost = { status: 'failed', message: err?.message, at: nowIso };
        results.instagramPost = { ok: false, error: err?.message };
      }
    } else if (target === 'instagramPost') {
      results.instagramPost = { ok: false, error: 'Instagram Business Account ID ve Access Token eksik.' };
    }
  }

  // 2. Instagram Story (Meta Graph API v21)
  if ((target === 'all' || target === 'instagramStory') && config.instagram.enabled && config.instagram.publishStory) {
    if (config.instagram.accountId && config.instagram.accessToken) {
      try {
        const createRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}/media`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              media_type: 'STORIES',
              image_url: absVisuals.instagramStory1,
              access_token: config.instagram.accessToken,
            }),
          }
        );
        const createData = await createRes.json();
        if (!createRes.ok || !createData.id) {
          throw new Error(createData?.error?.message || 'Instagram Hikaye oluşturulamadı.');
        }

        const pubRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}/media_publish`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              creation_id: createData.id,
              access_token: config.instagram.accessToken,
            }),
          }
        );
        const pubData = await pubRes.json();
        if (!pubRes.ok || !pubData.id) {
          throw new Error(pubData?.error?.message || 'Instagram Hikaye yayınlanamadı.');
        }

        pack.publishStatus.instagramStory = {
          status: 'published',
          externalId: String(pubData.id),
          message: 'Instagram Hikaye olarak yayınlandı.',
          at: nowIso,
        };
        results.instagramStory = { ok: true, id: pubData.id };
      } catch (err: any) {
        pack.publishStatus.instagramStory = { status: 'failed', message: err?.message, at: nowIso };
        results.instagramStory = { ok: false, error: err?.message };
      }
    } else if (target === 'instagramStory') {
      results.instagramStory = { ok: false, error: 'Instagram Business Account ID ve Access Token eksik.' };
    }
  }

  // 3. Facebook Page Post (Meta Graph API v21)
  if ((target === 'all' || target === 'facebookPost') && config.facebook.enabled) {
    if (config.facebook.pageId && config.facebook.pageAccessToken) {
      try {
        // Sistem Kullanıcısı jetonu girildiyse Meta Graph API'den otomatik olarak Page Access Token al
        let effectivePageToken = config.facebook.pageAccessToken;
        try {
          const tokenRes = await fetch(
            `${GRAPH_API_BASE}/${encodeURIComponent(config.facebook.pageId)}?fields=access_token&access_token=${encodeURIComponent(config.facebook.pageAccessToken)}`
          );
          const tokenData = await tokenRes.json().catch(() => null);
          if (tokenRes.ok && tokenData?.access_token) {
            effectivePageToken = tokenData.access_token;
          }
        } catch {}

        const message = `${pack.facebook.postText}\n\n${pack.facebook.questionForEngagement}\n\n${pack.facebook.hashtags.join(' ')}`;
        const fbRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.facebook.pageId)}/photos`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              url: absVisuals.facebookPost,
              caption: message,
              access_token: effectivePageToken,
            }),
          }
        );
        const fbData = await fbRes.json();
        if (!fbRes.ok || (!fbData.id && !fbData.post_id)) {
          throw new Error(fbData?.error?.message || 'Facebook gönderisi yayınlanamadı.');
        }

        pack.publishStatus.facebookPost = {
          status: 'published',
          externalId: String(fbData.post_id || fbData.id),
          message: 'Facebook Sayfasında yayınlandı.',
          at: nowIso,
        };
        results.facebookPost = { ok: true, id: fbData.post_id || fbData.id };
      } catch (err: any) {
        pack.publishStatus.facebookPost = { status: 'failed', message: err?.message, at: nowIso };
        results.facebookPost = { ok: false, error: err?.message };
      }
    } else if (target === 'facebookPost') {
      results.facebookPost = { ok: false, error: 'Facebook Page ID ve Page Access Token eksik.' };
    }
  }

  // 4. WhatsApp Broadcast (Twilio / Meta Cloud API)
  if ((target === 'all' || target === 'whatsapp') && config.whatsapp.enabled) {
    const phones = String(config.whatsapp.broadcastPhones || '')
      .split(/[\s,;]+/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 10);

    if (phones.length > 0) {
      let sentCount = 0;
      for (const phone of phones.slice(0, 20)) {
        const waRes = await WhatsAppNotificationService.sendWhatsApp(phone, pack.whatsapp.broadcastText);
        if (waRes.success && waRes.provider !== 'deep-link' && waRes.provider !== 'none') {
          sentCount++;
        }
      }
      pack.publishStatus.whatsapp = {
        status: sentCount > 0 ? 'published' : 'pending',
        message:
          sentCount > 0
            ? `${sentCount}/${phones.length} numaraya WhatsApp duyurusu gönderildi.`
            : 'WhatsApp API bağlı değil — yeşil WA Paylaş butonu ile tek tıkla paylaşabilirsiniz.',
        at: nowIso,
      };
      results.whatsapp = { ok: sentCount > 0, sentCount };
    } else if (target === 'whatsapp') {
      results.whatsapp = { ok: false, error: 'Duyuru numarası tanımlı değil; yeşil WA Paylaş butonunu kullanabilirsiniz.' };
    }
  }

  // 5. YouTube & Google Business Profile (via Dedicated or Universal Automation Webhook: Make / n8n / Zapier)
  const triggerWebhook = async (
    key: 'youtube' | 'googleBusiness',
    url: string,
    payload: Record<string, any>
  ) => {
    if (!url) {
      if (target === key) {
        results[key] = {
          ok: false,
          error: 'Otomatik gönderim için Webhook URL (Make/n8n/Zapier) ekleyin veya hazır metni tek tıkla kopyalayın.',
        };
      }
      return;
    }
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Webhook HTTP ${res.status}`);
      pack.publishStatus[key] = {
        status: 'published',
        message: 'Otomasyon Webhook üzerinden gönderildi.',
        at: nowIso,
      };
      results[key] = { ok: true };
    } catch (err: any) {
      pack.publishStatus[key] = { status: 'failed', message: err?.message, at: nowIso };
      results[key] = { ok: false, error: err?.message };
    }
  };

  if ((target === 'all' || target === 'youtube') && config.youtube.enabled) {
    const ytUrl = config.youtube.webhookUrl || config.universalWebhookUrl;
    await triggerWebhook('youtube', ytUrl, {
      event: 'pekefe.social.youtube',
      product: { id: pack.productId, name: pack.productName, url: pack.productUrl, image: pack.productImage, price: pack.productPrice },
      visuals: absVisuals,
      youtube: pack.youtube,
      instagramReels: pack.instagram.reels,
    });
  }

  if ((target === 'all' || target === 'googleBusiness') && config.googleBusiness.enabled) {
    const gbpUrl = config.googleBusiness.webhookUrl || config.universalWebhookUrl;
    await triggerWebhook('googleBusiness', gbpUrl, {
      event: 'pekefe.social.google_business',
      product: { id: pack.productId, name: pack.productName, url: pack.productUrl, image: pack.productImage, price: pack.productPrice },
      visuals: absVisuals,
      googleBusiness: pack.googleBusiness,
    });
  }

  const nextPacks = [...config.packs];
  nextPacks[idx] = pack;
  await saveSocialMediaConfig({ packs: nextPacks });

  return { pack, results };
}

/**
 * Yeni urun eklendiginde (POST /api/products) arka planda cagrilir:
 * 5 platformluk kanca yontemli icerik paketini uretir ve bagli platformlara otomatik yayinlar.
 */
export async function handleNewProductSocialAutomation(
  product: SocialProductInput
): Promise<{ generated: boolean; packId?: string }> {
  try {
    const config = await getSocialMediaConfig();
    if (!config.enabled || !config.autoGenerateOnNewProduct) {
      return { generated: false };
    }
    const pack = await generateSocialPackForProduct(product);
    if (config.autoPublishOnNewProduct) {
      await publishSocialPack(pack.id, 'all').catch((e) =>
        console.warn('[SOCIAL AUTO-PUBLISH WARN]', e?.message)
      );
    }
    return { generated: true, packId: pack.id };
  } catch (err: any) {
    console.warn('[SOCIAL AUTOMATION ERROR]', err?.message);
    return { generated: false };
  }
}
