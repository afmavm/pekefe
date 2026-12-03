import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-helpers';
import {
  getProductTruthById,
  listAllProductTruthCards,
  upsertProductTruthCard,
} from '@/lib/product-truth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/social-media/product-truth
 * Tüm aktif ürünlerin 20 alanlı Product Truth kartlarını (veya ?productId= ile tek kartı) döndürür.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    if (productId) {
      const card = await getProductTruthById(productId);
      if (!card) {
        return NextResponse.json({ error: 'Ürün bulunamadı.' }, { status: 404 });
      }
      return NextResponse.json({ card });
    }

    const cards = await listAllProductTruthCards();
    const summary = {
      total: cards.length,
      verified: cards.filter((c) => c.verificationStatus === 'VERIFIED').length,
      partial: cards.filter((c) => c.verificationStatus === 'PARTIAL').length,
      needsVerification: cards.filter((c) => c.verificationStatus === 'NEEDS_VERIFICATION').length,
    };

    return NextResponse.json({ summary, cards });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Ürün bilgi bankası yüklenemedi.' },
      { status: 500 }
    );
  }
}

/**
 * POST / PATCH /api/admin/social-media/product-truth
 * Yönetici tarafından belirli bir Product ID'nin 20 alanlı doğruluk kartını günceller.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const productId = String(body.productId || '').trim();
    if (!productId) {
      return NextResponse.json({ error: 'productId zorunludur.' }, { status: 400 });
    }

    const updated = await upsertProductTruthCard(
      productId,
      body.patch || body,
      auth.session.user.email || auth.session.user.name || 'admin'
    );
    if (!updated) {
      return NextResponse.json({ error: 'Eşleşen aktif ürün bulunamadı.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, card: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Ürün bilgi kartı kaydedilemedi.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  return POST(request);
}
