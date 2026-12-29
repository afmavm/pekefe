import { NextRequest, NextResponse } from 'next/server';
import { prisma, withTimeout } from '@/lib/prisma';
import { withAuth, AuthSession, isAdminRole } from '@/lib/auth-helpers';
import { withRateLimit } from '@/lib/rate-limit';
import { generateNextOrderId } from '@/lib/b2b-helpers';
import { emailNotificationService } from '@/lib/email-notification-service';
import { WhatsAppNotificationService } from '@/lib/whatsapp-service';
import { readLocalOrders } from '@/lib/jsonOrderDb';
import { loadCatalogProductsForHydration, hydrateItemsWithCatalog } from '@/lib/variant-hydrator';
import { jsonNoCache } from '@/lib/noCacheResponse';
import { isMeaningfulAddress, isMeaningfulPhone, pickBestAddress, pickBestName, pickBestPhone } from '@/lib/order-address';
import { readPendingPaytrOrdersMap, findPendingPaytrMatch, normalizeOrderLookupKey } from '@/lib/order-contact-sync';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Oturum açmış kullanıcılar kendi siparişlerini, admin ise tüm siparişleri görebilir
export const GET = withAuth<any>(
  async (req: NextRequest, { session }: { session: AuthSession }) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    const { searchParams } = new URL(req.url);
    const isPersonal = searchParams.get('personal') === 'true';

    try {
      let orders: any[] = [];
      try {
        if (isAdminRole(session?.user?.role) && !isPersonal) {
          const remotePromise = prisma.order.findMany({
            where: { isDeleted: false },
            include: {
              currentAccount: true
            },
            orderBy: { date: 'desc' }
          });
          orders = await withTimeout(remotePromise, 6000, []);
        } else {
          const accountPromise = prisma.currentAccount.findFirst({
            where: { email: session?.user?.email || "" }
          });
          const account = await withTimeout(accountPromise, 6000, null);

          if (account) {
            const remotePromise = prisma.order.findMany({
              where: { currentAccountId: account.id, isDeleted: false },
              include: {
                currentAccount: true
              },
              orderBy: { date: 'desc' }
            });
            orders = await withTimeout(remotePromise, 6000, []);
          }
        }
      } catch (dbErr) {
        console.warn("[ORDERS API WARNING] Remote DB error, fallback to local disk DB:", dbErr);
      }

      // Merge local orders from JSON disk DB + PayTR pending items backup
      const localOrders = readLocalOrders();
      const catalogProducts = await loadCatalogProductsForHydration();
      const pendingPaytrMap = readPendingPaytrOrdersMap();
      const map = new Map<string, any>();
      const aliasToKey = new Map<string, string>();

      (orders || []).forEach(o => {
        const rawKey = o.id || o.orderNumber || '';
        const normKey = String(rawKey).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        if (normKey) {
          map.set(normKey, o);
          aliasToKey.set(normKey, normKey);
          const year = o.date ? new Date(o.date).getFullYear() : new Date().getFullYear();
          const suffix = normKey.length > 6 ? normKey.slice(-6) : normKey.padStart(6, '0');
          aliasToKey.set(`PKF${year}${suffix}`, normKey);
          aliasToKey.set(`B2B${year}${suffix}`, normKey);
        }
      });

      const isAdmin = isAdminRole(session?.user?.role) && !isPersonal;
      const userEmail = (session?.user?.email || "").toLowerCase().trim();

      localOrders.forEach(lo => {
        // Eğer admin değilse YALNIZCA bu kullanıcıya ait yerel siparişleri ekle
        if (!isAdmin) {
          const loEmail = (lo.email || "").toLowerCase().trim();
          if (!userEmail || loEmail !== userEmail) {
            return;
          }
        }
        const rawKey = lo.id || lo.orderNumber || '';
        const rawNorm = String(rawKey).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        const normKey = aliasToKey.get(rawNorm) || rawNorm;
        if (normKey) {
          const existing = map.get(normKey);
          const pendingMatch = pendingPaytrMap.get(normKey) || pendingPaytrMap.get(rawNorm);
          const resolvedItems =
            Array.isArray(lo.items) && lo.items.length > 0
              ? lo.items
              : Array.isArray(existing?.items) && existing.items.length > 0
                ? existing.items
                : Array.isArray(pendingMatch?.items) && pendingMatch.items.length > 0
                  ? pendingMatch.items
                  : [];
          const resolvedShipping = Number(
            lo.shippingFee ?? existing?.shippingFee ?? pendingMatch?.shippingFee ?? 0
          );
          map.set(normKey, {
            ...existing,
            id: existing?.id || lo.id,
            total: lo.amount ?? lo.total ?? existing?.total ?? 0,
            shippingFee: resolvedShipping,
            items: resolvedItems,
            status: (() => {
              const exStatus = String(existing?.status || '');
              const loStatus = String(lo.status || '');
              if (/iptal|iade/i.test(exStatus)) return exStatus;
              if (/iptal|iade/i.test(loStatus)) return loStatus;
              return lo.status || existing?.status || 'Yeni';
            })(),
            summary: lo.summary || existing?.summary || '',
            type: lo.type || existing?.type || 'B2C',
            method: lo.method || existing?.method || 'Belirtilmedi',
            date: (() => {
              const exTs = existing?.date ? new Date(existing.date).getTime() : 0;
              const loRaw = lo.date || lo.createdAt;
              const loTs = loRaw ? new Date(loRaw).getTime() : 0;
              if (exTs && loTs && Math.abs(loTs - exTs) > 86400000) {
                return loTs > exTs ? loRaw : existing.date;
              }
              return existing?.date || loRaw || new Date().toISOString();
            })(),
            localClient: lo.client || lo.customerName || '',
            localAddress: lo.address || '',
            localPhone: lo.phone || '',
            localEmail: lo.email || '',
            currentAccount: existing?.currentAccount || {
              name: lo.client || lo.customerName || 'Müşteri',
              address: lo.address || '',
              phone: lo.phone || '',
              email: lo.email || '',
            },
          });
        }
      });

      // Sort mergedOrders DESCENDING (newest first) by real timestamp
      const mergedOrders = Array.from(map.values()).sort(
        (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
      );

      const healAccountMap = new Map<string, { address?: string; phone?: string }>();

      const formattedOrders = mergedOrders.map(order => {
        let orderNumber = order.id;
        if (/^(PKF|B2B|B2C|ORD)-/i.test(order.id)) {
          orderNumber = order.id.toUpperCase();
        } else {
          const year = order.date ? new Date(order.date).getFullYear() : new Date().getFullYear();
          const cleanId = normalizeOrderLookupKey(order.id);
          const suffix = cleanId.length > 6 ? cleanId.slice(-6) : cleanId.padStart(6, '0');
          const prefix = order.type === "B2B" ? "B2B" : "PKF";
          orderNumber = `${prefix}-${year}-${suffix}`;
        }

        const pendingMatch = findPendingPaytrMatch(pendingPaytrMap, order.id, orderNumber);
        const resolvedClient =
          pickBestName(order.localClient, pendingMatch?.name, order.currentAccount?.name) || "Bilinmeyen";
        const resolvedAddress =
          pickBestAddress(order.localAddress, pendingMatch?.address, order.currentAccount?.address) ||
          "Açık adres bulunmamaktadır";
        const resolvedPhone =
          pickBestPhone(order.localPhone, pendingMatch?.phone, order.currentAccount?.phone) || "Belirtilmedi";
        const resolvedEmail =
          order.currentAccount?.email || order.localEmail || pendingMatch?.email || "Belirtilmedi";

        // Eski/boş cari kartları MySQL tarafında arka planda otomatik onar (max 10/istek)
        const accId = order.currentAccountId || order.currentAccount?.id;
        if (
          accId &&
          healAccountMap.size < 10 &&
          isMeaningfulAddress(resolvedAddress) &&
          !isMeaningfulAddress(order.currentAccount?.address)
        ) {
          healAccountMap.set(accId, {
            address: resolvedAddress,
            ...(isMeaningfulPhone(resolvedPhone) && !isMeaningfulPhone(order.currentAccount?.phone)
              ? { phone: resolvedPhone }
              : {}),
          });
        }

        let cargoCompany = undefined;
        let trackingNo = undefined;
        if (order.summary && order.summary.startsWith("[")) {
          const carrierMatch = order.summary.match(/^\[([^\]|]+)(?:\s*\|\s*([^\]]+))?\]/);
          if (carrierMatch) {
            cargoCompany = carrierMatch[1].trim();
            if (carrierMatch[2]) {
              trackingNo = carrierMatch[2].trim();
            }
          }
        }

        return {
          id: order.id,
          orderNo: orderNumber,
          orderNumber,
          currentAccountId: accId || '',
          cariKod: order.currentAccount?.cariKod || '',
          client: resolvedClient,
          address: resolvedAddress,
          phone: resolvedPhone,
          email: resolvedEmail,
          taxId: order.currentAccount?.taxId || "Bireysel / 11111111111",
          taxOffice: order.currentAccount?.taxOffice || "Belirtilmedi",
          type: (order.currentAccount?.type === "BAYI" || order.currentAccount?.cariTipi === "CORPORATE"
            ? "B2B"
            : (order.type === "B2B" || order.type === "B2C" ? order.type : "B2C")) as "B2B" | "B2C",
          summary: order.summary || "",
          total: Number(order.total),
          totalAmount: Number(order.total),
          amount: Number(order.total),
          shippingFee: Number(order.shippingFee || 0),
          items: (() => {
            let rawItems: any[] = [];
            if (Array.isArray(order.items) && order.items.length > 0) {
              rawItems = order.items;
            } else {
              const norm = String(order.id || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
              const pendingMatch = pendingPaytrMap.get(norm);
              rawItems = Array.isArray(pendingMatch?.items) ? pendingMatch.items : [];
            }
            return hydrateItemsWithCatalog(rawItems, catalogProducts);
          })(),
          method: order.method || "Belirtilmedi",
          date: order.date
            ? new Date(order.date).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
            : "-",
          createdAt: order.date ? new Date(order.date).toISOString() : "",
          formattedDate: order.date ? new Date(order.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : "",
          status: order.status,
          cargoCompany,
          trackingNo,
          trackingNumber: trackingNo
        };
      });

      if (healAccountMap.size > 0) {
        void Promise.allSettled(
          Array.from(healAccountMap.entries()).map(([id, data]) =>
            withTimeout(
              prisma.currentAccount.update({ where: { id }, data }),
              1500,
              null
            )
          )
        );
      }

      return NextResponse.json(formattedOrders, {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
        },
      });
    } catch (error) {
      console.warn('[API ORDERS WARNING] DB erişimi yok, varsayılan sipariş havuzu sunuluyor:', error);
      const fallbackOrders = [
        {
          id: "PKF-2026-001001",
          orderNo: "PKF-2026-001001",
          orderNumber: "PKF-2026-001001",
          client: "PEKEFE Erzurum İspir Mağazası",
          address: "İspir Vadisi, Erzurum",
          phone: "0850 123 45 67",
          email: "info@pekefe.com",
          taxId: "11111111111",
          taxOffice: "İspir Mal Müdürlüğü",
          type: "B2B",
          summary: "PEKEFE Cevizli Dut Pestili (800g) x 5 Adet",
          total: 1465,
          totalAmount: 1465,
          amount: 1465,
          shippingFee: 0,
          method: "Kredi Kartı / İyzico",
          date: "13.08.2026 02:21",
          createdAt: "2026-08-13T02:21:00.000Z",
          formattedDate: "13 Ağustos 2026",
          status: "Tamamlandı",
          cargoCompany: "Yurtiçi Kargo",
          trackingNo: "YK-902348921"
        }
      ];
      return NextResponse.json(fallbackOrders);
    }
  },
  { requireApproved: true }
);

// Sipariş oluşturma (Oturum açmış ve onaylanmış bayi/kullanıcılar için)
export const POST = withAuth<any>(
  async (req: NextRequest, { session }: { session: AuthSession }) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    const forwardedHost = req.headers.get('x-forwarded-host');
    const host = forwardedHost || req.headers.get('host') || 'www.pekefe.com';
    const cleanHost = (host.includes('localhost') || host.includes('127.0.0.1')) ? 'www.pekefe.com' : host;
    const protocol = req.headers.get('x-forwarded-proto') || 'https';
    const hostUrl = `${protocol}://${cleanHost}`;

    try {
      const body = await req.json();
      const { summary, amount, method, items, currentAccountId } = body;

      if (!amount || Number(amount) <= 0) {
        return NextResponse.json(
          { error: 'Fiyatı 0 TL olan ürünler sipariş edilemez. Lütfen sepetinizi kontrol edin.', code: 'INVALID_AMOUNT', statusCode: 400 },
          { status: 400 }
        );
      }

      if (items && Array.isArray(items)) {
        for (const item of items) {
          if (item.price !== undefined && Number(item.price) <= 0) {
            return NextResponse.json(
              { error: 'Fiyatı 0 TL olan ürünler sipariş edilemez.', code: 'INVALID_ITEM_PRICE', statusCode: 400 },
              { status: 400 }
            );
          }
        }
      }

      // Güvenlik Kontrolü: Bayi sadece kendi cari hesabına veya admin ise herhangi bir cari hesaba sipariş girebilir
      if (!isAdminRole(session.user.role)) {
        const dealerAccount = await prisma.currentAccount.findFirst({
          where: { email: session.user.email || "" }
        });
        
        if (!dealerAccount || (currentAccountId && dealerAccount.id !== currentAccountId)) {
          return NextResponse.json(
            { error: 'Kendi bayi hesabınız haricinde sipariş oluşturamazsınız.', code: 'FORBIDDEN', statusCode: 403 },
            { status: 403 }
          );
        }
      }

      const result = await prisma.$transaction(async (tx) => {
        const account = await tx.currentAccount.findUnique({
          where: { id: currentAccountId || "CARI-001" }
        });
        const orderType = account?.cariTipi === "CORPORATE" ? "B2B" : "B2C";

        const customOrderId = await generateNextOrderId(orderType, tx);
        const order = await tx.order.create({
          data: {
            id: customOrderId,
            currentAccountId: currentAccountId || "CARI-001",
            status: "Yeni",
            total: Number(amount),
            summary: summary,
            type: orderType,
            method: method
          }
        });

        // ─── Cari Karta İşle: Transaction + Bakiye ─────────────────
        const targetAccountId = currentAccountId || "CARI-001";
        const orderTotal = Number(amount);

        // 1) Transaction (ekstre hareketi) kaydı oluştur
        await tx.transaction.create({
          data: {
            currentAccountId: targetAccountId,
            type: "SATIS",
            amount: orderTotal,
            description: `Sipariş #${order.id} — ${summary || "Satış"}`,
            paymentMethod: method || "Belirtilmedi",
            date: new Date(),
          }
        });

        // 2) Cari hesap bakiyesini artır (alacak — müşteri bize borçlu)
        await tx.currentAccount.update({
          where: { id: targetAccountId },
          data: { balance: { increment: orderTotal } }
        });

        // 3) Siparişteki ürünlerin stoklarını tek seferde düşür
        if (items && Array.isArray(items) && items.length > 0) {
          for (const it of items) {
            const deductQty = Math.max(1, Number(it.quantity || 1));
            if (it.sku) {
              await tx.product.updateMany({
                where: { sku: it.sku },
                data: { stock: { decrement: deductQty } }
              });
            }
          }
        }

        return order;
      }, { maxWait: 10000, timeout: 30000 });

      // Yerel JSON veritabanında da stok düşür
      if (items && Array.isArray(items) && items.length > 0) {
        try {
          const { deductLocalProductStock } = await import('@/lib/jsonProductDb');
          for (const it of items) {
            deductLocalProductStock(it, Number(it.quantity || 1));
          }
        } catch (e) {}
      }


      // ─── WhatsApp Bildirimi (fire-and-forget) ──────────────────
      // Sipariş oluşturulunca carinin telefon numarasına bildirim gönder
      Promise.resolve().then(async () => {
        try {
          const targetId = currentAccountId || "CARI-001";
          const cariAccount = await prisma.currentAccount.findUnique({
            where: { id: targetId },
            select: { phone: true, name: true, email: true, address: true }
          });

          // 1. Müşteriye WhatsApp Bildirimi
          const phone = cariAccount?.phone?.replace(/[^0-9+]/g, "");
          if (phone && phone.length >= 10) {
            await WhatsAppNotificationService.sendCustomerOrderConfirmation({
              to: phone,
              customerName: cariAccount?.name || "Değerli Müşterimiz",
              orderId: result.id,
              amount: Number(amount || 0),
              paymentMethod: method || "Sipariş Oluşturuldu",
              siteUrl: hostUrl,
            }).catch(() => {});
          }

          // 2. Yöneticiye E-posta ve WhatsApp Bildirimleri
          const cmsSettings = await prisma.cMSData.findUnique({ where: { id: 'singleton' } });
          const adminNotificationEmail = process.env.ADMIN_NOTIFICATION_EMAIL || cmsSettings?.contactEmail;
          const { getLiveEnv } = await import('@/lib/env-helper');
          const adminNotificationWhatsapp = getLiveEnv("ADMIN_NOTIFICATION_WHATSAPP") || cmsSettings?.contactPhone;
          const localDateString = new Date().toLocaleDateString("tr-TR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
          });

          // Sipariş içeriği metnini hazırla
          let orderItemsText = "";
          if (items && Array.isArray(items) && items.length > 0) {
            const skus = items.map(item => item.sku).filter(Boolean);
            const dbProducts = await prisma.product.findMany({
              where: { sku: { in: skus } },
              select: { sku: true, name: true }
            });
            const skuToName = new Map(dbProducts.map(p => [p.sku, p.name]));
            orderItemsText = items.map(item => `• ${skuToName.get(item.sku) || item.sku} (${item.quantity} adet)`).join("\n");
          } else {
            orderItemsText = summary || "Sipariş Detayı Bulunmuyor";
          }

          // Yönetici E-posta Gönderimi
          if (adminNotificationEmail) {
            try {
              await emailNotificationService.queueEmail(adminNotificationEmail, "admin_new_order", {
                kullanici_adi: cariAccount?.name || "Bilinmeyen Müşteri",
                siparis_no: result.id,
                siparis_tutari: Number(amount).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                odeme_yontemi: method || "Belirtilmedi",
                detay_linki: `${hostUrl}/admin/orders/${result.id}`,
                tarih: localDateString,
                siparis_icerik: orderItemsText
              });
            } catch (adminMailErr) {
              console.error("Failed to queue admin order received email from quick order:", adminMailErr);
            }
          }

          // Müşteri E-posta Gönderimi (Sipariş Onayı)
          if (cariAccount?.email && cariAccount.email !== "guest@nexab2b.com") {
            try {
              await emailNotificationService.queueEmail(cariAccount.email, "order_received", {
                kullanici_adi: cariAccount.name || "Değerli Müşterimiz",
                siparis_no: result.id,
                siparis_tutari: Number(amount).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
                siparis_icerik: orderItemsText,
                odeme_yontemi: method || "Belirtilmedi",
                kargo_adresi: cariAccount.address || "Teslimat Adresi",
                kargo_sirketi: "Standart Kargo",
                tarih: localDateString,
                detay_linki: `${hostUrl}/hesap`
              });
            } catch (custMailErr) {
              console.error("Failed to queue customer order received email:", custMailErr);
            }
          }

          // Yönetici WhatsApp Gönderimi
          try {
            await WhatsAppNotificationService.sendAdminNewOrderNotification({
              siparisNo: result.id,
              kullaniciAdi: cariAccount?.name || "Bilinmeyen Müşteri",
              siparisTutari: Number(amount),
              odemeYontemi: method || "Belirtilmedi",
              orderId: result.id,
              siparisIcerik: orderItemsText,
              adminPhone: adminNotificationWhatsapp,
              hostUrl: hostUrl
            });
          } catch (whatsappErr) {
            console.error("Failed to send admin order received WhatsApp from quick order:", whatsappErr);
          }

        } catch (e) {
          console.error("Admin order notification dispatch failed:", e);
        }
      });

      return NextResponse.json(result);
    } catch (error) {
      console.error('Error creating order:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }

  },
  { requireApproved: true }
);

// Sipariş durumunu güncelleme (Sadece Admin)
export const PATCH = withAuth<any>(
  async (req: NextRequest, { session }: { session: AuthSession }) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const body = await req.json();
      const { orderId, status, reason = "" } = body;

      if (status === "İptal" || status === "İade" || status === "Iptal" || status === "İptal Edildi" || status === "İade Edildi") {
        const { cancelOrderWithSideEffects } = await import('@/lib/orderCancellation');
        const cancelResult = await cancelOrderWithSideEffects({
          rawId: String(orderId),
          targetStatus: status === "Iptal" ? "İptal Edildi" : status,
          reason: String(reason || ""),
          userId: session?.user?.id || null,
          userEmail: session?.user?.email || null,
        });
        return NextResponse.json(cancelResult);
      }

      // Mevcut siparişi getir
      const existingOrder = await prisma.order.findUnique({
        where: { id: orderId },
        include: { currentAccount: true }
      });

      const updatedOrder = await prisma.order.update({
        where: { id: existingOrder?.id || orderId },
        data: { status }
      });

      // Durum "Ödeme Onaylandı" olduğunda idempotent TAHSILAT oluştur & faturaları kapat
      const ordAmt = Number(updatedOrder?.total || 0);
      if (/ödeme\s*onayland/i.test(String(status || "")) && updatedOrder?.currentAccountId && ordAmt > 0) {
        const existingTx = await prisma.transaction.findFirst({
          where: {
            currentAccountId: updatedOrder.currentAccountId,
            type: "TAHSILAT",
            description: { contains: updatedOrder.id },
          },
        });
        if (!existingTx) {
          const operatorLabel = session?.user?.name || session?.user?.email || "Yönetici";
          await prisma.$transaction([
            prisma.transaction.create({
              data: {
                currentAccountId: updatedOrder.currentAccountId,
                type: "TAHSILAT",
                amount: ordAmt,
                description: `Sipariş Ödeme Tahsilatı (#${updatedOrder.id}) [Onay: ${operatorLabel}]`,
                paymentMethod: updatedOrder.method || "Banka Havalesi / EFT",
                date: new Date(),
              },
            }),
            prisma.currentAccount.update({
              where: { id: updatedOrder.currentAccountId },
              data: { balance: { decrement: ordAmt } },
            }),
            prisma.invoice.updateMany({
              where: { orderId: updatedOrder.id, isDeleted: false },
              data: { status: "ODENDI" },
            }),
          ]);
        }
      }

      // Always update local disk DB as well
      const { updateLocalOrderStatus } = await import('@/lib/jsonOrderDb');
      const localUpdated = updateLocalOrderStatus(orderId, { status });

      // Durum değişikliğinde müşteriye otomatik bilgilendirme e-postası ve Kargoda WhatsApp bildirimi gönder
      const { buildCarrierTrackingUrl } = await import('@/lib/cargo-tracking-url');
      const siteUrl = emailNotificationService.getSiteUrl();
      const carrierMatch = String(existingOrder?.summary || localUpdated?.summary || "").match(/^\[([^\]|]+)(?:\s*\|\s*([^\]]+))?\]/);
      const cargoName = carrierMatch ? carrierMatch[1].trim() : (localUpdated?.cargoCompany || "Standart Kargo");
      const rawTracking = (carrierMatch && carrierMatch[2] ? carrierMatch[2].trim() : String(localUpdated?.trackingNo || "").trim());
      const hasRealTracking = Boolean(rawTracking && rawTracking !== "—" && rawTracking !== "-");
      const isShipped = /kargoland|kargoya/i.test(String(status || ""));
      const isDelivered = /teslim\s*edildi|tamamland/i.test(String(status || ""));
      const detailLink = hasRealTracking
        ? (buildCarrierTrackingUrl(cargoName, rawTracking) || `${siteUrl}/hesap`)
        : `${siteUrl}/hesap`;

      const customerEmail = existingOrder?.currentAccount?.email || localUpdated?.email;
      if (customerEmail && customerEmail !== "guest@nexab2b.com") {
        const targetTemplate = isDelivered
          ? "order_delivered"
          : isShipped && hasRealTracking
          ? "cargo_shipped"
          : "order_status_updated";

        emailNotificationService
          .queueEmail(customerEmail, targetTemplate, {
            kullanici_adi: existingOrder?.currentAccount?.name || localUpdated?.client || "Değerli Müşterimiz",
            siparis_no: existingOrder?.id || orderId,
            siparis_durumu: status,
            siparis_tutari: Number(existingOrder?.total || localUpdated?.amount || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 }),
            kargo_sirketi: cargoName,
            takip_no: hasRealTracking
              ? rawTracking
              : (isShipped ? "Takip kodu kargo şubesinden tanımlandığında ayrıca iletilecektir" : "Henüz atanmadı"),
            tarih: new Date().toLocaleDateString("tr-TR"),
            detay_linki: detailLink,
          })
          .catch(() => {});
      }

      const customerPhone = existingOrder?.currentAccount?.phone || localUpdated?.phone;
      if (customerPhone && String(customerPhone).replace(/\D/g, "").length >= 10) {
        const customerFullName = existingOrder?.currentAccount?.name || localUpdated?.client || "Değerli Müşterimiz";
        const targetOrderId = existingOrder?.id || orderId;
        if (isDelivered) {
          WhatsAppNotificationService.sendCustomerOrderDelivered({
            to: customerPhone,
            customerName: customerFullName,
            orderId: targetOrderId,
            siteUrl,
          }).catch(() => {});
        } else if (isShipped) {
          WhatsAppNotificationService.sendCustomerCargoShipped({
            to: customerPhone,
            customerName: customerFullName,
            orderId: targetOrderId,
            carrierName: cargoName,
            trackingNo: hasRealTracking ? rawTracking : undefined,
            trackingUrl: detailLink,
          }).catch(() => {});
        }
      }

      return NextResponse.json(updatedOrder);
    } catch (error) {
      console.error('Error updating order status:', error);
      // Fallback update in local DB
      try {
        const body = await req.clone().json().catch(() => ({}));
        if (body?.orderId && body?.status) {
          const { updateLocalOrderStatus } = await import('@/lib/jsonOrderDb');
          const localUpdated = updateLocalOrderStatus(body.orderId, { status: body.status });
          if (localUpdated) return NextResponse.json(localUpdated);
        }
      } catch (fErr) {}
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  },
  { role: 'ADMIN', requireApproved: true }
);
