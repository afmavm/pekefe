import { NextRequest, NextResponse } from 'next/server';
import { prisma, withTimeout } from '@/lib/prisma';
import { validatePayTRCallback } from '@/lib/paytr';
import { emailNotificationService } from '@/lib/email-notification-service';
import { WhatsAppNotificationService } from '@/lib/whatsapp-service';
import { readLocalOrders, saveLocalOrder, updateLocalOrderStatus } from '@/lib/jsonOrderDb';
import { deductOrderStockOnce } from '@/lib/stock-deduction';
import { pickBestAddress, pickBestName, pickBestPhone } from '@/lib/order-address';
import { resolveAndSyncCurrentAccount } from '@/lib/order-contact-sync';
import { getNesSettings, isNesConfigured } from '@/lib/nes/nesConfig';
import { issueLegalInvoiceForOrder } from '@/lib/nes/nesService';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

const PENDING_PAYTR_PATH = path.join(process.cwd(), 'data', 'paytr_pending_orders.json');
// 🛡️ P0 Idempotency Lock: Aynı merchant_oid için eşzamanlı (concurrent) çift PayTR webhook'unu tek akışta kilitle
const inFlightPaytrOids = new Set<string>();

function getPendingPayTROrder(merchantOid: string, baseOrderId: string) {
  try {
    if (!fs.existsSync(PENDING_PAYTR_PATH)) return null;
    const list = JSON.parse(fs.readFileSync(PENDING_PAYTR_PATH, 'utf-8'));
    if (!Array.isArray(list)) return null;
    return (
      list.find(
        (x: any) =>
          x.merchantOid === merchantOid ||
          x.orderId === baseOrderId ||
          x.orderId === merchantOid
      ) || null
    );
  } catch {
    return null;
  }
}

function markPendingPayTRVerified(merchantOid: string, baseOrderId: string) {
  try {
    if (!fs.existsSync(PENDING_PAYTR_PATH)) return;
    const list = JSON.parse(fs.readFileSync(PENDING_PAYTR_PATH, 'utf-8'));
    if (!Array.isArray(list)) return;
    let changed = false;
    for (const item of list) {
      if (
        item.merchantOid === merchantOid ||
        item.orderId === baseOrderId ||
        item.orderId === merchantOid
      ) {
        item.webhookVerified = true;
        item.verifiedAt = new Date().toISOString();
        changed = true;
      }
    }
    if (changed) {
      fs.writeFileSync(PENDING_PAYTR_PATH, JSON.stringify(list, null, 2), 'utf-8');
    }
  } catch {}
}

function okResponse() {
  return new NextResponse('OK', {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

export async function GET() {
  return okResponse();
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    const postData: Record<string, string> = {};

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      formData.forEach((value, key) => {
        postData[key] = String(value);
      });
    } else {
      const textData = await request.text();
      if (textData.trim().startsWith('{')) {
        try {
          const json = JSON.parse(textData);
          Object.keys(json).forEach((k) => {
            postData[k] = String(json[k]);
          });
        } catch {}
      } else {
        const params = new URLSearchParams(textData);
        params.forEach((value, key) => {
          postData[key] = value;
        });
      }
    }

    console.log('[PAYTR WEBHOOK NOTIFICATION RECEIVED]:', {
      merchant_oid: postData.merchant_oid || '',
      status: postData.status || '',
      payment_type: postData.payment_type || '',
    });

    // 1. PayTR Test ping / Canlıya geçiş kontrolü
    if (!postData.merchant_oid || !postData.hash) {
      return okResponse();
    }

    // 2. Hash Doğrulaması
    const isValid = validatePayTRCallback(postData);
    if (!isValid) {
      console.warn('[PAYTR WEBHOOK HASH MISMATCH] Responding OK 200:', {
        merchant_oid: postData.merchant_oid || '',
      });
      return okResponse();
    }

    const merchantOid = postData.merchant_oid || '';
    const baseOrderId = merchantOid.includes('T') ? merchantOid.split('T')[0] : merchantOid;
    const status = postData.status; // 'success' or 'failed'
    const paidTotalTl = Number(postData.total_amount || 0) / 100;

    // 🛡️ Eşzamanlı çift bildirim koruması
    const lockKey = `${baseOrderId || merchantOid}:${status}`;
    if (inFlightPaytrOids.has(lockKey)) {
      return okResponse();
    }
    inFlightPaytrOids.add(lockKey);

    try {
    // 3. Siparişi veritabanında veya bekleyen siparişlerde bul
    let order: any = await withTimeout(
      prisma.order.findFirst({
        where: {
          OR: [{ id: merchantOid }, { id: baseOrderId }],
        },
        include: { currentAccount: true },
      }),
      2500,
      null
    );

    const pendingOrder = getPendingPayTROrder(merchantOid, baseOrderId);

    if (status === 'success') {
      // 🛡️ Idempotency: Daha önce doğrulanıp işlenmiş PayTR bildirimi tekrar gelirse çift stok/cari/mail önle
      const alreadyFinalized =
        Boolean(pendingOrder?.webhookVerified) &&
        Boolean(order && order.status && order.status !== 'Ödeme Bekleniyor');
      if (alreadyFinalized) {
        return okResponse();
      }
      markPendingPayTRVerified(merchantOid, baseOrderId);
      const finalOrderId = order?.id || pendingOrder?.orderId || baseOrderId || merchantOid;
      const customerName =
        pickBestName(pendingOrder?.name, order?.currentAccount?.name) || 'PayTR Müşterisi';
      const customerEmail = pendingOrder?.email || order?.currentAccount?.email || 'info@pekefe.com';
      const customerPhone = pickBestPhone(pendingOrder?.phone, order?.currentAccount?.phone);
      const customerAddress =
        pickBestAddress(pendingOrder?.address, order?.currentAccount?.address) || 'Türkiye';
      const orderTotal = Number(order?.total || pendingOrder?.total || paidTotalTl || 1);
      const orderSummary =
        order?.summary ||
        pendingOrder?.summary ||
        `PayTR 3D Secure Ödemeli Sipariş (${orderTotal.toLocaleString('tr-TR')} TL)`;

      const rawPayType = String(postData.payment_type || '').trim().toLowerCase();
      const paymentLabel =
        rawPayType === 'eft'
          ? 'PayTR Havale / EFT'
          : 'PayTR Kredi Kartı (3D Secure)';

      // Yerel JSON sipariş veritabanına kaydet / güncelle
      try {
        const localOrders = readLocalOrders();
        const existingLocal = localOrders.find(
          (o) => o.id === finalOrderId || o.id === merchantOid || o.id === baseOrderId
        );
        if (existingLocal) {
          updateLocalOrderStatus(existingLocal.id, {
            status: 'Yeni',
            method: paymentLabel,
            ...(customerAddress && customerAddress !== 'Türkiye' ? { address: customerAddress } : {}),
            ...(customerPhone ? { phone: customerPhone } : {}),
          });
        } else {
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
            shippingFee: Number(pendingOrder?.shippingFee || 0),
            type: 'B2C',
            method: paymentLabel,
            summary: orderSummary,
            cargoCompany: pendingOrder?.cargoCompany || 'Kargo',
            items: Array.isArray(pendingOrder?.items) ? pendingOrder.items : [],
          });
        }
      } catch (localErr) {
        console.warn('[PAYTR LOCAL ORDER SAVE WARN]:', localErr);
      }

      // Merkezi ve idempotent stok düşümü (MySQL Product + ProductVariant + StockLocation + StockTransaction + Yerel JSON)
      if (Array.isArray(pendingOrder?.items) && pendingOrder.items.length > 0) {
        try {
          await deductOrderStockOnce({
            orderId: finalOrderId,
            items: pendingOrder.items,
            source: 'PAYTR_WEBHOOK',
            userEmail: customerEmail,
          });
        } catch (stockErr) {
          console.error('[PAYTR WEBHOOK STOCK DEDUCT ERROR]:', stockErr);
        }
      }

      // Prisma MySQL veritabanına kaydet / güncelle (mevcut cari karttaki adres/telefon daima senkronize edilir)
      try {
        if (order) {
          await withTimeout(
            prisma.order.update({
              where: { id: order.id },
              data: {
                status: 'Yeni',
                method: paymentLabel,
              },
            }),
            2500,
            null
          );
          if (order.currentAccountId) {
            await resolveAndSyncCurrentAccount({
              accountId: order.currentAccountId,
              email: customerEmail,
              name: customerName,
              phone: customerPhone,
              address: customerAddress,
              allowCreate: false,
            });
          }
        } else {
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
            order = await withTimeout(
              prisma.order.create({
                data: {
                  id: finalOrderId,
                  currentAccountId: account.id,
                  date: new Date(),
                  total: orderTotal,
                  shippingFee: Number(pendingOrder?.shippingFee || 0),
                  status: 'Yeni',
                  summary: orderSummary,
                  type: resolvedOrderType,
                  method: paymentLabel,
                },
              }),
              2500,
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
      } catch (dbErr) {
        console.warn('[PAYTR PRISMA SYNC WARN]:', dbErr);
      }

      // E-posta ve WhatsApp bildirimlerini arka planda (non-blocking) tetikle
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
            kargo_sirketi: pendingOrder?.cargoCompany || 'Kargo',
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

      if (customerPhone) {
        WhatsAppNotificationService.sendCustomerOrderConfirmation({
          to: customerPhone,
          customerName,
          orderId: finalOrderId,
          amount: orderTotal,
          paymentMethod: 'PayTR 3D Secure Kredi Kartı',
          siteUrl: emailNotificationService.getSiteUrl(),
        }).catch(() => {});
      }

      WhatsAppNotificationService.sendAdminNewOrderNotification({
        siparisNo: finalOrderId,
        kullaniciAdi: customerName,
        siparisTutari: orderTotal,
        odemeYontemi: 'PayTR 3D Secure Kredi Kartı',
        orderId: finalOrderId,
        siparisIcerik: orderSummary,
        hostUrl: emailNotificationService.getSiteUrl(),
      }).catch(() => {});

      // Ödeme PayTR tarafından doğrulandığı anda otomatik yasal e-Fatura / e-Arşiv düzenle
      if (isNesConfigured() && getNesSettings().autoIssueOnPaid) {
        void issueLegalInvoiceForOrder({
          orderId: finalOrderId,
          source: 'PAYTR_WEBHOOK',
        }).catch((nesErr) => console.error('[PAYTR NES AUTO-INVOICE ERROR]:', nesErr));
      }

      console.log(`[PAYTR SUCCESS] Order ${finalOrderId} (${merchantOid}) confirmed.`);
      return okResponse();
    } else {
      // Başarısız ödeme bildirimi
      if (order?.id) {
        await withTimeout(
          prisma.order.update({
            where: { id: order.id },
            data: { status: 'İptal / Başarısız' },
          }),
          2000,
          null
        );
      }
      return okResponse();
    }
    } finally {
      inFlightPaytrOids.delete(lockKey);
    }
  } catch (error: any) {
    console.error('[PAYTR WEBHOOK EXCEPTION]:', error);
    return okResponse();
  }
}
