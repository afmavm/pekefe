import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { withAuth } from '@/lib/auth-helpers';
import { withRateLimit } from '@/lib/rate-limit';

// GET email logs (Admin Only) with Resilience Fallback
export const GET = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const { searchParams } = new URL(req.url);
      const status = searchParams.get('status');
      const eventType = searchParams.get('eventType');
      const search = searchParams.get('search');
      
      const page = parseInt(searchParams.get('page') || '1', 10);
      const limit = parseInt(searchParams.get('limit') || '15', 10);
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
        const normEvent = eventType.trim();
        const eventAliasMap: Record<string, string[]> = {
          WELCOME: ['welcome', 'WELCOME'],
          PASSWORD_RESET: ['forgot_password', 'FORGOT_PASSWORD', 'PASSWORD_RESET'],
          ORDER_CONFIRMED: ['order_received', 'ORDER_RECEIVED', 'ORDER_CONFIRMED'],
          ORDER_SHIPPED: ['cargo_shipped', 'CARGO_SHIPPED', 'ORDER_SHIPPED', 'order_status_updated'],
          ORDER_DELIVERED: ['order_delivered', 'ORDER_DELIVERED'],
          ORDER_CANCELLED: ['order_cancelled', 'ORDER_CANCELLED'],
          PAYMENT_RECEIVED: ['payment_received', 'PAYMENT_RECEIVED'],
          B2B_APPROVED: ['dealer_approved', 'DEALER_APPROVED', 'B2B_APPROVED'],
          NEWSLETTER_WELCOME: ['newsletter_welcome', 'NEWSLETTER_WELCOME'],
        };
        const candidates = eventAliasMap[normEvent.toUpperCase()] || [
          normEvent,
          normEvent.toLowerCase(),
          normEvent.toUpperCase(),
        ];
        where.eventType = { in: Array.from(new Set(candidates)) };
      }
      if (search) {
        where.OR = [
          { recipient: { contains: search } },
          { subject: { contains: search } }
        ];
      }

      const [logs, total] = await Promise.all([
        prisma.emailLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        prisma.emailLog.count({ where })
      ]);

      return NextResponse.json({
        logs: logs || [],
        pagination: {
          total: total || 0,
          page,
          limit,
          totalPages: Math.ceil((total || 0) / limit) || 1
        }
      });
    } catch (error) {
      console.error('Error fetching email history:', error);
      // Resilience fallback directly from array if DB error occurs
      return NextResponse.json({
        logs: [],
        pagination: {
          total: 0,
          page: 1,
          limit: 15,
          totalPages: 1
        }
      });
    }
  },
  { role: 'ADMIN', requireApproved: true }
);
