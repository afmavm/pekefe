import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-helpers';
import { fetchRealSocialAnalytics } from '@/lib/social-analytics-publishing';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/social-media/analytics
 * Meta Graph API v21 üzerinden yalnızca gerçek erişim/etkileşim verilerini ve yayın loglarını döndürür.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const report = await fetchRealSocialAnalytics();
    return NextResponse.json(report);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Analitik raporu alınamadı.' },
      { status: 500 }
    );
  }
}
