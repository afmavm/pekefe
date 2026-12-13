import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSocialMediaConfig } from '@/lib/social-media-engine';
import { recordPublishLog } from '@/lib/social-analytics-publishing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

const KEYWORD_GUIDE_REPLIES: Record<string, string> = {
  TARİF:
    'İspir Şeker Fasulyesi pişirme rehberimiz: 8–10 saat oda sıcaklığında bekletip taze suyla ağır ateşte pişirdiğinizde kabuk atmaz. Detaylar: https://www.pekefe.com/ispir-seker-fasulyesi',
  TARIF:
    'İspir Şeker Fasulyesi pişirme rehberimiz: 8–10 saat oda sıcaklığında bekletip taze suyla ağır ateşte pişirdiğinizde kabuk atmaz. Detaylar: https://www.pekefe.com/ispir-seker-fasulyesi',
  PEKMEZ:
    'Dut Gün Pekmezimizi serin ve güneş görmeyen ortamda muhafaza edip tahta/seramik kaşıkla kullanmanızı öneririz. Tüm seçki: https://www.pekefe.com/dut-pekmezi',
  HASAT:
    'İspir beyaz dutları keten hasavan bezine toprağa değmeden toplanır ve %0 ilave şekerle güneşte/doğal ortamda hazırlanır. İnceleyin: https://www.pekefe.com/dut-pestili',
  SOFRA:
    'Horis (tuzlu peynir helvası) hafif ısıtılarak, İspir Kuru Kaymak ise kahvaltı sofrasında sade ya da gün pekmeziyle sunulur. Seçki: https://www.pekefe.com/kategoriler',
  PEKEFE:
    'Erzurum İspir’den 2014’ten beri %100 katkısız yöresel lezzetlerimizi keşfetmek için: https://www.pekefe.com/kategoriler',
};

function verifyMetaSignature(rawBody: string, headerSig: string | null): boolean {
  const secret = process.env.META_APP_SECRET || '';
  if (!secret) return true; // Secret tanımlı değilse imza doğrulamasını zorunlu kılma
  if (!headerSig || !headerSig.startsWith('sha256=')) return false;
  const expected =
    'sha256=' + crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(headerSig));
  } catch {
    return false;
  }
}

/**
 * GET /api/webhooks/meta-instagram
 * Meta Graph API Webhook Challenge (Abonelik Doğrulama)
 */
export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get('hub.mode');
  const token = request.nextUrl.searchParams.get('hub.verify_token');
  const challenge = request.nextUrl.searchParams.get('hub.challenge');
  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN || '';

  if (mode === 'subscribe' && expectedToken && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json(
    { error: 'Webhook doğrulaması başarısız (META_WEBHOOK_VERIFY_TOKEN kontrol edilmeli).' },
    { status: 403 }
  );
}

/**
 * POST /api/webhooks/meta-instagram
 * Instagram yorumlarında TARİF / PEKMEZ / HASAT / SOFRA / PEKEFE anahtar kelimelerini yakalar
 * ve Meta Graph API yetkisi aktif olduğunda otomatik rehber yanıtı gönderir.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const sig = request.headers.get('x-hub-signature-256');
    if (!verifyMetaSignature(rawBody, sig)) {
      return NextResponse.json({ error: 'Geçersiz Meta webhook imzası.' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody || '{}');
    const entries = Array.isArray(payload?.entry) ? payload.entry : [];
    const config = await getSocialMediaConfig();

    const processed: Array<{ commentId: string; keyword: string; replied: boolean; reason?: string }> = [];

    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const ch of changes) {
        if (ch?.field !== 'comments') continue;
        const commentId = String(ch?.value?.id || '').trim();
        const text = String(ch?.value?.text || '').trim();
        if (!commentId || !text) continue;

        const upper = text.toLocaleUpperCase('tr-TR');
        const matchedKeyword = Object.keys(KEYWORD_GUIDE_REPLIES).find((kw) =>
          new RegExp(`\\b${kw}\\b`, 'i').test(upper)
        );
        if (!matchedKeyword) continue;

        const replyMessage = KEYWORD_GUIDE_REPLIES[matchedKeyword];

        if (!config.instagram.enabled || !config.instagram.accessToken) {
          processed.push({
            commentId,
            keyword: matchedKeyword,
            replied: false,
            reason: 'Instagram API token aktif değil',
          });
          continue;
        }

        try {
          const res = await fetch(
            `${GRAPH_API_BASE}/${encodeURIComponent(commentId)}/replies`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                message: replyMessage,
                access_token: config.instagram.accessToken,
              }),
              signal: AbortSignal.timeout(8000),
            }
          );
          if (res.ok) {
            await recordPublishLog({
              packId: commentId,
              platform: 'instagram-comment-funnel',
              status: 'published',
              message: `Anahtar kelime (${matchedKeyword}) yanıtlandı.`,
            });
            processed.push({ commentId, keyword: matchedKeyword, replied: true });
          } else {
            const errJson = await res.json().catch(() => ({}));
            const reason = errJson?.error?.message || `HTTP ${res.status}`;
            await recordPublishLog({
              packId: commentId,
              platform: 'instagram-comment-funnel',
              status: 'failed',
              message: `Anahtar kelime (${matchedKeyword}) yanıtlanamadı: ${reason}`,
            });
            processed.push({ commentId, keyword: matchedKeyword, replied: false, reason });
          }
        } catch (err: any) {
          processed.push({
            commentId,
            keyword: matchedKeyword,
            replied: false,
            reason: err?.message || 'Bağlantı hatası',
          });
        }
      }
    }

    return NextResponse.json({ received: true, processed });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Meta webhook işlenemedi.' },
      { status: 400 }
    );
  }
}
