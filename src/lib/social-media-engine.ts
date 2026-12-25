import { prisma, withTimeout } from '@/lib/prisma';
import { WhatsAppNotificationService } from '@/lib/whatsapp-service';
import { slugifyTr } from '@/lib/category-utils';
import { resolveWebRetailPrice } from '@/lib/pricing-resolver';
import { retrieveBrandContext, retrieveLiveCustomerSignals } from '@/lib/brand-brain';
import {
  buildProductTruthPromptBlock,
  getProductTruthById,
  type ProductTruthRecord,
} from '@/lib/product-truth';
import {
  auditSocialPackWithGuardrails,
  type GuardrailAuditReport,
} from '@/lib/content-guardrails';
import {
  buildDefaultYoutubeTimestamps,
  buildFallbackExtendedPlatforms,
  enforceYoutubeThumbnailWordLimit,
  normalizeExtendedPlatforms,
  type ExtendedPlatformsContent,
} from '@/lib/platform-intelligence';
import {
  evaluatePackReachAlgorithm,
  getCommentKeywordFunnelForProduct,
  VIRAL_ALGORITHM_PROMPT_BLOCK,
  type ReachAlgorithmReport,
} from '@/lib/social-reach-algorithm';
import { recordPublishLog } from '@/lib/social-analytics-publishing';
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

export type ContentPillar =
  | 'brand_story'
  | 'product_spotlight'
  | 'educational'
  | 'campaign_sales';

export type ApprovalStatus =
  | 'DRAFT'
  | 'AI_GENERATED'
  | 'IN_REVIEW'
  | 'REVISION_REQUIRED'
  | 'APPROVED'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'FAILED';

export interface ContentIntelligencePayload {
  pillar: ContentPillar;
  title: string;
  hook: string;
  story: string;
  proof: string;
  value: string;
  mainCopy: string;
  cta: string;
  seoKeywords: string[];
  visualBrief: string;
  videoBrief: string;
  alternativeCopy: string;
  publishingRecommendation: string;
  brandBrainSources: string[];
  productTruthSnapshot?: {
    productId: string;
    productGroup: string;
    verificationStatus: string;
    needsVerificationFields: string[];
  };
}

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

export interface AbHookVariation {
  angle: string;
  hook: string;
  cta: string;
}

export interface SocialAutopilotConfig {
  enabled: boolean;
  daysOfWeek: number[]; // 0=Pazar..6=Cumartesi
  primeTimes: string[]; // örn. ['12:15', '19:30']
  autoApprovePassingPacks: boolean;
  minAlgorithmScore: number;
  channels: {
    instagramPost: boolean;
    instagramCarousel: boolean;
    instagramStory: boolean;
    facebookPost: boolean;
    whatsapp: boolean;
    youtube: boolean;
    googleBusiness: boolean;
  };
  lastRunAt?: string;
  lastRunSummary?: string;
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
  pillar?: ContentPillar;
  targetAudience?: string;
  publishGoal?: string;
  contentTopic?: string;
  customBrief?: string;
  approvalStatus?: ApprovalStatus;
  approvedBy?: string | null;
  approvedAt?: string | null;
  scheduledAt?: string | null;
  reviewNote?: string | null;
  guardrailAudit?: GuardrailAuditReport;
  algorithmReport?: ReachAlgorithmReport;
  contentIntelligence?: ContentIntelligencePayload;
  aiScenePrompt?: string;
  aiGeneratedVisuals?: AiGeneratedVisualItem[];
  selectedVisualUrl?: string;
  carouselVisualUrls?: string[];
  abHooks?: AbHookVariation[];
  selectedHookIndex?: number;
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
    thumbnailText?: string;
    timestamps?: string;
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
  extendedPlatforms?: ExtendedPlatformsContent;
  publishStatus: {
    instagramPost?: { status: 'published' | 'failed' | 'pending'; externalId?: string; message?: string; at?: string };
    instagramCarousel?: { status: 'published' | 'failed' | 'pending'; externalId?: string; message?: string; at?: string };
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
  brandVoice?: {
    addressing: 'Siz' | 'Sen';
    voice: 'Doğal & Zanaatkâr' | 'Şeffaf Üretim';
    campaignSeason: string;
    forbidden: string;
    igTags: string;
    ytTags: string;
  };
  autopilot?: SocialAutopilotConfig;
  packs: GeneratedSocialPack[];
}

function createDefaultAutopilotConfig(): SocialAutopilotConfig {
  return {
    enabled: false,
    daysOfWeek: [2, 4, 6],
    primeTimes: ['12:15', '19:30'],
    autoApprovePassingPacks: false,
    minAlgorithmScore: 85,
    channels: {
      instagramPost: true,
      instagramCarousel: false,
      instagramStory: true,
      facebookPost: true,
      whatsapp: false,
      youtube: false,
      googleBusiness: false,
    },
  };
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
      channelHandle: '@pekefeispir',
      webhookUrl: '',
    },
    googleBusiness: {
      enabled: true,
      locationName: 'PEKEFE İspir Yöresel Ürünler',
      webhookUrl: '',
    },
    universalWebhookUrl: '',
    brandVoice: {
      addressing: 'Siz',
      voice: 'Doğal & Zanaatkâr',
      campaignSeason: 'Yeni Hasat Sezonu',
      forbidden: 'ucuz, şok indirim, yapay aroma, fabrikasyon, glikoz, odun ateşi, bakır kazan',
      igTags: '#Pekefe #İspirDutPekmezi #GüneşteYoğunlaşan #KatkısızLezzet',
      ytTags: 'ispir dut pekmezi, gün pekmezi, yaprak dut pestili, cevizli köme, horis',
    },
    autopilot: createDefaultAutopilotConfig(),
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
    brandVoice: {
      ...defaults.brandVoice!,
      ...(localData?.brandVoice || {}),
      ...(dbData?.brandVoice || {}),
    },
    autopilot: {
      ...createDefaultAutopilotConfig(),
      ...(localData?.autopilot || {}),
      ...(dbData?.autopilot || {}),
      channels: {
        ...createDefaultAutopilotConfig().channels,
        ...(localData?.autopilot?.channels || {}),
        ...(dbData?.autopilot?.channels || {}),
      },
    },
    packs: (Array.isArray(dbData?.packs)
      ? dbData!.packs
      : Array.isArray(localData?.packs)
        ? localData!.packs
        : []
    ).map((p) => ({
      ...p,
      visuals: p.visuals || buildSocialVisualUrls(p.id, false),
      carouselVisualUrls: p.carouselVisualUrls?.length ? p.carouselVisualUrls : buildDefaultCarouselUrls(p.id, false),
    })),
  };
}

export async function saveSocialMediaConfig(
  patch: Partial<SocialMediaConfig>
): Promise<SocialMediaConfig> {
  const current = await getSocialMediaConfig();
  const defaultAutopilot = createDefaultAutopilotConfig();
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
    brandVoice: patch.brandVoice
      ? { ...(current.brandVoice || createDefaultSocialConfig().brandVoice!), ...patch.brandVoice }
      : current.brandVoice,
    autopilot: patch.autopilot
      ? {
          ...(current.autopilot || defaultAutopilot),
          ...patch.autopilot,
          channels: {
            ...((current.autopilot || defaultAutopilot).channels),
            ...(patch.autopilot.channels || {}),
          },
        }
      : current.autopilot,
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

export function buildDefaultCarouselUrls(packId: string, absolute = false): string[] {
  const prefix = absolute ? SITE_URL : '';
  const enc = encodeURIComponent(packId);
  return [
    `${prefix}/api/social-media/visual?packId=${enc}&template=premium-product-post&v=0`,
    `${prefix}/api/social-media/visual?packId=${enc}&template=checklist-reel-card&dot=1&v=1&eyebrow=${encodeURIComponent('02 · İSPİR GELENEĞİ')}`,
    `${prefix}/api/social-media/visual?packId=${enc}&template=checklist-reel-card&dot=2&v=2&eyebrow=${encodeURIComponent('03 · SOFRA & SAKLAMA')}`,
    `${prefix}/api/social-media/visual?packId=${enc}&template=checklist-reel-card&dot=3&v=0&eyebrow=${encodeURIComponent('04 · KEŞFET & REHBER')}`,
  ];
}

function resolveAbsoluteMediaUrl(url?: string, fallbackAbsolute?: string): string {
  const clean = String(url || '').trim();
  if (!clean) return fallbackAbsolute || `${SITE_URL}/pekefe-dut-pekmezi-kavanoz-tr.jpg`;
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  return `${SITE_URL}${clean.startsWith('/') ? '' : '/'}${clean}`;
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

  const commentFunnel = getCommentKeywordFunnelForProduct(product.name, category);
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
    `💬 ${commentFunnel.ctaLine}`,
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
        cta15_25s: `${commentFunnel.ctaLine} Detaylar pekefe.com'da!`,
        visualDirection: '0-3sn: Yakın plan ürün dokusu / kesit · 3-10sn: Kavanoz/paket açılışı ve servis anı · 10-20sn: Sofrada sunum + PEKEFE logosu.',
        caption: `${hookHeadline}\n\n${cleanSummary}\n\n💬 ${commentFunnel.ctaLine}\n🔗 Keşfet: ${productUrl}`,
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
  patch: Partial<
    Pick<
      GeneratedSocialPack,
      | 'instagram'
      | 'facebook'
      | 'whatsapp'
      | 'youtube'
      | 'googleBusiness'
      | 'extendedPlatforms'
      | 'selectedVisualUrl'
      | 'carouselVisualUrls'
      | 'abHooks'
      | 'selectedHookIndex'
    >
  >
): Promise<GeneratedSocialPack | null> {
  const config = await getSocialMediaConfig();
  const idx = config.packs.findIndex((p) => p.id === packId);
  if (idx === -1) return null;

  const existing = config.packs[idx];
  const updated: GeneratedSocialPack = {
    ...existing,
    ...(patch.selectedVisualUrl !== undefined ? { selectedVisualUrl: patch.selectedVisualUrl } : {}),
    ...(patch.carouselVisualUrls !== undefined ? { carouselVisualUrls: patch.carouselVisualUrls } : {}),
    ...(patch.abHooks !== undefined ? { abHooks: patch.abHooks } : {}),
    ...(patch.selectedHookIndex !== undefined ? { selectedHookIndex: patch.selectedHookIndex } : {}),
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
    extendedPlatforms: patch.extendedPlatforms
      ? {
          ...(existing.extendedPlatforms || ({} as any)),
          ...patch.extendedPlatforms,
        }
      : existing.extendedPlatforms,
  };

  const truth = await getProductTruthById(updated.productId).catch(() => null);
  updated.guardrailAudit = auditSocialPackWithGuardrails(updated, truth);
  updated.algorithmReport = evaluatePackReachAlgorithm(updated, updated.guardrailAudit);
  if (!updated.guardrailAudit.passed) {
    updated.approvalStatus = 'REVISION_REQUIRED';
  }

  const nextPacks = [...config.packs];
  nextPacks[idx] = updated;
  await persistSocialConfig({ ...config, packs: nextPacks });
  return updated;
}

const TONE_INSTRUCTIONS: Record<SocialTone, string> = {
  viral: 'TON: Dikkat çekici, merak uyandıran, akışı durduran kanca (hook) odaklı, yüksek kaydetme/paylaşma hedefleyen vakur ve etkileyici dil.',
  heritage: 'TON: Erzurum İspir ve Çoruh Vadisi\'nin 2014\'ten beri süregelen geleneksel üretim kültürünü, coğrafi mirası, ustalığı ve güveni öne çıkaran sıcak hikâye anlatımı.',
  promo: 'TON: Yeni mahsul, sezonluk hasat veya özel gün vurgusunu PEKEFE\'nin premium ve zarif marka diliyle (fiyat yazmadan, pazaryeri indirim diline düşmeden) sunan kampanya dili.',
  luxury: 'TON: Gurme, rafine, seçkin sofra kültürü ve hediyelik değerini vurgulayan premium artisan marka dili.',
  ugc: 'TON: Gerçek bir deneyim paylaşımı gibi samimi, doğal, abartısız ve doğrudan sohbet havasında UGC dili.',
};

const PILLAR_INSTRUCTIONS: Record<ContentPillar, string> = {
  brand_story:
    'İÇERİK STRATEJİSİ (A — MARKA HİKÂYESİ): İspir coğrafyası, Çoruh Vadisi, dut ağaçları, geleneksel üretim kültürü, İlhan Efe ve Okan Efe\'nin gerçek anlatımları ve İspir gastronomi mirası odaklı anlatım.',
  product_spotlight:
    'İÇERİK STRATEJİSİ (B — ÜRÜN TANITIMI): Yalnızca Product Truth kartında doğrulanmış ürün özellikleri, hammadde, üretim yöntemi, doku, servis ve tüketim önerileri odaklı anlatım.',
  educational:
    'İÇERİK STRATEJİSİ (C — BİLGİLENDİRİCİ İÇERİK): Geleneksel üretim teknikleri, Brix/HMF kavramları (doğrulanmamış sayısal değer uydurmadan), pestil/köme kültürü, İspir şeker fasulyesi özellikleri ve doğru saklama koşulları odaklı bilimsel/kültürel anlatım.',
  campaign_sales:
    'İÇERİK STRATEJİSİ (D — KAMPANYA VE SATIŞ): Yeni ürün, sezonluk hasat, özel günler ve seçkin hediye paketleri için fiyat yazmadan, premium marka dilini koruyarak pekefe.com\'a yönlendiren anlatım.',
};

function buildFallbackContentIntelligence(
  fallback: Omit<GeneratedSocialPack, 'id' | 'createdAt' | 'publishStatus'>,
  pillar: ContentPillar,
  truth: ProductTruthRecord | null,
  brandBrainSources: string[]
): ContentIntelligencePayload {
  const hook = fallback.instagram.post.hook;
  const story =
    truth?.verifiedBrandStory ||
    `Erzurum İspir ve Çoruh Vadisi'nin geleneksel mutfak mirasından sofralara ulaşan ${fallback.productName}.`;
  const proof = truth
    ? `Coğrafi Köken: ${truth.geographicalOrigin}. ${truth.technicalSpecs.filter((x) => !/NEEDS_VERIFICATION/i.test(x)).join(' · ')}.`
    : `%100 katkısız, Erzurum İspir geleneksel PEKEFE üretimi.`;
  const value =
    truth?.servingSuggestions?.filter((s) => !/NEEDS_VERIFICATION/i.test(s)).slice(0, 2).join(' ') ||
    `Doğal aromasını korumak için serin ve kuru ortamda muhafaza ediniz.`;
  const cta = fallback.instagram.post.cta;

  return {
    pillar,
    title: `${fallback.productName} — ${pillar === 'educational' ? 'Geleneksel Üretim & Bilgi Rehberi' : pillar === 'brand_story' ? 'İspir\'den Gelen Gelenek' : 'Gerçek İspir Farkı'}`,
    hook,
    story,
    proof,
    value,
    mainCopy: [hook, '', story, '', proof, '', value, '', cta].join('\n'),
    cta,
    seoKeywords: [
      'PEKEFE',
      'İspir yöresel ürünler',
      fallback.productName,
      truth?.geographicalOrigin || 'Erzurum İspir',
      'geleneksel üretim',
    ],
    visualBrief: `Keten Kremi (#F2EBDD) ve Kestane Kahvesi (#493326) tonlarında, Güneş Kehribarı (#C58B32) ince vurgulu, doğal gün ışığında gerçek ${fallback.productName} fotoğrafı merkezli editoryal kompozisyon. Sıfır fiyat, sıfır stok hissi.`,
    videoBrief: `0-3sn: Yakın plan ürün dokusu + "${hook}" kancası. 3-15sn: İspir üretim/servis detayı. 15-25sn: Sofrada sunum + PEKEFE İspir 2014 imzası.`,
    alternativeCopy: `${hook}\n\n${proof}\n\nDetaylı incelemek için: ${fallback.productUrl}`,
    publishingRecommendation: 'En yüksek etkileşim için hafta içi 19:30–21:00 veya hafta sonu 10:30–12:00 saat aralığında, Instagram 4:5 Feed + 3 slayt Story eş zamanlı önerilir.',
    brandBrainSources,
    productTruthSnapshot: truth
      ? {
          productId: truth.productId,
          productGroup: truth.productGroup,
          verificationStatus: truth.verificationStatus,
          needsVerificationFields: truth.needsVerificationFields,
        }
      : undefined,
  };
}

/**
 * PEKEFE CONTENT INTELLIGENCE ENGINE (Phase 4)
 * Brand Brain + Product Truth Database + 4 İçerik Stratejisi + 5 Aşamalı Metin Mimarisi
 * + AI Brand Guardrails ile denetlenen çoklu platform içerik paketi üretir.
 */
export async function generateSocialPackForProduct(
  product: SocialProductInput,
  options?: {
    tone?: SocialTone;
    pillar?: ContentPillar;
    targetAudience?: string;
    publishGoal?: string;
    contentTopic?: string;
    customBrief?: string;
  }
): Promise<GeneratedSocialPack> {
  const tone: SocialTone = options?.tone || 'viral';
  const pillar: ContentPillar = options?.pillar || 'product_spotlight';
  const targetAudience = String(options?.targetAudience || '').trim().slice(0, 160);
  const publishGoal = String(options?.publishGoal || '').trim().slice(0, 160);
  const contentTopic = String(options?.contentTopic || '').trim().slice(0, 200);
  const customBrief = String(options?.customBrief || '').trim().slice(0, 300);

  // 1. Product ID bazlı tek doğruluk kaynağı (Product Truth) ve seçici Brand Brain bağlamı
  const productTruth = await getProductTruthById(String(product.id)).catch(() => null);
  const boundProduct: SocialProductInput = productTruth
    ? {
        ...product,
        id: productTruth.productId,
        name: productTruth.productName,
        slug: productTruth.productSlug,
        category: productTruth.productCategory,
        image: productTruth.productImages[0] || product.image,
        shortDesc: productTruth.shortDescription,
        desc: productTruth.longDescription,
      }
    : product;

  const fallback = buildTemplatePack(boundProduct);
  const commentFunnel = getCommentKeywordFunnelForProduct(boundProduct.name, fallback.productCategory);
  const [brandBrain, liveCustomerSignals, currentCfg] = await Promise.all([
    Promise.resolve(
      retrieveBrandContext({
        taskType: 'copy',
        productName: boundProduct.name,
        productCategory: fallback.productCategory,
        targetAudience,
        platforms: ['instagram', 'facebook', 'whatsapp', 'youtube', 'googleBusiness', 'tiktok', 'x', 'threads', 'pinterest', 'linkedin'],
      })
    ),
    retrieveLiveCustomerSignals({
      productSlug: fallback.productSlug,
      productName: boundProduct.name,
    }).catch(() => ({ quotes: [], faqTopics: [], contextBlock: '' })),
    getSocialMediaConfig().catch(() => null),
  ]);
  const savedBrandVoice = currentCfg?.brandVoice;

  const fallbackIntelligence = buildFallbackContentIntelligence(
    fallback,
    pillar,
    productTruth,
    brandBrain.sourcesUsed
  );

  const fallbackExtended = buildFallbackExtendedPlatforms({
    productName: boundProduct.name,
    productUrl: fallback.productUrl,
    hook: fallback.instagram.post.hook,
    truth: productTruth,
  });

  const apiKey = process.env.GEMINI_API_KEY || '';

  let finalCore: Omit<GeneratedSocialPack, 'id' | 'createdAt' | 'publishStatus'> = {
    ...fallback,
    youtube: {
      ...fallback.youtube,
      thumbnailText: enforceYoutubeThumbnailWordLimit(fallback.instagram.post.hook, 4),
      timestamps: buildDefaultYoutubeTimestamps(boundProduct.name),
    },
    extendedPlatforms: fallbackExtended,
    tone,
    pillar,
    targetAudience: targetAudience || undefined,
    publishGoal: publishGoal || undefined,
    contentTopic: contentTopic || undefined,
    customBrief: customBrief || undefined,
    contentIntelligence: fallbackIntelligence,
    aiScenePrompt: `Editorial luxury Anatolian food photography of ${boundProduct.name}, warm natural linen cream (#F2EBDD) and aged walnut wood table, golden hour sunlight, shallow depth of field, authentic artisan culinary documentary aesthetic, 8k, strictly no text, no watermark, no price tags`,
  };

  if (apiKey) {
    const productTruthBlock = productTruth
      ? buildProductTruthPromptBlock(productTruth)
      : `Ürün Adı: ${boundProduct.name}\nKategori: ${fallback.productCategory}\nAçıklama: ${stripHtml(boundProduct.shortDesc || boundProduct.desc || '').slice(0, 450)}`;

    const prompt = `Sen PEKEFE Geleneksel Ürünler'in kıdemli Marka Stratejisti, Kreatif Direktörü ve Sosyal Medya İçerik Mimarısın.

${brandBrain.contextBlock}

${liveCustomerSignals.contextBlock ? `${liveCustomerSignals.contextBlock}\n` : ''}
${productTruthBlock}

${PILLAR_INSTRUCTIONS[pillar]}
${TONE_INSTRUCTIONS[tone]}
${savedBrandVoice ? `KAYITLI MARKA SESİ AYARI: Hitap="${savedBrandVoice.addressing}", Yazım Tonu="${savedBrandVoice.voice}", Sezon Teması="${savedBrandVoice.campaignSeason}". Kaçınılan İfadeler: ${savedBrandVoice.forbidden}. Önerilen Hashtag Seti: ${savedBrandVoice.igTags}` : ''}
${contentTopic ? `İÇERİK KONUSU: ${contentTopic}` : ''}
${targetAudience ? `HEDEF KİTLE: ${targetAudience}` : ''}
${publishGoal ? `YAYIN AMACI: ${publishGoal}` : ''}
${customBrief ? `ÖZEL KAMPANYA / NOT: ${customBrief}` : ''}

ÜRÜN URL: ${fallback.productUrl}

ZORUNLU 5 AŞAMALI METİN MİMARİSİ:
1. HOOK: İlk 1–2 cümlede akışı durduran merak, zıtlık veya soru kancası (6–11 kelimelik vurucu başlık). Jenerik reklam girişi YASAK.
2. STORY: İspir, Çoruh Vadisi, coğrafya veya geleneksel ustalık hikâyesi.
3. PROOF: Yalnızca yukarıdaki PRODUCT TRUTH kartındaki doğrulanmış bilgiler (DOĞRULANMADI yazan hiçbir Brix/HMF/besin değerini UYDURMA!).
4. VALUE: Tüketim, servis veya saklama önerisi.
5. CTA + BRAND SIGNATURE: Fiyat yazmadan (TL/₺ KESİNLİKLE YASAK) pekefe.com'a zarif yönlendirme.

${VIRAL_ALGORITHM_PROMPT_BLOCK}

ÜRÜN ÖZEL YORUM ANAHTAR KELİMESİ: "${commentFunnel.keyword}" (${commentFunnel.leadMagnetTitle}).
Instagram Post CTA / Reels kapanışında mutlaka buna benzer tek kelimelik yorum daveti kullan: "${commentFunnel.ctaLine}"

ÖNEMLİ: Her platform için AYRI, o platformun kullanıcı davranışına uygun özgün metin üret; aynı açıklamayı platformlar arasında kopyalama!
Sadece geçerli JSON döndür (markdown kod bloğu kullanma), şema:
{
  "aiScenePrompt": "Photorealistic editorial Anatolian food photography background scene in English, chestnut brown and warm linen cream natural tones, golden hour sunlight, no text, no logos, no price tags...",
  "contentIntelligence": {
    "title": "...",
    "hook": "...",
    "story": "...",
    "proof": "...",
    "value": "...",
    "mainCopy": "...",
    "cta": "...",
    "seoKeywords": ["..."],
    "visualBrief": "...",
    "videoBrief": "...",
    "alternativeCopy": "...",
    "publishingRecommendation": "..."
  },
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
  "youtube": { "shortsTitle": "...", "thumbnailText": "Maks 3-4 kelime, clickbait yok", "timestamps": "00:00 ...\\n00:30 ...", "seoDescription": "...", "script0_30s": "...", "tags": ["..."] },
  "googleBusiness": { "summary": "...", "ctaType": "LEARN_MORE", "ctaUrl": "${fallback.productUrl}", "localKeywords": ["..."] },
  "extendedPlatforms": {
    "tiktok": { "hook0_2s": "...", "asmrAndVisualFlow": "...", "voiceoverScript": "...", "caption": "...", "hashtags": ["#..."] },
    "x": { "singlePost": "Maks 280 karakter", "thread": ["1/3 ...", "2/3 ...", "3/3 ..."] },
    "threads": { "postText": "Samimi kısa sohbet, hashtag spam yok", "conversationPrompt": "..." },
    "pinterest": { "pinTitle": "...", "pinDescription": "...", "boardSuggestion": "...", "keywords": ["..."], "linkUrl": "${fallback.productUrl}" },
    "linkedin": { "headline": "...", "postText": "Kurumsal marka ve üretim hikâyesi", "hashtags": ["#..."] }
  }
}`;

    const candidateModels = [
      'gemini-2.5-pro',
      'gemini-2.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash',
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
                temperature: 0.72,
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
          const parsedCi = parsed.contentIntelligence || {};
          finalCore = {
            ...finalCore,
            generatedBy: 'gemini',
            modelUsed: modelName,
            aiScenePrompt:
              typeof parsed.aiScenePrompt === 'string' && parsed.aiScenePrompt.trim().length > 20
                ? parsed.aiScenePrompt.trim()
                : finalCore.aiScenePrompt,
            contentIntelligence: {
              ...fallbackIntelligence,
              title: stripPriceMentions(parsedCi.title || fallbackIntelligence.title),
              hook: stripPriceMentions(parsedCi.hook || parsed.instagram.post.hook || fallbackIntelligence.hook),
              story: stripPriceMentions(parsedCi.story || fallbackIntelligence.story),
              proof: stripPriceMentions(parsedCi.proof || fallbackIntelligence.proof),
              value: stripPriceMentions(parsedCi.value || fallbackIntelligence.value),
              mainCopy: stripPriceMentions(parsedCi.mainCopy || fallbackIntelligence.mainCopy),
              cta: stripPriceMentions(parsedCi.cta || fallbackIntelligence.cta),
              seoKeywords: Array.isArray(parsedCi.seoKeywords) && parsedCi.seoKeywords.length
                ? parsedCi.seoKeywords.map((k: any) => String(k))
                : fallbackIntelligence.seoKeywords,
              visualBrief: stripPriceMentions(parsedCi.visualBrief || fallbackIntelligence.visualBrief),
              videoBrief: stripPriceMentions(parsedCi.videoBrief || fallbackIntelligence.videoBrief),
              alternativeCopy: stripPriceMentions(parsedCi.alternativeCopy || fallbackIntelligence.alternativeCopy),
              publishingRecommendation: stripPriceMentions(
                parsedCi.publishingRecommendation || fallbackIntelligence.publishingRecommendation
              ),
            },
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
              thumbnailText: enforceYoutubeThumbnailWordLimit(
                stripPriceMentions(parsed.youtube.thumbnailText || parsed.instagram.post.hook || fallback.instagram.post.hook),
                4
              ),
              timestamps: stripPriceMentions(
                parsed.youtube.timestamps || buildDefaultYoutubeTimestamps(boundProduct.name)
              ),
              seoDescription: stripPriceMentions(parsed.youtube.seoDescription || fallback.youtube.seoDescription),
              script0_30s: stripPriceMentions(parsed.youtube.script0_30s || fallback.youtube.script0_30s),
            },
            googleBusiness: {
              ...fallback.googleBusiness,
              ...parsed.googleBusiness,
              summary: stripPriceMentions(parsed.googleBusiness.summary || fallback.googleBusiness.summary),
              ctaUrl: fallback.productUrl,
            },
            extendedPlatforms: normalizeExtendedPlatforms(
              parsed.extendedPlatforms,
              fallbackExtended,
              stripPriceMentions
            ),
          };
          break;
        }
      } catch (aiErr) {
        console.warn(`[SOCIAL AI] ${modelName} failed, trying fallback:`, aiErr);
      }
    }
  }

  // 2. Yayın öncesi otomatik AI Brand Guardrails + Viral Erişim Algoritması denetimi
  const guardrailAudit = auditSocialPackWithGuardrails(finalCore, productTruth);
  const algorithmReport = evaluatePackReachAlgorithm(finalCore, guardrailAudit);
  const approvalStatus: ApprovalStatus = guardrailAudit.passed ? 'AI_GENERATED' : 'REVISION_REQUIRED';

  const config = await getSocialMediaConfig();
  const existingForProduct = config.packs.find((p) => p.productId === String(boundProduct.id));

  const packId = `soc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const defaultAbHooks: AbHookVariation[] = [
    {
      angle: 'Merak & Zıtlık Kancası',
      hook: finalCore.instagram.post.hook,
      cta: finalCore.instagram.post.cta,
    },
    {
      angle: 'Zanaat & İspir Coğrafyası',
      hook: `Erzurum İspir'in yüksek yaylalarından katkı ve koruyucu eklemeden: ${boundProduct.name}`,
      cta: commentFunnel.ctaLine,
    },
    {
      angle: 'Sofra & Kaydetme Rehberi',
      hook: `${boundProduct.name} alırken çoğu kişinin bilmediği 3 doğal üretim işareti`,
      cta: `Kaydetmeyi unutmayın · pekefe.com`,
    },
  ];
  const pack: GeneratedSocialPack = {
    ...finalCore,
    id: packId,
    approvalStatus,
    guardrailAudit,
    algorithmReport,
    abHooks: defaultAbHooks,
    selectedHookIndex: 0,
    carouselVisualUrls: buildDefaultCarouselUrls(packId, false),
    createdAt: new Date().toISOString(),
    visuals: buildSocialVisualUrls(packId, false),
    aiGeneratedVisuals: existingForProduct?.aiGeneratedVisuals || [],
    publishStatus: {},
  };

  const nextPacks = [pack, ...config.packs.filter((p) => p.productId !== pack.productId)].slice(0, 50);
  await saveSocialMediaConfig({ packs: nextPacks });

  return pack;
}

export async function updatePackWorkflow(
  packId: string,
  params: {
    approvalStatus?: ApprovalStatus;
    scheduledAt?: string | null;
    reviewNote?: string | null;
    actorEmail?: string | null;
  }
): Promise<GeneratedSocialPack | null> {
  const config = await getSocialMediaConfig();
  const idx = config.packs.findIndex((p) => p.id === packId);
  if (idx === -1) return null;

  const existing = config.packs[idx];
  const truth = await getProductTruthById(existing.productId).catch(() => null);
  const audit = auditSocialPackWithGuardrails(existing, truth);

  const requestedStatus = params.approvalStatus || existing.approvalStatus || 'AI_GENERATED';
  if ((requestedStatus === 'APPROVED' || requestedStatus === 'SCHEDULED') && !audit.passed) {
    const firstBlock = audit.violations.find((v) => v.severity === 'BLOCK');
    throw new Error(
      `Guardrail engeli nedeniyle onaylanamaz: ${firstBlock?.message || 'Yasaklı ifade tespit edildi.'}`
    );
  }

  const nowIso = new Date().toISOString();
  const updated: GeneratedSocialPack = {
    ...existing,
    approvalStatus: requestedStatus,
    guardrailAudit: audit,
    scheduledAt: params.scheduledAt !== undefined ? params.scheduledAt : existing.scheduledAt,
    reviewNote: params.reviewNote !== undefined ? params.reviewNote : existing.reviewNote,
    ...(requestedStatus === 'APPROVED' || requestedStatus === 'SCHEDULED'
      ? {
          approvedBy: params.actorEmail || existing.approvedBy || 'admin',
          approvedAt: nowIso,
        }
      : {}),
  };

  const nextPacks = [...config.packs];
  nextPacks[idx] = updated;
  await persistSocialConfig({ ...config, packs: nextPacks });
  return updated;
}

/**
 * Bir icerik paketini secili platforma (veya 'all' ile bagli tum platformlara) otomatik yayinlar.
 * MARKA ANAYASASI (Bölüm 13/14): Yayın öncesi yönetici onayı (APPROVED / SCHEDULED) ve Guardrail geçişi zorunludur.
 */
export type SocialPublishTarget =
  | 'all'
  | 'instagram'
  | 'instagramPost'
  | 'instagramCarousel'
  | 'instagramStory'
  | 'facebook'
  | 'facebookPost'
  | 'whatsapp'
  | 'youtube'
  | 'googleBusiness';

export async function publishSocialPack(
  packId: string,
  rawTarget: SocialPublishTarget = 'all'
): Promise<{ pack: GeneratedSocialPack; results: Record<string, any> }> {
  const target: Exclude<SocialPublishTarget, 'instagram' | 'facebook'> =
    rawTarget === 'instagram' ? 'instagramPost' : rawTarget === 'facebook' ? 'facebookPost' : rawTarget;
  const config = await getSocialMediaConfig();
  const idx = config.packs.findIndex((p) => p.id === packId);
  if (idx < 0) throw new Error('İçerik paketi bulunamadı.');

  const pack = { ...config.packs[idx], publishStatus: { ...(config.packs[idx].publishStatus || {}) } };

  const currentApproval = pack.approvalStatus || 'AI_GENERATED';
  if (!['APPROVED', 'SCHEDULED', 'PUBLISHED', 'FAILED'].includes(currentApproval)) {
    throw new Error(
      'Yayın öncesi yönetici onayı zorunludur. Lütfen önce "Onay Merkezi"nden içeriği ONAYLA (APPROVED) durumuna alın.'
    );
  }

  const productTruth = await getProductTruthById(pack.productId).catch(() => null);
  const prePublishAudit = auditSocialPackWithGuardrails(pack, productTruth);
  pack.guardrailAudit = prePublishAudit;
  if (!prePublishAudit.passed) {
    pack.approvalStatus = 'REVISION_REQUIRED';
    const nextPacks = [...config.packs];
    nextPacks[idx] = pack;
    await saveSocialMediaConfig({ packs: nextPacks });
    const firstBlock = prePublishAudit.violations.find((v) => v.severity === 'BLOCK');
    throw new Error(
      `Marka Anayasası (Guardrail) yayın kilidi: ${firstBlock?.message || 'Yasaklı ifade tespit edildi.'}${firstBlock?.matchedText ? ` ("${firstBlock.matchedText}")` : ''}`
    );
  }

  const absVisuals = buildSocialVisualUrls(pack.id, true);
  const primaryIgImageUrl = resolveAbsoluteMediaUrl(pack.selectedVisualUrl, absVisuals.instagramPost);
  const primaryFbImageUrl = resolveAbsoluteMediaUrl(pack.selectedVisualUrl, absVisuals.facebookPost);
  const results: Record<string, any> = {};
  const nowIso = new Date().toISOString();

  // 1. Instagram Post (Meta Graph API v21 — Seçili AI/Şablon Görseli)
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
              image_url: primaryIgImageUrl,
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

  // 1B. Instagram Carousel (Meta Graph API v21 — Çoklu Slayt Serisi)
  if (target === 'instagramCarousel' && config.instagram.enabled) {
    if (config.instagram.accountId && config.instagram.accessToken) {
      try {
        const rawSlides =
          Array.isArray(pack.carouselVisualUrls) && pack.carouselVisualUrls.length >= 2
            ? pack.carouselVisualUrls
            : buildDefaultCarouselUrls(pack.id, true);
        const slideAbsUrls = rawSlides
          .slice(0, 6)
          .map((u, i) => (i === 0 && pack.selectedVisualUrl ? primaryIgImageUrl : resolveAbsoluteMediaUrl(u, absVisuals.instagramPost)));

        const childIds: string[] = [];
        for (const slideUrl of slideAbsUrls) {
          const itemRes = await fetch(
            `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}/media`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                image_url: slideUrl,
                is_carousel_item: true,
                access_token: config.instagram.accessToken,
              }),
            }
          );
          const itemData = await itemRes.json();
          if (!itemRes.ok || !itemData.id) {
            throw new Error(itemData?.error?.message || 'Carousel slayt konteyneri oluşturulamadı.');
          }
          childIds.push(String(itemData.id));
        }

        const caption = `${pack.instagram.post.caption}\n\n${pack.instagram.post.hashtags.join(' ')}`;
        const carouselRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}/media`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              media_type: 'CAROUSEL',
              children: childIds,
              caption,
              access_token: config.instagram.accessToken,
            }),
          }
        );
        const carouselData = await carouselRes.json();
        if (!carouselRes.ok || !carouselData.id) {
          throw new Error(carouselData?.error?.message || 'Instagram Carousel konteyneri oluşturulamadı.');
        }

        const pubRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}/media_publish`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              creation_id: carouselData.id,
              access_token: config.instagram.accessToken,
            }),
          }
        );
        const pubData = await pubRes.json();
        if (!pubRes.ok || !pubData.id) {
          throw new Error(pubData?.error?.message || 'Instagram Carousel yayınlanamadı.');
        }

        pack.publishStatus.instagramCarousel = {
          status: 'published',
          externalId: String(pubData.id),
          message: `${childIds.length} slaytlı Instagram Carousel olarak yayınlandı.`,
          at: nowIso,
        };
        results.instagramCarousel = { ok: true, id: pubData.id, slides: childIds.length };
      } catch (err: any) {
        pack.publishStatus.instagramCarousel = { status: 'failed', message: err?.message, at: nowIso };
        results.instagramCarousel = { ok: false, error: err?.message };
      }
    } else {
      results.instagramCarousel = { ok: false, error: 'Instagram Business Account ID ve Access Token eksik.' };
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
              url: primaryFbImageUrl,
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

  // Her denenen platform sonucunu kalıcı IntegrationLog tablosuna yaz (Hata / Başarı Denetim Logu)
  for (const [platKey, resObj] of Object.entries(results)) {
    const ok = Boolean((resObj as any)?.ok);
    const msg = ok
      ? `${pack.productName} başarıyla yayınlandı.`
      : String((resObj as any)?.error || 'Yayınlama hatası');
    await recordPublishLog({
      packId: pack.id,
      platform: platKey,
      status: ok ? 'published' : 'failed',
      message: msg,
    });
  }

  const resultValues = Object.values(results);
  const anyPublished = resultValues.some((r: any) => r?.ok);
  const anyFailed = resultValues.some((r: any) => r && r.ok === false);
  if (anyPublished) {
    pack.approvalStatus = 'PUBLISHED';
  } else if (anyFailed && resultValues.length > 0) {
    pack.approvalStatus = 'FAILED';
  }

  const nextPacks = [...config.packs];
  nextPacks[idx] = pack;
  await saveSocialMediaConfig({ packs: nextPacks });

  return { pack, results };
}

/**
 * Yeni urun eklendiginde (POST /api/products) arka planda cagrilir:
 * 5 platformluk kanca yontemli icerik paketini AI_GENERATED / IN_REVIEW olarak hazirlar.
 * MARKA ANAYASASI (Bölüm 13/14): Yönetici onayı (APPROVED) olmadan canlı hesaplara otomatik yayın YAPILMAZ.
 */
export async function handleNewProductSocialAutomation(
  product: SocialProductInput
): Promise<{ generated: boolean; packId?: string }> {
  try {
    const config = await getSocialMediaConfig();
    if (!config.enabled || !config.autoGenerateOnNewProduct) {
      return { generated: false };
    }
    const pack = await generateSocialPackForProduct(product, {
      tone: 'heritage',
      pillar: 'product_spotlight',
    });
    return { generated: true, packId: pack.id };
  } catch (err: any) {
    console.warn('[SOCIAL AUTOMATION ERROR]', err?.message);
    return { generated: false };
  }
}

/**
 * Tek bir içerik paketi için 3 farklı reklam psikolojisi / A/B kanca açısı üretir.
 */
export async function generateAbHooksForPack(packId: string): Promise<GeneratedSocialPack | null> {
  const config = await getSocialMediaConfig();
  const idx = config.packs.findIndex((p) => p.id === packId);
  if (idx === -1) return null;

  const pack = config.packs[idx];
  const truth = await getProductTruthById(pack.productId).catch(() => null);
  const funnel = getCommentKeywordFunnelForProduct(pack.productName, pack.productCategory);
  const apiKey = process.env.GEMINI_API_KEY || '';

  let hooks: AbHookVariation[] = [
    {
      angle: 'Merak & Zıtlık Kancası',
      hook: `Market raflarında göremeyeceğiniz fark: ${pack.productName} neden İspir'den tek mevsim çıkar?`,
      cta: funnel.ctaLine,
    },
    {
      angle: 'Üretim & Coğrafya Kanıtı',
      hook: `2014'ten beri katkı ve ilave şeker olmadan: Gerçek ${pack.productName} böyle anlaşılır.`,
      cta: `Ürünü ve üretim hikâyesini pekefe.com'da inceleyin.`,
    },
    {
      angle: 'Sofra & Kaydetme Tetikleyici',
      hook: `Kahvaltı sofranızda bir kaşıkla farkı anlayacağınız geleneksel İspir sırrı.`,
      cta: `Bu gönderiyi kaydedin · ${funnel.ctaLine}`,
    },
  ];

  if (apiKey) {
    const prompt = `Sen PEKEFE'nin dönüşüm ve kanca uzmanısın. Aşağıdaki ürün için 3 farklı psikolojik açıdan Instagram/Reels açılış kancası ve CTA üret.
Ürün: ${pack.productName} (${pack.productCategory})
Ürün Gerçeği: ${truth ? truth.verifiedBrandStory : pack.contentIntelligence?.proof || ''}
Yorum Anahtar Kelimesi CTA Örneği: ${funnel.ctaLine}
KESİN KURALLAR: Fiyat/TL/₺ yazma; Dut Gün Pekmezi için odun ateşi veya bakır kazan yazma; tıbbi tedavi/şifa vaadi verme.
Sadece geçerli JSON dizisi döndür: [{"angle":"...","hook":"6-14 kelimelik vurucu cümle","cta":"..."}]`;

    for (const modelName of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.8, responseMimeType: 'application/json' },
            }),
            signal: AbortSignal.timeout(12000),
          }
        );
        if (!res.ok) continue;
        const json = await res.json();
        const raw = String(json?.candidates?.[0]?.content?.parts?.[0]?.text || '')
          .replace(/^```json\s*/i, '')
          .replace(/```$/i, '')
          .trim();
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          hooks = parsed.slice(0, 4).map((h: any, i: number) => ({
            angle: stripPriceMentions(String(h?.angle || `Açı ${i + 1}`)),
            hook: stripPriceMentions(String(h?.hook || '')),
            cta: stripPriceMentions(String(h?.cta || funnel.ctaLine)),
          }));
          break;
        }
      } catch {}
    }
  }

  const nextPacks = [...config.packs];
  nextPacks[idx] = { ...pack, abHooks: hooks, selectedHookIndex: 0 };
  await saveSocialMediaConfig({ packs: nextPacks });
  return nextPacks[idx];
}

/**
 * Haftalık akıllı otopilot takvimini prime-time pencerelerine göre doldurur.
 */
export async function autoScheduleWeekPacks(params: {
  productsPool: SocialProductInput[];
  daysOfWeek?: number[];
  primeTimes?: string[];
  count?: number;
  generateMissing?: boolean;
}): Promise<{ scheduledCount: number; generatedCount: number; packIds: string[] }> {
  const config = await getSocialMediaConfig();
  const ap = config.autopilot || createDefaultAutopilotConfig();
  const allowedDays = params.daysOfWeek?.length ? params.daysOfWeek : ap.daysOfWeek;
  const times = params.primeTimes?.length ? params.primeTimes : ap.primeTimes;
  const targetCount = Math.min(7, Math.max(1, Number(params.count || allowedDays.length || 3)));

  // Önümüzdeki 14 gün içinden hedef gün+saat slotlarını sırayla topla
  const slotDates: Date[] = [];
  const baseNow = new Date();
  for (let dOffset = 0; dOffset < 14 && slotDates.length < targetCount; dOffset++) {
    const candidateDay = new Date(baseNow);
    candidateDay.setDate(baseNow.getDate() + dOffset);
    if (!allowedDays.includes(candidateDay.getDay())) continue;
    for (const t of times) {
      const [hh, mm] = String(t).split(':').map(Number);
      const dt = new Date(candidateDay);
      dt.setHours(Number.isFinite(hh) ? hh : 19, Number.isFinite(mm) ? mm : 30, 0, 0);
      if (dt.getTime() > baseNow.getTime() + 10 * 60 * 1000) {
        slotDates.push(dt);
        if (slotDates.length >= targetCount) break;
      }
    }
  }

  let currentConfig = await getSocialMediaConfig();
  let generatedCount = 0;
  const pillars: ContentPillar[] = ['product_spotlight', 'educational', 'brand_story', 'campaign_sales'];

  // Önce mevcut Guardrail temiz ama henüz SCHEDULED/PUBLISHED olmayan paketleri aday al
  let readyPool = currentConfig.packs.filter(
    (p) => p.guardrailAudit?.passed !== false && !['SCHEDULED', 'PUBLISHED'].includes(String(p.approvalStatus || ''))
  );

  // Eksik varsa canlı ürün havuzundan yeni paket üret (maksimum 3 yeni üretimle timeout koruması)
  if (params.generateMissing !== false && readyPool.length < slotDates.length && params.productsPool.length > 0) {
    const usedIds = new Set(currentConfig.packs.map((p) => String(p.productId)));
    const freshProducts = params.productsPool.filter((pr) => !usedIds.has(String(pr.id)));
    const candidates = freshProducts.length > 0 ? freshProducts : params.productsPool;
    const needed = Math.min(3, slotDates.length - readyPool.length);

    for (let i = 0; i < needed && i < candidates.length; i++) {
      const created = await generateSocialPackForProduct(candidates[i], {
        tone: i % 2 === 0 ? 'viral' : 'heritage',
        pillar: pillars[i % pillars.length],
      });
      if (created.guardrailAudit?.passed !== false) {
        generatedCount++;
      }
    }
    currentConfig = await getSocialMediaConfig();
    readyPool = currentConfig.packs.filter(
      (p) => p.guardrailAudit?.passed !== false && !['SCHEDULED', 'PUBLISHED'].includes(String(p.approvalStatus || ''))
    );
  }

  const nowIso = new Date().toISOString();
  const scheduledIds: string[] = [];
  const nextPacks = [...currentConfig.packs];

  for (let i = 0; i < slotDates.length && i < readyPool.length; i++) {
    const targetPack = readyPool[i];
    const pIdx = nextPacks.findIndex((p) => p.id === targetPack.id);
    if (pIdx >= 0) {
      nextPacks[pIdx] = {
        ...nextPacks[pIdx],
        approvalStatus: 'SCHEDULED',
        scheduledAt: slotDates[i].toISOString(),
        approvedBy: 'Otopilot Takvim',
        approvedAt: nowIso,
      };
      scheduledIds.push(targetPack.id);
    }
  }

  if (scheduledIds.length > 0) {
    await saveSocialMediaConfig({ packs: nextPacks });
  }

  return {
    scheduledCount: scheduledIds.length,
    generatedCount,
    packIds: scheduledIds,
  };
}

/**
 * Zamanı gelmiş SCHEDULED paketleri (ve isteğe bağlı otomatik onaylı yüksek skorlu paketleri) yayınlar.
 */
export async function runSocialAutopilotCron(): Promise<{
  success: boolean;
  skipped?: boolean;
  reason?: string;
  checkedAt: string;
  dueCount: number;
  publishedCount: number;
  failedCount: number;
  details: Array<{ packId: string; productName: string; ok: boolean; error?: string }>;
}> {
  const checkedAt = new Date().toISOString();
  const config = await getSocialMediaConfig();
  if (!config.enabled) {
    return {
      success: true,
      skipped: true,
      reason: 'Sosyal medya motoru pasif.',
      checkedAt,
      dueCount: 0,
      publishedCount: 0,
      failedCount: 0,
      details: [],
    };
  }

  const ap = config.autopilot || createDefaultAutopilotConfig();
  const nowMs = Date.now();
  const duePacks = (config.packs || []).filter((p) => {
    const schedMs = p.scheduledAt ? new Date(p.scheduledAt).getTime() : NaN;
    const isDueTime = Number.isFinite(schedMs) && schedMs <= nowMs;
    if (!isDueTime) return false;
    if (p.approvalStatus === 'SCHEDULED') return true;
    if (
      ap.enabled &&
      ap.autoApprovePassingPacks &&
      p.approvalStatus === 'AI_GENERATED' &&
      p.guardrailAudit?.passed !== false &&
      Number(p.algorithmReport?.totalScore || 0) >= Number(ap.minAlgorithmScore || 85)
    ) {
      return true;
    }
    return false;
  });

  const activeTargets: SocialPublishTarget[] = [];
  if (ap.channels.instagramPost) activeTargets.push('instagramPost');
  if (ap.channels.instagramCarousel) activeTargets.push('instagramCarousel');
  if (ap.channels.instagramStory) activeTargets.push('instagramStory');
  if (ap.channels.facebookPost) activeTargets.push('facebookPost');
  if (ap.channels.whatsapp) activeTargets.push('whatsapp');
  if (ap.channels.youtube) activeTargets.push('youtube');
  if (ap.channels.googleBusiness) activeTargets.push('googleBusiness');

  const details: Array<{ packId: string; productName: string; ok: boolean; error?: string }> = [];
  let publishedCount = 0;
  let failedCount = 0;

  for (const pack of duePacks.slice(0, 5)) {
    try {
      if (pack.approvalStatus === 'AI_GENERATED') {
        await updatePackWorkflow(pack.id, { approvalStatus: 'SCHEDULED', actorEmail: 'Otopilot' });
      }
      if (activeTargets.length === 0) {
        const out = await publishSocialPack(pack.id, 'all');
        const ok = Object.values(out.results || {}).some((r: any) => r?.ok);
        if (ok) publishedCount++;
        else failedCount++;
        details.push({ packId: pack.id, productName: pack.productName, ok });
      } else {
        let anyOk = false;
        let lastErr: string | undefined;
        for (const t of activeTargets) {
          const out = await publishSocialPack(pack.id, t);
          if (out.results?.[t]?.ok) anyOk = true;
          else if (out.results?.[t]?.error) lastErr = out.results[t].error;
        }
        if (anyOk) publishedCount++;
        else failedCount++;
        details.push({ packId: pack.id, productName: pack.productName, ok: anyOk, error: anyOk ? undefined : lastErr });
      }
    } catch (err: any) {
      failedCount++;
      details.push({
        packId: pack.id,
        productName: pack.productName,
        ok: false,
        error: err?.message || 'Yayınlama hatası',
      });
    }
  }

  await saveSocialMediaConfig({
    autopilot: {
      ...ap,
      lastRunAt: checkedAt,
      lastRunSummary: `${duePacks.length} bekleyen · ${publishedCount} yayınlandı · ${failedCount} hata`,
    },
  });

  return {
    success: true,
    checkedAt,
    dueCount: duePacks.length,
    publishedCount,
    failedCount,
    details,
  };
}
