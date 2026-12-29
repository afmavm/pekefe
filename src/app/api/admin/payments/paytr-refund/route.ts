import { NextRequest, NextResponse } from 'next/server';
import { refundPayTROrder } from '@/lib/paytr';
import { prisma } from '@/lib/prisma';
import { withRateLimit } from '@/lib/rate-limit';
import { requireAdmin } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const rateLimitResponse = await withRateLimit(request, 'apiLimit');
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const body = await request.json();
    const { merchantOid, returnAmount, referenceNo } = body;

    if (!merchantOid || !returnAmount) {
      return NextResponse.json({ error: 'merchantOid ve returnAmount zorunludur.' }, { status: 400 });
    }

    const result = await refundPayTROrder({
      merchantOid,
      returnAmount: Number(returnAmount),
      referenceNo,
    });

    if (result.success) {
      const refundedAmt = Math.abs(Number(returnAmount || 0));
      const matchedOrder = await prisma.order
        .findUnique({ where: { id: merchantOid }, select: { id: true, currentAccountId: true, total: true, status: true } })
        .catch(() => null);

      const orderTotal = Number(matchedOrder?.total || refundedAmt || 0);
      const isFullRefund = refundedAmt >= orderTotal - 0.01;

      if (isFullRefund) {
        const { cancelOrderWithSideEffects } = await import('@/lib/orderCancellation');
        await cancelOrderWithSideEffects({
          rawId: merchantOid,
          targetStatus: 'İptal / İade Edildi',
          reason: referenceNo ? `PayTR POS İadesi (${referenceNo})` : 'PayTR POS İadesi',
          userId: (auth.session?.user as any)?.id || null,
          userEmail: auth.session?.user?.email || null,
        }).catch(() => null);
      } else {
        await prisma.order
          .update({
            where: { id: merchantOid },
            data: { status: 'Kısmi İade' },
          })
          .catch((err) => console.error('[PAYTR REFUND DB UPDATE ERROR]:', err));
      }

      if (matchedOrder?.currentAccountId && refundedAmt > 0) {
        const acctId = matchedOrder.currentAccountId;
        await prisma.$transaction(async (tx) => {
          const existingPaytrRefundTx = await tx.transaction.findFirst({
            where: {
              currentAccountId: acctId,
              type: 'ODEME',
              description: { contains: merchantOid },
            },
          });

          if (!isFullRefund) {
            await tx.transaction.create({
              data: {
                currentAccountId: acctId,
                type: 'IADE',
                amount: -refundedAmt,
                description: `PayTR Kısmi İade Alacak Dekontu (#${merchantOid})`,
                paymentMethod: 'PayTR Sanal POS',
                date: new Date(),
              },
            });
            await tx.currentAccount.update({
              where: { id: acctId },
              data: { balance: { decrement: refundedAmt } },
            });
          }

          if (!existingPaytrRefundTx) {
            await tx.transaction.create({
              data: {
                currentAccountId: acctId,
                type: 'ODEME',
                amount: refundedAmt,
                description: `PayTR Kredi Kartı İadesi Gönderildi (#${merchantOid})${referenceNo ? ` [Ref: ${referenceNo}]` : ''}`,
                paymentMethod: 'PayTR Sanal POS İade',
                date: new Date(),
              },
            });
            await tx.currentAccount.update({
              where: { id: acctId },
              data: { balance: { increment: refundedAmt } },
            });
          }
        }).catch((err) => console.error('[PAYTR REFUND LEDGER SYNC ERROR]:', err));
      }
    }

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'İade işlemi hatası.' }, { status: 500 });
  }
}
