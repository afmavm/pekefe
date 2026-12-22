import { NextRequest, NextResponse } from 'next/server';
import { prisma, withTimeout } from '@/lib/prisma';
import { readLocalOrders, saveLocalOrder } from '@/lib/jsonOrderDb';
import { deductOrderStockOnce } from '@/lib/stock-deduction';
import { emailNotificationService } from '@/lib/email-notification-service';
import { pickBestAddress, pickBestName, pickBestPhone } from '@/lib/order-address';
import { resolveAndSyncCurrentAccount } from '@/lib/order-contact-sync';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const PENDING_PAYTR_PATH = path.join(process.cwd(), 'data', 'paytr_pending_orders.json');

function getPendingOrder(oid: string, orderId: string) {
  try {
    if (!fs.existsSync(PENDING_PAYTR_PATH)) return null;
    const list = JSON.parse(fs.readFileSync(PENDING_PAYTR_PATH, 'utf-8'));
    if (!Array.isArray(list)) return null;
    return (
      list.find(
        (x: any) =>
          (oid && (x.merchantOid === oid || x.orderId === oid)) ||
          (orderId && (x.orderId === orderId || x.merchantOid === orderId))
      ) || null
    );
  } catch {
    return null;
  }
}

function normalizeId(val?: string) {
  return String(val || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { oid = '', orderId = '', completedOrder = null } = body || {};

    const baseFromOid = oid && oid.includes('T') ? oid.split('T')[0] : oid;
    const pending = getPendingOrder(oid, orderId || baseFromOid);

    const finalOrderId =
      pending?.orderId ||
      orderId ||
      baseFromOid ||
      completedOrder?.orderId ||
      oid;

    if (!finalOrderId) {
      return NextResponse.json({ success: false, error: 'Sipariş numarası bulunamadı.' }, { status: 400 });
    }

    const normTarget = normalizeId(finalOrderId);
    const localOrders = readLocalOrders();
    const existingLocalRecord = localOrders.find(
      (o) => normalizeId(o.id) === normTarget || normalizeId(o.orderNumber) === normTarget
    );

    if (existingLocalRecord) {
      if (pending?.address || pending?.phone) {
        await resolveAndSyncCurrentAccount({
          email: pending?.email || existingLocalRecord.email,
          name: pickBestName(pending?.name, existingLocalRecord.client),
          phone: pickBestPhone(pending?.phone, existingLocalRecord.phone),
          address: pickBestAddress(pending?.address, existingLocalRecord.address),
          allowCreate: false,
        }).catch(() => {});
      }
      return NextResponse.json({ success: true, orderId: finalOrderId, status: 'already_recorded' });
    }

    // 🛡️ SAHTE ÖDEME KORUMASI (#6):
    // Yalnızca PayTR HMAC-SHA256 imzalı sunucu webhook'u (/api/webhooks/paytr) tarafından doğrulanmış siparişler onaylanabilir.
    // İstemciden gelen doğrulanmamış completedOrder verisiyle ASLA ücretli sipariş oluşturulmaz, stok düşülmez veya mail atılmaz.
    const existingDbOrder = await withTimeout(
      prisma.order.findFirst({
        where: { OR: [{ id: finalOrderId }, ...(oid ? [{ id: oid }] : [])] },
        select: { id: true, status: true, currentAccountId: true },
      }),
      2000,
      null
    );

    if (existingDbOrder) {
      if (pending?.address || pending?.phone) {
        await resolveAndSyncCurrentAccount({
          accountId: existingDbOrder.currentAccountId,
          email: pending?.email,
          name: pending?.name,
          phone: pending?.phone,
          address: pending?.address,
          allowCreate: false,
        }).catch(() => {});
      }
      return NextResponse.json({ success: true, orderId: existingDbOrder.id, status: 'confirmed' });
    }

    if (!pending) {
      return NextResponse.json(
        { success: false, error: 'Ödeme kaydı doğrulanamadı.' },
        { status: 403 }
      );
    }

    if (!pending.webhookVerified) {
      // PayTR webhook bildirimi birkaç saniye gecikmeli gelebilir; sipariş webhook gelince kesinleştirilir.
      return NextResponse.json({
        success: true,
        orderId: finalOrderId,
        status: 'pending_webhook',
      });
    }

    // Webhook doğrulanmış ama yerel kayıt senkronize edilmemişse yalnızca sunucu tarafı pending kaydından tamamla
    const customerName = pickBestName(pending.name) || 'PayTR Müşterisi';
    const customerEmail = pending.email || 'info@pekefe.com';
    const customerPhone = pickBestPhone(pending.phone);
    const customerAddress = pickBestAddress(pending.address) || 'Türkiye';
    const items = Array.isArray(pending.items) ? pending.items : [];
    const orderTotal = Number(pending.total || 0);
    const shippingFee = Number(pending.shippingFee || 0);
    const cargoCompany = pending.cargoCompany || 'Kargo';
    const orderSummary =
      pending.summary ||
      `${cargoCompany ? `[${cargoCompany}] ` : ''}PayTR 3D Secure Siparişi`;

    // 1. Yerel JSON sipariş veritabanına kaydet
    saveLocalOrder({
      id: finalOrderId,
      orderNumber: finalOrderId,
      client: customerName,
      customerName,
      email: customerEmail,
      phone: customerPhone,
      address: customerAddress,
      date: new Date().toISOString(),
      status: 'Yeni',
      amount: orderTotal,
      total: orderTotal,
      shippingFee,
      type: 'B2C',
      method: 'PayTR Kredi Kartı (3D Secure)',
      summary: orderSummary,
      cargoCompany,
      items,
    });

    if (items.length > 0) {
      try {
        await deductOrderStockOnce({
          orderId: finalOrderId,
          items,
          source: 'PAYTR_CONFIRM',
          userEmail: customerEmail,
        });
      } catch (stockErr) {
        console.error('[CONFIRM-PAYTR STOCK DEDUCT ERROR]:', stockErr);
      }
    }

    // 2. Prisma MySQL veritabanına kaydet (zaman aşımlı)
    try {
      const existingDb = await withTimeout(
        prisma.order.findFirst({
          where: { OR: [{ id: finalOrderId }, { id: oid }] },
        }),
        2000,
        null
      );

      if (!existingDb) {
        const account = await resolveAndSyncCurrentAccount({
          email: customerEmail,
          name: customerName,
          phone: customerPhone,
          address: customerAddress,
          allowCreate: true,
        });
        if (account?.id) {
          const resolvedOrderType =
            account.type === 'BAYI' || account.cariTipi === 'CORPORATE' ? 'B2B' : 'B2C';
          await withTimeout(
            prisma.order.create({
              data: {
                id: finalOrderId,
                currentAccountId: account.id,
                date: new Date(),
                total: orderTotal,
                shippingFee,
                status: 'Yeni',
                summary: orderSummary,
                type: resolvedOrderType,
                method: 'PayTR Kredi Kartı (3D Secure)',
              },
            }),
            2000,
            null
          );

          // Kredi kartı tahsilatını cari hareketine otomatik işle (mükerrer korumalı)
          if (orderTotal > 0) {
            const existingTx = await withTimeout(
              prisma.transaction.findFirst({
                where: {
                  currentAccountId: account.id,
                  type: 'TAHSILAT',
                  description: { contains: finalOrderId },
                },
              }),
              1500,
              null
            );
            if (!existingTx) {
              await withTimeout(
                prisma.transaction.create({
                  data: {
                    currentAccountId: account.id,
                    type: 'TAHSILAT',
                    amount: orderTotal,
                    description: `PayTR Kredi Kartı Tahsilatı (#${finalOrderId})`,
                    paymentMethod: 'PayTR Kredi Kartı',
                    date: new Date(),
                  },
                }),
                1500,
                null
              );
            }
          }
        }
      }
    } catch {}

    // 3. Bildirim e-postasını arka planda tetikle
    if (customerEmail) {
      const orderDateStr = new Date().toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      emailNotificationService
        .queueEmail(customerEmail, 'order_received', {
          kullanici_adi: customerName,
          siparis_no: finalOrderId,
          siparis_tutari: orderTotal.toLocaleString('tr-TR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
          siparis_icerik: orderSummary,
          odeme_yontemi: 'PayTR 3D Secure Kredi Kartı',
          kargo_adresi: customerAddress,
          kargo_sirketi: cargoCompany,
          tarih: orderDateStr,
          detay_linki: `${emailNotificationService.getSiteUrl()}/hesap`,
        })
        .catch(() => {});
    }

    const adminEmail = emailNotificationService.getAdminEmail();
    if (adminEmail) {
      emailNotificationService
        .queueEmail(adminEmail, 'admin_new_order', {
          kullanici_adi: customerName,
          siparis_no: finalOrderId,
          siparis_tutari: orderTotal.toLocaleString('tr-TR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
          odeme_yontemi: 'PayTR 3D Secure Kredi Kartı',
          siparis_icerik: orderSummary,
          tarih: new Date().toLocaleString('tr-TR'),
          detay_linki: `${emailNotificationService.getSiteUrl()}/admin/orders`,
        })
        .catch(() => {});
    }

    return NextResponse.json({ success: true, orderId: finalOrderId, status: 'recorded' });
  } catch (err: any) {
    console.error('[CONFIRM PAYTR ERROR]:', err);
    return NextResponse.json({ success: false, error: err?.message || 'Hata' }, { status: 500 });
  }
}
