import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-helpers';
import {
  BRAND_DOC_FILES,
  loadBrandDocument,
  saveBrandDocument,
  type BrandDocKey,
} from '@/lib/brand-brain';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isValidDocKey(key: string): key is BrandDocKey {
  return Object.prototype.hasOwnProperty.call(BRAND_DOC_FILES, key);
}

/**
 * GET /api/admin/social-media/brand-docs?key=<BrandDocKey>
 * Tek bir Brand Brain .md dosyasının tam içeriğini düzenleme için döndürür.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const key = request.nextUrl.searchParams.get('key') || '';
  if (!isValidDocKey(key)) {
    return NextResponse.json({ error: 'Geçersiz Brand Brain doküman anahtarı.' }, { status: 400 });
  }

  const doc = loadBrandDocument(key);
  return NextResponse.json({ document: doc });
}

/**
 * POST /api/admin/social-media/brand-docs
 * Seçili Brand Brain .md dosyasını günceller ve önbelleği yeniler.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const key = String(body.key || '');
    const content = typeof body.content === 'string' ? body.content : '';

    if (!isValidDocKey(key)) {
      return NextResponse.json({ error: 'Geçersiz Brand Brain doküman anahtarı.' }, { status: 400 });
    }
    if (!content.trim() || content.length > 60000) {
      return NextResponse.json(
        { error: 'Doküman içeriği boş olamaz ve 60.000 karakteri aşamaz.' },
        { status: 400 }
      );
    }

    const saved = saveBrandDocument(key, content);
    return NextResponse.json({ success: true, document: saved });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Brand Brain dokümanı kaydedilemedi.' },
      { status: 500 }
    );
  }
}
