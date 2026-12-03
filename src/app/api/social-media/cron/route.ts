import { NextResponse } from 'next/server';
import { getRetentionConfig } from '@/lib/retention-service';
import { requireAdmin } from '@/lib/auth-helpers';
import { getSocialMediaConfig, publishSocialPack } from '@/lib/social-media-engine';

export const dynamic = 'force-dynamic';

/**
 * GET / POST /api/social-media/cron?key=<cronSecret>
 * Takvimde SCHEDULED (yönetici onaylı ve planlanmış) durumda olup yayın zamanı gelmiş
 * sosyal medya paketlerini otomatik olarak bağlı API kanallarında yayınlar.
 * Onaysız veya Guardrail engelli paketlere ASLA dokunmaz.
 */
async function handleSocialCron(request: Request) {
  const url = new URL(request.url);
  const key =
    url.searchParams.get('key') ||
    request.headers.get('x-social-cron-key') ||
    request.headers.get('x-retention-key') ||
    '';

  const envSecret = process.env.SOCIAL_CRON_SECRET || process.env.CRON_SECRET || '';
  const retentionCfg = await getRetentionConfig().catch(() => null);
  const validSecret =
    (envSecret && key === envSecret) ||
    (retentionCfg?.cronSecret && key === retentionCfg.cronSecret);

  if (!validSecret) {
    const auth = await requireAdmin();
    if (!auth.authorized) {
      return NextResponse.json({ error: 'Unauthorized social cron key' }, { status: 401 });
    }
  }

  const config = await getSocialMediaConfig();
  if (!config.enabled) {
    return NextResponse.json({ success: true, skipped: true, reason: 'Sosyal medya motoru pasif.' });
  }

  const nowMs = Date.now();
  const duePacks = (config.packs || []).filter((p) => {
    if (p.approvalStatus !== 'SCHEDULED') return false;
    if (!p.scheduledAt) return false;
    const schedMs = new Date(p.scheduledAt).getTime();
    return Number.isFinite(schedMs) && schedMs <= nowMs;
  });

  const details: Array<{ packId: string; productName: string; ok: boolean; error?: string }> = [];
  let publishedCount = 0;
  let failedCount = 0;

  for (const pack of duePacks.slice(0, 5)) {
    try {
      const out = await publishSocialPack(pack.id, 'all');
      const ok = Object.values(out.results || {}).some((r: any) => r?.ok);
      if (ok) publishedCount++;
      else failedCount++;
      details.push({ packId: pack.id, productName: pack.productName, ok });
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

  return NextResponse.json({
    success: true,
    checkedAt: new Date().toISOString(),
    dueCount: duePacks.length,
    publishedCount,
    failedCount,
    details,
  });
}

export async function GET(request: Request) {
  return handleSocialCron(request);
}

export async function POST(request: Request) {
  return handleSocialCron(request);
}
