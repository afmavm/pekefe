import { NextResponse } from 'next/server';
import { getRetentionConfig } from '@/lib/retention-service';
import { requireAdmin, safeEqualSecret } from '@/lib/auth-helpers';
import { runSocialAutopilotCron } from '@/lib/social-media-engine';

export const dynamic = 'force-dynamic';

/**
 * GET / POST /api/social-media/cron?key=<cronSecret>
 * Takvimde SCHEDULED (yönetici onaylı ve planlanmış) durumda olup yayın zamanı gelmiş
 * sosyal medya paketlerini otopilot ayarlı kanallarda otomatik olarak yayınlar.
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
    safeEqualSecret(key, envSecret) ||
    safeEqualSecret(key, retentionCfg?.cronSecret);

  if (!validSecret) {
    const auth = await requireAdmin();
    if (!auth.authorized) {
      return NextResponse.json({ error: 'Unauthorized social cron key' }, { status: 401 });
    }
  }

  const report = await runSocialAutopilotCron();
  return NextResponse.json(report);
}

export async function GET(request: Request) {
  return handleSocialCron(request);
}

export async function POST(request: Request) {
  return handleSocialCron(request);
}
