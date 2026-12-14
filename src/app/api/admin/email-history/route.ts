import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withAuth } from '@/lib/auth-helpers';
import { withRateLimit } from '@/lib/rate-limit';
import { emailNotificationService } from '@/lib/email-notification-service';

const EVENT_ALIAS_MAP: Record<string, string[]> = {
  WELCOME: ['welcome', 'WELCOME'],
  PASSWORD_RESET: ['forgot_password', 'FORGOT_PASSWORD', 'PASSWORD_RESET'],
  ORDER_CONFIRMED: ['order_received', 'ORDER_RECEIVED', 'ORDER_CONFIRMED'],
  ORDER_SHIPPED: ['cargo_shipped', 'CARGO_SHIPPED', 'ORDER_SHIPPED', 'order_status_updated'],
  ORDER_DELIVERED: ['order_delivered', 'ORDER_DELIVERED'],
  ORDER_CANCELLED: ['order_cancelled', 'ORDER_CANCELLED'],
  PAYMENT_RECEIVED: ['payment_received', 'PAYMENT_RECEIVED'],
  B2B_APPROVED: ['dealer_approved', 'DEALER_APPROVED', 'B2B_APPROVED'],
  NEWSLETTER_WELCOME: ['newsletter_welcome', 'NEWSLETTER_WELCOME'],
  ABANDONED_CART: ['abandoned_cart', 'ABANDONED_CART'],
  REORDER_REMINDER: ['reorder_reminder', 'REORDER_REMINDER'],
};

export const GET = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, 'apiLimit');
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const { searchParams } = new URL(req.url);
      const status = searchParams.get('status')?.trim() || '';
      const eventType = searchParams.get('eventType')?.trim() || '';
      const search = searchParams.get('search')?.trim() || '';

      const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
      const rawLimit = Number.parseInt(searchParams.get('limit') || '15', 10);
      const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
      const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(50, rawLimit) : 15;
      const skip = (page - 1) * limit;

      const where: any = {};

      if (status) {
        const upperStatus = status.toUpperCase();
        if (upperStatus === 'SUCCESS' || upperStatus === 'SENT') {
          where.status = { in: ['SENT', 'SUCCESS'] };
        } else {
          where.status = upperStatus;
        }
      }

      if (eventType) {
        const candidates = EVENT_ALIAS_MAP[eventType.toUpperCase()] || [
          eventType,
          eventType.toLowerCase(),
          eventType.toUpperCase(),
        ];
        where.eventType = { in: Array.from(new Set(candidates)) };
      }

      if (search) {
        where.OR = [
          { recipient: { contains: search } },
          { subject: { contains: search } },
          { eventType: { contains: search } },
          { errorMessage: { contains: search } },
        ];
      }

      const [logs, total, groupedStats] = await Promise.all([
        prisma.emailLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.emailLog.count({ where }),
        prisma.emailLog.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
      ]);

      const stats = {
        total: 0,
        sent: 0,
        failed: 0,
        pending: 0,
      };
      for (const row of groupedStats) {
        const count = row._count._all;
        const st = String(row.status || '').toUpperCase();
        stats.total += count;
        if (st === 'SENT' || st === 'SUCCESS') stats.sent += count;
        else if (st === 'FAILED') stats.failed += count;
        else if (st === 'PENDING') stats.pending += count;
      }

      return NextResponse.json({
        logs: logs || [],
        stats,
        pagination: {
          total: total || 0,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil((total || 0) / limit)),
        },
      });
    } catch (error: any) {
      console.error('Error fetching email history:', error);
      return NextResponse.json(
        {
          error: 'E-posta gönderim geçmişi veritabanından alınamadı.',
          logs: [],
          stats: { total: 0, sent: 0, failed: 0, pending: 0 },
          pagination: { total: 0, page: 1, limit: 15, totalPages: 1 },
        },
        { status: 500 }
      );
    }
  },
  { role: 'ADMIN', requireApproved: true }
);

export const POST = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, 'apiLimit');
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const body = await req.json().catch(() => ({}));
      const logId = String(body?.logId || '').trim();
      const overrideRecipient = body?.recipient ? String(body.recipient).trim() : undefined;

      if (!logId) {
        return NextResponse.json({ error: 'Log ID zorunludur.' }, { status: 400 });
      }

      const result = await emailNotificationService.retryEmailLog(logId, overrideRecipient);
      if (!result.success) {
        return NextResponse.json(
          {
            error: result.error || 'E-posta tekrar gönderilemedi.',
            suggestedEmail: result.suggestedEmail,
            log: result.log,
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        message: 'E-posta başarıyla tekrar gönderildi.',
        log: result.log,
      });
    } catch (error: any) {
      console.error('Error retrying email log:', error);
      return NextResponse.json(
        { error: error?.message || 'Tekrar gönderim sırasında hata oluştu.' },
        { status: 500 }
      );
    }
  },
  { role: 'ADMIN', requireApproved: true }
);

export const DELETE = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, 'apiLimit');
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const { searchParams } = new URL(req.url);
      const id = searchParams.get('id')?.trim() || '';
      const mode = searchParams.get('mode')?.trim() || '';

      if (mode === 'failed') {
        const deleted = await prisma.emailLog.deleteMany({
          where: { status: 'FAILED' },
        });
        return NextResponse.json({
          success: true,
          deletedCount: deleted.count,
          message: `${deleted.count} adet hatalı e-posta kaydı temizlendi.`,
        });
      }

      if (!id) {
        return NextResponse.json({ error: 'Silinecek kayıt ID belirtilmedi.' }, { status: 400 });
      }

      await prisma.emailLog.delete({ where: { id } });
      return NextResponse.json({
        success: true,
        message: 'E-posta log kaydı silindi.',
      });
    } catch (error: any) {
      console.error('Error deleting email log:', error);
      return NextResponse.json(
        { error: error?.message || 'Kayıt silinirken hata oluştu.' },
        { status: 500 }
      );
    }
  },
  { role: 'ADMIN', requireApproved: true }
);
