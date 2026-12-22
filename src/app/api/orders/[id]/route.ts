import { NextResponse } from 'next/server';
import { prisma, withTimeout } from '@/lib/prisma';
import { requireAdmin, requireAuth, isAdminRole } from '@/lib/auth-helpers';
import { cancelOrderWithSideEffects } from '@/lib/orderCancellation';
import { readLocalOrders, updateLocalOrderStatus } from '@/lib/jsonOrderDb';
import { emailNotificationService } from '@/lib/email-notification-service';
import { WhatsAppNotificationService } from '@/lib/whatsapp-service';
import { buildCarrierTrackingUrl } from '@/lib/cargo-tracking-url';

function buildOrderIdCandidates(rawId: string): string[] {
  const clean = String(rawId || '').trim().replace(/^#/, '');
  const stripped = clean.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const candidates = new Set<string>([clean, stripped]);
  const pkfMatch = stripped.match(/^(PKF|B2B|B2C|ORD)(\d{4})(\d+)$/);
  if (pkfMatch) {
    candidates.add(`${pkfMatch[1]}-${pkfMatch[2]}-${pkfMatch[3]}`);
    candidates.add(`${pkfMatch[1]}${pkfMatch[2]}${pkfMatch[3]}`);
  }
  return Array.from(candidates).filter(Boolean);
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const resolvedParams = await params;
    const orderId = resolvedParams.id;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        status: true,
        date: true,
        total: true,
        type: true,
        shippingFee: true,
        currentAccount: { select: { email: true } },
      }
    });

    if (!order) {
      return NextResponse.json({ error: 'Sipariş bulunamadı.' }, { status: 404 });
    }

    if (!isAdminRole(auth.session.user.role)) {
      const sessionEmail = String(auth.session.user.email || '').trim().toLowerCase();
      const orderEmail = String(order.currentAccount?.email || '').trim().toLowerCase();
      if (!sessionEmail || !orderEmail || sessionEmail !== orderEmail) {
        return NextResponse.json({ error: 'Bu siparişe erişim yetkiniz yok.' }, { status: 403 });
      }
    }

    return NextResponse.json({
      id: order.id,
      status: order.status,
      date: order.date,
      total: order.total,
      type: order.type,
      shippingFee: order.shippingFee,
    });
  } catch (error) {
    console.error('Error fetching single order:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const resolvedParams = await params;
    const orderId = resolvedParams.id;

    const body = await request.json();
    const { cargoCompany, trackingNo, status, reason } = body;

    // İptal / İade durum geçişlerinde tüm yan etkileri (Stok + StockLocation + StockTransaction + Cari + Sadakat Puanı + Fatura + E-posta + WhatsApp) tek merkezden çalıştır
    if (status && /iptal|iade|cancel|refund/i.test(String(status))) {
      const cancelRes = await cancelOrderWithSideEffects({
        rawId: orderId,
        targetStatus: String(status),
        reason: String(reason || ""),
        userId: (auth.session?.user as any)?.id || null,
        userEmail: auth.session?.user?.email || null,
      });

      if (!cancelRes.success) {
        return NextResponse.json(
          { error: cancelRes.error || "Sipariş iptal edilemedi.", details: cancelRes },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        order: { id: cancelRes.dbId || orderId, status: String(status) },
        cancellation: cancelRes,
      });
    }

    const idCandidates = buildOrderIdCandidates(orderId);
    const normTarget = orderId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

    const order: any = await withTimeout(
      prisma.order.findFirst({
        where: { id: { in: idCandidates } },
        include: { currentAccount: true }
      }),
      3000,
      null
    );

    const localOrders = readLocalOrders();
    const localOrder = localOrders.find((lo) => {
      const loNorm = String(lo.id || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      const loNumNorm = String(lo.orderNumber || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      return idCandidates.includes(lo.id) || loNorm === normTarget || (loNumNorm && loNumNorm === normTarget);
    }) || null;

    if (!order && !localOrder) {
      return NextResponse.json({ error: 'Sipariş bulunamadı.' }, { status: 404 });
    }

    // ── Özet & Kargo bilgisi güncelleme (mevcut kargo firmasını koru, takip numarasını kaydet) ──
    const currentSummary = String(order?.summary || localOrder?.summary || '');
    const existingBracketMatch = currentSummary.match(/^\[([^\]|]+)(?:\s*\|\s*([^\]]+))?\]/);
    const existingCargo = existingBracketMatch?.[1]?.trim() || localOrder?.cargoCompany || '';
    const existingTracking = existingBracketMatch?.[2]?.trim() || localOrder?.trackingNo || '';

    let cleanSummary = currentSummary;
    if (cleanSummary.startsWith('[')) {
      cleanSummary = cleanSummary.replace(/^\[[^\]]+\]\s*/, '');
    }

    const resolvedCargo =
      cargoCompany !== undefined && String(cargoCompany).trim()
        ? String(cargoCompany).trim()
        : existingCargo;
    const resolvedTracking =
      trackingNo !== undefined
        ? String(trackingNo).trim()
        : existingTracking;

    let newSummary = cleanSummary;
    if (resolvedCargo && resolvedTracking) {
      newSummary = `[${resolvedCargo} | ${resolvedTracking}] ${cleanSummary}`.trim();
    } else if (resolvedCargo) {
      newSummary = `[${resolvedCargo}] ${cleanSummary}`.trim();
    } else if (resolvedTracking) {
      newSummary = `[Kargo | ${resolvedTracking}] ${cleanSummary}`.trim();
    }

    const currentStatus = order?.status || localOrder?.status || 'Yeni';
    const newStatus = status || currentStatus;

    // 0) Yerel JSON sipariş veritabanını daima senkronize güncelle (GET /api/orders buradan öncelikli okur!)
    const localTargetId = localOrder?.id || order?.id || orderId;
    updateLocalOrderStatus(localTargetId, {
      status: newStatus,
      summary: newSummary,
      ...(resolvedCargo ? { cargoCompany: resolvedCargo } : {}),
      trackingNo: resolvedTracking,
    });

    // 0.5) Kargo takip numarası yeni girildiyse / güncellendiyse müşteriye takip numaralı kargo e-postasını otomatik gönder
    const trackingChanged = Boolean(resolvedTracking) && resolvedTracking !== existingTracking;
    const isNowShipped = /kargoland|kargoya/i.test(String(newStatus || ''));
    const wasShipped = /kargoland|kargoya/i.test(String(currentStatus || ''));
    const customerEmail = order?.currentAccount?.email || localOrder?.email;
    const customerName = order?.currentAccount?.name || localOrder?.client || localOrder?.customerName || 'Değerli Müşterimiz';

    if (
      customerEmail &&
      customerEmail !== 'guest@nexab2b.com' &&
      (trackingChanged || (isNowShipped && !wasShipped && Boolean(resolvedTracking)))
    ) {
      const siteUrl = emailNotificationService.getSiteUrl();
      const trackingLink =
        buildCarrierTrackingUrl(resolvedCargo, resolvedTracking) || `${siteUrl}/hesap`;
      emailNotificationService
        .queueEmail(customerEmail, 'cargo_shipped', {
          kullanici_adi: customerName,
          siparis_no: order?.id || localTargetId,
          siparis_durumu: newStatus,
          siparis_tutari: Number(order?.total || localOrder?.amount || 0).toLocaleString('tr-TR', {
            minimumFractionDigits: 2,
          }),
          kargo_sirketi: resolvedCargo || 'Standart Kargo',
          takip_no: resolvedTracking,
          tarih: new Date().toLocaleDateString('tr-TR'),
          detay_linki: trackingLink,
        })
        .catch((mailErr) => {
          console.error('[ORDER PATCH CARGO EMAIL ERROR]:', mailErr);
        });
    }

    // Eğer sipariş yalnızca yerel JSON'da varsa hemen başarılı yanıt dön
    if (!order) {
      return NextResponse.json({
        success: true,
        order: {
          id: localTargetId,
          status: newStatus,
          summary: newSummary,
          cargoCompany: resolvedCargo,
          trackingNo: resolvedTracking,
        },
      });
    }

    const dbOrderId = order.id;
    let invoiceCreatedId: string | null = null;

    const result = await prisma.$transaction(async (tx) => {
      // 1) Siparişi güncelle
      const updatedOrder = await tx.order.update({
        where: { id: dbOrderId },
        data: { status: newStatus, summary: newSummary }
      });

      // ── Otomatik Fatura Oluşturma ────────────────────────────────
      // Sipariş "Tamamlandı" durumuna geçince ve henüz fatura yoksa
      const COMPLETED_STATUSES = ["Tamamlandı", "Teslim Edildi", "Kargoya Verildi"];
      const CANCELLED_STATUSES  = ["İptal", "Iptal", "İade", "IADE"];

      if (
        COMPLETED_STATUSES.includes(newStatus) &&
        !COMPLETED_STATUSES.includes(order.status) // Daha önce tamamlanmamışsa
      ) {
        // Bu sipariş için zaten fatura var mı?
        const existingInvoice = await tx.invoice.findFirst({
          where: { orderId: dbOrderId }
        });

        if (!existingInvoice && order.currentAccountId) {
          const orderTotal   = Number(order.total);
          const shippingGross = Math.max(0, Number(order.shippingFee || 0));
          const foodGross    = Math.max(0, orderTotal - shippingGross);
          const foodNet      = foodGross / 1.01;
          const foodTax      = foodGross - foodNet;
          const shipNet      = shippingGross / 1.20;
          const shipTax      = shippingGross - shipNet;
          const totalTax     = Number((foodTax + shipTax).toFixed(2));

          const dueDate = new Date(order.date);
          dueDate.setDate(dueDate.getDate() + 30);

          const invoiceLines: Array<{
            name: string;
            quantity: number;
            unitPrice: number;
            vatRate: number;
            totalAmount: number;
          }> = [
            {
              name: cleanSummary || "Gıda Sipariş Kalemi",
              quantity: 1,
              unitPrice: Number(foodNet.toFixed(2)),
              vatRate: 1,
              totalAmount: Number(foodGross.toFixed(2)),
            },
          ];
          if (shippingGross > 0) {
            invoiceLines.push({
              name: "Kargo / Sevkiyat Bedeli",
              quantity: 1,
              unitPrice: Number(shipNet.toFixed(2)),
              vatRate: 20,
              totalAmount: Number(shippingGross.toFixed(2)),
            });
          }

          const newInv = await tx.invoice.create({
            data: {
              orderId:          dbOrderId,
              currentAccountId: order.currentAccountId,
              date:             new Date(),
              dueDate:          dueDate,
              totalAmount:      orderTotal,
              taxAmount:        totalTax,
              status:           "KESILDI",
              type:             order.type === "B2B" ? "e-Fatura" : "e-Arşiv",
              notes:            `Sipariş #${dbOrderId} için otomatik oluşturuldu.`,
              items:            invoiceLines,
              invoiceItems: {
                create: invoiceLines
              }
            }
          });
          invoiceCreatedId = newInv.id;
        }
      }

      // ── İptal/İade durumunda cari bakiyeyi geri al ───────────────
      if (
        CANCELLED_STATUSES.includes(newStatus) &&
        !CANCELLED_STATUSES.includes(order.status)
      ) {
        const reverseAmount = Number(order.total);

        await tx.transaction.create({
          data: {
            currentAccountId: order.currentAccountId,
            type:             newStatus.toUpperCase().includes("IADE") ? "IADE" : "IPTAL",
            amount:           -reverseAmount,
            description:      `Sipariş ${newStatus}: #${orderId}`,
            paymentMethod:    order.method || "Belirtilmedi",
            date:             new Date(),
          }
        });

        await tx.currentAccount.update({
          where: { id: order.currentAccountId },
          data:  { balance: { decrement: reverseAmount } }
        });
      }

      return updatedOrder;
    });

    // ─── e-Fatura Gönderimi & WhatsApp Bildirimleri (fire-and-forget) ───
    if (invoiceCreatedId) {
      Promise.resolve().then(async () => {
        try {
          const siteUrl = emailNotificationService.getSiteUrl();
          const internalBaseUrl = process.env.NEXTAUTH_URL_INTERNAL || process.env.NEXTAUTH_URL || 'http://localhost:3000';

          // 1) e-Fatura gönder
          const eInvoiceRes = await fetch(`${internalBaseUrl}/api/integrations/efatura`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ invoiceId: invoiceCreatedId }),
          });
          const eInvoiceData = await eInvoiceRes.json();

          // 2) WhatsApp ile Fatura PDF Linkini Gönder (Cari Kartta telefon varsa)
          if (eInvoiceData?.success && order.currentAccount?.phone) {
            const rawDigits = order.currentAccount.phone.replace(/[^0-9+]/g, '');
            const formattedPhone = rawDigits.startsWith('+')
              ? rawDigits
              : `+90${rawDigits.replace(/^0/, '')}`;
            if (formattedPhone.replace(/\D/g, '').length >= 10) {
              const pdfPath = eInvoiceData.data?.pdfUrl || '';
              const publicPdfUrl = pdfPath.startsWith('http') ? pdfPath : `${siteUrl}${pdfPath}`;
              const amountFormatted = Number(order.total || 0).toLocaleString('tr-TR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              });
              const waInvoiceMsg = [
                `🧾 *e-Fatura / e-Arşiv Bilgilendirmesi*`,
                `Sayın ${order.currentAccount.name || 'Değerli Müşterimiz'},`,
                `📋 Sipariş No: *#${order.id}*`,
                `🧾 Fatura No: *${eInvoiceData.data?.invoiceNumber || '-'}*`,
                `💰 Tutar: *₺${amountFormatted}*`,
                publicPdfUrl ? `📄 Fatura PDF: ${publicPdfUrl}` : '',
                `_PEKEFE İspir Yöresel Ürünler_`,
              ]
                .filter(Boolean)
                .join('\n\n');

              await WhatsAppNotificationService.sendWhatsApp(formattedPhone, waInvoiceMsg).catch(() => {});
            }
          }
        } catch (err) {
          console.error('Order status PATCH trigger communications error:', err);
        }
      });
    }

    return NextResponse.json({ success: true, order: result });
  } catch (error) {
    console.error('Error patching order:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
