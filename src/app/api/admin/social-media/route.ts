import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-helpers';
import { getPublishedProductsServer } from '@/lib/category-server';
import {
  autoScheduleWeekPacks,
  generateAbHooksForPack,
  generateSocialPackForProduct,
  getSocialMediaConfig,
  publishSocialPack,
  runSocialAutopilotCron,
  saveSocialMediaConfig,
  updatePackWorkflow,
  updateSocialPackContent,
} from '@/lib/social-media-engine';
import { PLATFORM_CAPABILITIES } from '@/lib/platform-intelligence';
import { PEKEFE_VISUAL_TEMPLATES } from '@/lib/visual-templates';
import { evaluatePackReachAlgorithm } from '@/lib/social-reach-algorithm';
import {
  HARD_FORBIDDEN_PATTERNS,
  listAllBrandDocuments,
  PEKEFE_BRAND_IDENTITY,
  PEKEFE_TYPOGRAPHY,
  PEKEFE_VISUAL_PALETTE,
} from '@/lib/brand-brain';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/social-media
 * Ayarlar (tokenlar maskeli), uretilmis 5-platform icerik paketleri ve canli urun listesini doner.
 */
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const [config, products] = await Promise.all([
      getSocialMediaConfig(),
      getPublishedProductsServer().catch(() => []),
    ]);

    const packs = (config.packs || []).map((p) => ({
      ...p,
      algorithmReport: p.algorithmReport || evaluatePackReachAlgorithm(p, p.guardrailAudit),
    }));
    const dashboardMetrics = {
      total: packs.length,
      draft: packs.filter((p) => !p.approvalStatus || p.approvalStatus === 'DRAFT' || p.approvalStatus === 'AI_GENERATED').length,
      inReview: packs.filter((p) => p.approvalStatus === 'IN_REVIEW' || p.approvalStatus === 'REVISION_REQUIRED').length,
      approved: packs.filter((p) => p.approvalStatus === 'APPROVED').length,
      scheduled: packs.filter((p) => p.approvalStatus === 'SCHEDULED').length,
      published: packs.filter((p) => p.approvalStatus === 'PUBLISHED').length,
      failed: packs.filter((p) => p.approvalStatus === 'FAILED').length,
    };

    return NextResponse.json({
      aiCapabilities: {
        hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
        textModel: 'Google Gemini 2.5 Pro + 2.5 Flash (Aktif)',
        imageEngines: Boolean(process.env.GEMINI_API_KEY)
          ? ['Google Gemini 2.5 Flash Image', 'Google Imagen 3 / 4', 'FLUX.1 AI', 'PEKEFE 5-Tema Stüdyo']
          : ['FLUX.1 AI', 'PEKEFE 5-Tema Stüdyo'],
      },
      dashboardMetrics,
      brandBrain: {
        identity: PEKEFE_BRAND_IDENTITY,
        palette: PEKEFE_VISUAL_PALETTE,
        typography: PEKEFE_TYPOGRAPHY,
        forbiddenRules: HARD_FORBIDDEN_PATTERNS.map((r) => ({ id: r.id, label: r.label })),
        documents: listAllBrandDocuments(),
      },
      platformCapabilities: PLATFORM_CAPABILITIES,
      visualTemplates: PEKEFE_VISUAL_TEMPLATES,
      settings: {
        enabled: config.enabled,
        autoGenerateOnNewProduct: config.autoGenerateOnNewProduct,
        autoPublishOnNewProduct: config.autoPublishOnNewProduct,
        instagram: {
          enabled: config.instagram.enabled,
          accountId: config.instagram.accountId,
          hasAccessToken: Boolean(config.instagram.accessToken),
          publishPost: config.instagram.publishPost,
          publishStory: config.instagram.publishStory,
        },
        facebook: {
          enabled: config.facebook.enabled,
          pageId: config.facebook.pageId,
          hasPageAccessToken: Boolean(config.facebook.pageAccessToken),
        },
        whatsapp: {
          enabled: config.whatsapp.enabled,
          broadcastPhones: config.whatsapp.broadcastPhones,
        },
        youtube: {
          enabled: config.youtube.enabled,
          channelHandle: config.youtube.channelHandle,
          webhookUrl: config.youtube.webhookUrl,
        },
        googleBusiness: {
          enabled: config.googleBusiness.enabled,
          locationName: config.googleBusiness.locationName,
          webhookUrl: config.googleBusiness.webhookUrl,
        },
        universalWebhookUrl: config.universalWebhookUrl,
        brandVoice: config.brandVoice,
        autopilot: config.autopilot,
      },
      packs,
      products: (products || []).map((p: any) => ({
        id: String(p.id),
        name: String(p.name || ''),
        slug: String(p.slug || p.id),
        category: String(p.category || ''),
        price: Number(p.price || 0),
        image: p.image || '/pekefe-dut-pekmezi-kavanoz-tr.jpg',
        shortDesc: p.shortDesc || '',
        desc: p.desc || '',
      })),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Sosyal medya verileri alınamadı.' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/social-media
 * Actions: save-settings | generate | publish | delete-pack
 */
export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const action = body.action || 'save-settings';

    if (action === 'generate') {
      const products = await getPublishedProductsServer().catch(() => []);
      const target = products.find(
        (p: any) => String(p.id) === String(body.productId) || String(p.slug) === String(body.productId)
      );
      if (!target) {
        return NextResponse.json({ error: 'Ürün bulunamadı.' }, { status: 404 });
      }
      const pack = await generateSocialPackForProduct(target, {
        tone: body.tone || 'viral',
        pillar: body.pillar || 'product_spotlight',
        targetAudience: typeof body.targetAudience === 'string' ? body.targetAudience : '',
        publishGoal: typeof body.publishGoal === 'string' ? body.publishGoal : '',
        contentTopic: typeof body.contentTopic === 'string' ? body.contentTopic : '',
        customBrief: typeof body.customBrief === 'string' ? body.customBrief : '',
      });
      return NextResponse.json({ success: true, pack });
    }

    if (action === 'publish') {
      if (!body.packId) {
        return NextResponse.json({ error: 'İçerik paketi ID zorunludur.' }, { status: 400 });
      }
      const out = await publishSocialPack(String(body.packId), body.target || 'all');
      return NextResponse.json({ success: true, ...out });
    }

    if (action === 'update-pack') {
      if (!body.packId || !body.patch) {
        return NextResponse.json({ error: 'Paket ID ve güncelleme verisi zorunludur.' }, { status: 400 });
      }
      const updated = await updateSocialPackContent(String(body.packId), body.patch);
      if (!updated) {
        return NextResponse.json({ error: 'İçerik paketi bulunamadı.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, pack: updated });
    }

    if (action === 'select-media') {
      if (!body.packId) {
        return NextResponse.json({ error: 'Paket ID zorunludur.' }, { status: 400 });
      }
      const updated = await updateSocialPackContent(String(body.packId), {
        ...(body.selectedVisualUrl !== undefined ? { selectedVisualUrl: String(body.selectedVisualUrl || '') } : {}),
        ...(Array.isArray(body.carouselVisualUrls) ? { carouselVisualUrls: body.carouselVisualUrls.map(String) } : {}),
        ...(typeof body.selectedHookIndex === 'number' ? { selectedHookIndex: body.selectedHookIndex } : {}),
      });
      if (!updated) {
        return NextResponse.json({ error: 'İçerik paketi bulunamadı.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, pack: updated });
    }

    if (action === 'generate-hooks') {
      if (!body.packId) {
        return NextResponse.json({ error: 'Paket ID zorunludur.' }, { status: 400 });
      }
      const updated = await generateAbHooksForPack(String(body.packId));
      if (!updated) {
        return NextResponse.json({ error: 'İçerik paketi bulunamadı.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, pack: updated });
    }

    if (action === 'auto-fill-week') {
      const products = await getPublishedProductsServer().catch(() => []);
      const out = await autoScheduleWeekPacks({
        productsPool: products,
        daysOfWeek: Array.isArray(body.daysOfWeek) ? body.daysOfWeek : undefined,
        primeTimes: Array.isArray(body.primeTimes) ? body.primeTimes : undefined,
        count: body.count ? Number(body.count) : undefined,
        generateMissing: body.generateMissing !== false,
      });
      return NextResponse.json({ success: true, ...out });
    }

    if (action === 'run-cron-now') {
      const out = await runSocialAutopilotCron();
      return NextResponse.json(out);
    }

    if (action === 'save-autopilot') {
      const saved = await saveSocialMediaConfig({ autopilot: body.autopilot || {} });
      return NextResponse.json({ success: true, autopilot: saved.autopilot });
    }

    if (action === 'set-workflow') {
      if (!body.packId) {
        return NextResponse.json({ error: 'İçerik paketi ID zorunludur.' }, { status: 400 });
      }
      const updated = await updatePackWorkflow(String(body.packId), {
        approvalStatus: body.approvalStatus,
        scheduledAt: body.scheduledAt,
        reviewNote: body.reviewNote,
        actorEmail: auth.session.user.email || auth.session.user.name || 'admin',
      });
      if (!updated) {
        return NextResponse.json({ error: 'İçerik paketi bulunamadı.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, pack: updated });
    }

    if (action === 'delete-pack') {
      const current = await getSocialMediaConfig();
      const filtered = current.packs.filter((p) => p.id !== String(body.packId));
      await saveSocialMediaConfig({ packs: filtered });
      return NextResponse.json({ success: true });
    }

    if (action === 'save-brand-voice') {
      const bv = body.brandVoice || {};
      const updated = await saveSocialMediaConfig({
        brandVoice: {
          addressing: bv.addressing === 'Sen' ? 'Sen' : 'Siz',
          voice: bv.voice === 'Şeffaf Üretim' ? 'Şeffaf Üretim' : 'Doğal & Zanaatkâr',
          campaignSeason: String(bv.campaignSeason || 'Yeni Hasat Sezonu').trim().slice(0, 120),
          forbidden: String(bv.forbidden || '').trim().slice(0, 500),
          igTags: String(bv.igTags || '').trim().slice(0, 300),
          ytTags: String(bv.ytTags || '').trim().slice(0, 300),
        },
      });
      return NextResponse.json({ success: true, brandVoice: updated.brandVoice });
    }

    // Default: save-settings
    const current = await getSocialMediaConfig();
    const patch: any = {};
    if (typeof body.enabled === 'boolean') patch.enabled = body.enabled;
    if (typeof body.autoGenerateOnNewProduct === 'boolean') {
      patch.autoGenerateOnNewProduct = body.autoGenerateOnNewProduct;
    }
    if (typeof body.autoPublishOnNewProduct === 'boolean') {
      patch.autoPublishOnNewProduct = body.autoPublishOnNewProduct;
    }
    if (typeof body.universalWebhookUrl === 'string') {
      patch.universalWebhookUrl = body.universalWebhookUrl.trim();
    }
    if (body.brandVoice && typeof body.brandVoice === 'object') {
      patch.brandVoice = body.brandVoice;
    }
    if (body.autopilot && typeof body.autopilot === 'object') {
      patch.autopilot = body.autopilot;
    }

    if (body.instagram && typeof body.instagram === 'object') {
      patch.instagram = {
        ...current.instagram,
        enabled: body.instagram.enabled ?? current.instagram.enabled,
        accountId: typeof body.instagram.accountId === 'string' ? body.instagram.accountId.trim() : current.instagram.accountId,
        publishPost: body.instagram.publishPost ?? current.instagram.publishPost,
        publishStory: body.instagram.publishStory ?? current.instagram.publishStory,
        ...(body.instagram.accessToken && String(body.instagram.accessToken).trim()
          ? { accessToken: String(body.instagram.accessToken).trim() }
          : {}),
      };
    }

    if (body.facebook && typeof body.facebook === 'object') {
      patch.facebook = {
        ...current.facebook,
        enabled: body.facebook.enabled ?? current.facebook.enabled,
        pageId: typeof body.facebook.pageId === 'string' ? body.facebook.pageId.trim() : current.facebook.pageId,
        ...(body.facebook.pageAccessToken && String(body.facebook.pageAccessToken).trim()
          ? { pageAccessToken: String(body.facebook.pageAccessToken).trim() }
          : {}),
      };
    }

    if (body.whatsapp && typeof body.whatsapp === 'object') {
      patch.whatsapp = {
        ...current.whatsapp,
        enabled: body.whatsapp.enabled ?? current.whatsapp.enabled,
        broadcastPhones:
          typeof body.whatsapp.broadcastPhones === 'string'
            ? body.whatsapp.broadcastPhones.trim()
            : current.whatsapp.broadcastPhones,
      };
    }

    if (body.youtube && typeof body.youtube === 'object') {
      patch.youtube = {
        ...current.youtube,
        enabled: body.youtube.enabled ?? current.youtube.enabled,
        channelHandle:
          typeof body.youtube.channelHandle === 'string'
            ? body.youtube.channelHandle.trim()
            : current.youtube.channelHandle,
        webhookUrl:
          typeof body.youtube.webhookUrl === 'string'
            ? body.youtube.webhookUrl.trim()
            : current.youtube.webhookUrl,
      };
    }

    if (body.googleBusiness && typeof body.googleBusiness === 'object') {
      patch.googleBusiness = {
        ...current.googleBusiness,
        enabled: body.googleBusiness.enabled ?? current.googleBusiness.enabled,
        locationName:
          typeof body.googleBusiness.locationName === 'string'
            ? body.googleBusiness.locationName.trim()
            : current.googleBusiness.locationName,
        webhookUrl:
          typeof body.googleBusiness.webhookUrl === 'string'
            ? body.googleBusiness.webhookUrl.trim()
            : current.googleBusiness.webhookUrl,
      };
    }

    await saveSocialMediaConfig(patch);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'İşlem sırasında hata oluştu.' },
      { status: 500 }
    );
  }
}
