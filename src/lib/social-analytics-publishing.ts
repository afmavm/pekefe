import { prisma, withTimeout } from '@/lib/prisma';
import { getSocialMediaConfig } from '@/lib/social-media-engine';
import { PLATFORM_CAPABILITIES } from '@/lib/platform-intelligence';

/**
 * PEKEFE PUBLISHING LOGS & REAL ANALYTICS INTELLIGENCE (Bölüm 14 & 15)
 *
 * KURAL: Platformlardan YALNIZCA gerçekten alınabilen veriler raporlanır.
 * Veri alınamıyorsa sıfır veya tahmini istatistikler ASLA gerçek veri gibi gösterilmez;
 * açıkça status: 'UNAVAILABLE' ve null olarak döndürülür.
 */

const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';
const INTEGRATION_ID = 'pekefe-social-media-engine';

export interface PublishAuditLogEntry {
  id: string;
  packId?: string;
  platform: string;
  status: 'published' | 'failed';
  message: string;
  at: string;
}

export interface RealPlatformMetricItem {
  id: string;
  platform: 'instagram' | 'facebook';
  title: string;
  permalink?: string;
  createdAt: string;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  reach: number | null;
  impressions: number | null;
  engagementTotal: number;
}

export interface RealAnalyticsReport {
  generatedAt: string;
  connections: {
    instagram: {
      connected: boolean;
      username?: string;
      followersCount: number | null;
      mediaCount: number | null;
      statusMessage: string;
      errorCode?: number;
      errorSubcode?: number;
      fbtraceId?: string;
    };
    facebook: {
      connected: boolean;
      pageName?: string;
      followersCount: number | null;
      statusMessage: string;
      errorCode?: number;
      errorSubcode?: number;
      fbtraceId?: string;
    };
    whatsapp: {
      connected: boolean;
      statusMessage: string;
    };
  };
  unavailablePlatforms: Array<{ id: string; name: string; reason: string }>;
  recentRealPosts: RealPlatformMetricItem[];
  topPerforming: RealPlatformMetricItem[];
  recommendations: string[];
  publishLogs: PublishAuditLogEntry[];
}

export async function recordPublishLog(entry: {
  packId: string;
  platform: string;
  status: 'published' | 'failed';
  message: string;
}): Promise<void> {
  try {
    await withTimeout(
      prisma.integrationLog.create({
        data: {
          integrationId: INTEGRATION_ID,
          time: new Date().toISOString(),
          message: `[${entry.platform}] (${entry.packId}) ${entry.message}`.slice(0, 185),
          status: entry.status === 'published' ? 'SUCCESS' : 'ERROR',
        },
      }),
      1500,
      null
    );
  } catch {
    // Non-blocking audit log
  }
}

export async function getRecentPublishLogs(limit = 30): Promise<PublishAuditLogEntry[]> {
  try {
    const rows = await withTimeout(
      prisma.integrationLog.findMany({
        where: { integrationId: INTEGRATION_ID },
        orderBy: { createdAt: 'desc' },
        take: limit,
      }),
      1500,
      []
    );
    return (rows || []).map((r: any) => {
      const msg = String(r.message || '');
      const m = msg.match(/^\[([^\]]+)\]\s*\(([^)]+)\)\s*(.*)$/);
      return {
        id: String(r.id),
        platform: m ? m[1] : 'social',
        packId: m ? m[2] : undefined,
        status: r.status === 'SUCCESS' ? 'published' : 'failed',
        message: m ? m[3] : msg,
        at: r.createdAt ? new Date(r.createdAt).toISOString() : String(r.time || ''),
      };
    });
  } catch {
    return [];
  }
}

/**
 * Meta Graph API v21 üzerinden YALNIZCA gerçek Instagram & Facebook verilerini çeker.
 * API bağlantısı veya izin yoksa tahmini/sahte sayı ÜRETMEZ; açıkça UNAVAILABLE bildirir.
 */
export async function fetchRealSocialAnalytics(): Promise<RealAnalyticsReport> {
  const config = await getSocialMediaConfig();
  const recentRealPosts: RealPlatformMetricItem[] = [];

  const connections: RealAnalyticsReport['connections'] = {
    instagram: {
      connected: false,
      followersCount: null,
      mediaCount: null,
      statusMessage: 'Instagram Business Account ID veya Access Token tanımlı değil.',
    },
    facebook: {
      connected: false,
      followersCount: null,
      statusMessage: 'Facebook Page ID veya Access Token tanımlı değil.',
    },
    whatsapp: {
      connected: Boolean(config.whatsapp.enabled),
      statusMessage: config.whatsapp.broadcastPhones
        ? 'WhatsApp duyuru kanalı yapılandırılmış (Meta Cloud API okuma/tıklama istatistiği API kapsamı dışında).'
        : 'WhatsApp Cloud API / wa.me paylaşımı hazır (duyuru numarası opsiyonel).',
    },
  };

  // 1. Instagram Graph API Real Insights & Media
  if (config.instagram.accountId && config.instagram.accessToken) {
    try {
      const profileRes = await fetch(
        `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}?fields=username,followers_count,media_count&access_token=${encodeURIComponent(config.instagram.accessToken)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      const profileData = await profileRes.json().catch(() => null);
      if (profileRes.ok && profileData?.username) {
        connections.instagram = {
          connected: true,
          username: `@${profileData.username}`,
          followersCount: typeof profileData.followers_count === 'number' ? profileData.followers_count : null,
          mediaCount: typeof profileData.media_count === 'number' ? profileData.media_count : null,
          statusMessage: 'Meta Graph API v21 bağlantısı doğrulandı.',
        };

        const mediaRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.instagram.accountId)}/media?fields=id,caption,timestamp,like_count,comments_count,permalink&limit=10&access_token=${encodeURIComponent(config.instagram.accessToken)}`,
          { signal: AbortSignal.timeout(8000) }
        );
        const mediaData = await mediaRes.json().catch(() => null);
        if (mediaRes.ok && Array.isArray(mediaData?.data)) {
          for (const item of mediaData.data) {
            const likes = typeof item.like_count === 'number' ? item.like_count : null;
            const comments = typeof item.comments_count === 'number' ? item.comments_count : null;
            recentRealPosts.push({
              id: String(item.id),
              platform: 'instagram',
              title: String(item.caption || 'Instagram Gönderisi').split('\n')[0].slice(0, 90),
              permalink: item.permalink,
              createdAt: item.timestamp || new Date().toISOString(),
              likes,
              comments,
              shares: null,
              reach: null,
              impressions: null,
              engagementTotal: (likes || 0) + (comments || 0),
            });
          }
        }
      } else {
        connections.instagram.statusMessage =
          profileData?.error?.error_user_msg ||
          profileData?.error?.message ||
          'Instagram API yanıt vermedi (token veya izin kontrol edilmeli).';
        connections.instagram.errorCode = profileData?.error?.code;
        connections.instagram.errorSubcode = profileData?.error?.error_subcode;
        connections.instagram.fbtraceId = profileData?.error?.fbtrace_id;
      }
    } catch (err: any) {
      connections.instagram.statusMessage = `Instagram API bağlantı hatası: ${err?.message || 'Zaman aşımı'}`;
    }
  }

  // 2. Facebook Page Graph API Real Posts
  if (config.facebook.pageId && config.facebook.pageAccessToken) {
    try {
      let effectiveToken = config.facebook.pageAccessToken;
      const pageRes = await fetch(
        `${GRAPH_API_BASE}/${encodeURIComponent(config.facebook.pageId)}?fields=name,followers_count,fan_count,access_token&access_token=${encodeURIComponent(config.facebook.pageAccessToken)}`,
        { signal: AbortSignal.timeout(8000) }
      );
      const pageData = await pageRes.json().catch(() => null);
      if (pageRes.ok && pageData?.name) {
        if (pageData.access_token) effectiveToken = pageData.access_token;
        connections.facebook = {
          connected: true,
          pageName: pageData.name,
          followersCount:
            typeof pageData.followers_count === 'number'
              ? pageData.followers_count
              : typeof pageData.fan_count === 'number'
                ? pageData.fan_count
                : null,
          statusMessage: 'Facebook Sayfa API bağlantısı doğrulandı.',
        };

        const postsRes = await fetch(
          `${GRAPH_API_BASE}/${encodeURIComponent(config.facebook.pageId)}/posts?fields=id,message,created_time,permalink_url,shares,likes.summary(true),comments.summary(true)&limit=10&access_token=${encodeURIComponent(effectiveToken)}`,
          { signal: AbortSignal.timeout(8000) }
        );
        const postsData = await postsRes.json().catch(() => null);
        if (postsRes.ok && Array.isArray(postsData?.data)) {
          for (const p of postsData.data) {
            const likes = typeof p?.likes?.summary?.total_count === 'number' ? p.likes.summary.total_count : null;
            const comments = typeof p?.comments?.summary?.total_count === 'number' ? p.comments.summary.total_count : null;
            const shares = typeof p?.shares?.count === 'number' ? p.shares.count : null;
            recentRealPosts.push({
              id: String(p.id),
              platform: 'facebook',
              title: String(p.message || 'Facebook Paylaşımı').split('\n')[0].slice(0, 90),
              permalink: p.permalink_url,
              createdAt: p.created_time || new Date().toISOString(),
              likes,
              comments,
              shares,
              reach: null,
              impressions: null,
              engagementTotal: (likes || 0) + (comments || 0) + (shares || 0),
            });
          }
        }
      } else {
        connections.facebook.statusMessage =
          pageData?.error?.error_user_msg ||
          pageData?.error?.message ||
          'Facebook Sayfa API yanıt vermedi.';
        connections.facebook.errorCode = pageData?.error?.code;
        connections.facebook.errorSubcode = pageData?.error?.error_subcode;
        connections.facebook.fbtraceId = pageData?.error?.fbtrace_id;
      }
    } catch (err: any) {
      connections.facebook.statusMessage = `Facebook API bağlantı hatası: ${err?.message || 'Zaman aşımı'}`;
    }
  }

  const unavailablePlatforms = PLATFORM_CAPABILITIES.filter((p) => !p.supportsInsights).map((p) => ({
    id: p.id,
    name: p.name,
    reason: 'Doğrudan analitik API bağlantısı yok — tahmini veya sahte istatistik gösterilmez.',
  }));

  const topPerforming = [...recentRealPosts]
    .sort((a, b) => b.engagementTotal - a.engagementTotal)
    .slice(0, 5);

  const recommendations: string[] = [];
  if (topPerforming.length === 0) {
    recommendations.push(
      'Henüz gerçek API etkileşim verisi birikmedi. Onaylı ilk 3–5 gönderiniz Instagram ve Facebook’ta yayınlandığında en iyi performans gösteren içerik türleri burada otomatik analiz edilecektir.'
    );
    recommendations.push(
      'İlk hafta için 4 içerik stratejisini dengeleyin: 1 Marka Hikâyesi (İspir 2014), 2 Ürün Tanıtımı (Horis & İspir Fasulyesi), 1 Bilgilendirici içerik (Dut Gün Pekmezi üretim gerçeği).'
    );
  } else {
    const top = topPerforming[0];
    recommendations.push(
      `En yüksek etkileşim "${top.title}" (${top.platform}) paylaşımından geldi (${top.engagementTotal} toplam etkileşim). Benzer kanca yapısını diğer ürünlerde tekrarlayın.`
    );
    recommendations.push(
      'Yüksek kaydetme potansiyeli için Educational Infographic (Brix/HMF veya Horis servis rehberi) şablonunu haftada en az 1 kez planlayın.'
    );
  }

  const publishLogs = await getRecentPublishLogs(30);

  return {
    generatedAt: new Date().toISOString(),
    connections,
    unavailablePlatforms,
    recentRealPosts,
    topPerforming,
    recommendations,
    publishLogs,
  };
}
