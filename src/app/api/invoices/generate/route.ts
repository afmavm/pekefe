import { NextResponse } from 'next/server';
import { prisma, withTimeout } from '@/lib/prisma';
import { generateUBLXML, InvoiceData } from '@/modules/accounting/server/ubl-generator';
import { parseOrderSummaryBackend } from '@/modules/orders/server/orderActions';
import { v4 as uuidv4 } from 'uuid';
import { requireAdmin } from '@/lib/auth-helpers';
import { readLocalOrders } from '@/lib/jsonOrderDb';
import { pickBestAddress, extractCityFromAddress } from '@/lib/order-address';
import { readPendingPaytrOrdersMap, findPendingPaytrMatch, resolveAndSyncCurrentAccount } from '@/lib/order-contact-sync';

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const { orderId, type } = await request.json();
    const docType = type || "e-Fatura";

    // 1. Fetch Order with Relations
    let order: any = null;
    try {
      order = await withTimeout(
        prisma.order.findUnique({
          where: { id: orderId },
          include: {
            currentAccount: true
          }
        }),
        2500,
        null
      );
    } catch (_) {}

    if (!order) {
      const localOrders = readLocalOrders();
      const match = localOrders.find(o => o.id === orderId || o.orderNumber === orderId);
      if (match) {
        order = {
          id: match.id,
          date: match.date,
          total: { toNumber: () => Number(match.amount || match.total || 0) },
          summary: match.summary,
          type: match.type || "B2C",
          currentAccount: {
            name: match.client,
            taxNo: match.taxId,
            taxOffice: match.taxOffice,
            address: match.address,
            email: match.email,
            phone: match.phone
          }
        };
      }
    }

    if (!order) {
      return NextResponse.json({ error: 'Sipariş bulunamadı.' }, { status: 404 });
    }

    // Fetch all orders to determine chronological index for the sequential order number
    let allOrders: any[] = [];
    try {
      allOrders = await withTimeout(
        prisma.order.findMany({
          orderBy: { date: 'asc' }
        }),
        2000,
        []
      );
    } catch (_) {}

    if (!allOrders.length) {
      allOrders = readLocalOrders();
    }

    const orderYear = order.date ? new Date(order.date).getFullYear() : new Date().getFullYear();
    const chronologicalIndex = allOrders.findIndex(o => o.id === order.id) + 1;
    const sequenceStr = String(chronologicalIndex).padStart(4, '0');
    const cleanId = order.id.replace(/^ORD-/, "");
    const suffix = (cleanId.length > 8 ? cleanId.slice(-8) : cleanId).toUpperCase();
    const orderNumber = `${orderYear}-${suffix}-${sequenceStr}`;
    const orderDateFormatted = order.date ? new Date(order.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

    // 2. Prepare Data for UBL
    const invoiceUuid = uuidv4();
    const invoiceId = `NEX${new Date().getFullYear()}${Math.floor(Math.random() * 900000000 + 100000000)}`;
    
    // Query dynamic CMS site name for supplier company branding
    let companyName = "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
    let companyVkn = "3250088534";
    let companyTaxOffice = "İspir Vergi Dairesi";
    let companyAddress = "Çamlıca Mah. No:00 İspir / Erzurum";

    try {
      const cmsSettings = await prisma.cMSData.findUnique({
        where: { id: 'singleton' }
      });
      if (cmsSettings) {
        if (cmsSettings.companyName && cmsSettings.companyName.trim().startsWith("{")) {
          try {
            const parsed = JSON.parse(cmsSettings.companyName);
            companyName = parsed.name || companyName;
            companyVkn = parsed.vkn || companyVkn;
            companyTaxOffice = parsed.taxOffice || companyTaxOffice;
          } catch (e) {}
        } else if (cmsSettings.companyName) {
          companyName = cmsSettings.companyName;
        } else if (cmsSettings.siteName) {
          companyName = `${cmsSettings.siteName.toUpperCase()} LİMİTED ŞİRKETİ`;
        }

        if (cmsSettings.contactAddress) {
          companyAddress = cmsSettings.contactAddress;
        }
      }
    } catch (e) {}

    const localMatch = readLocalOrders().find(
      (o) => o.id === order.id || o.orderNumber === order.id
    );
    const pendingMatch = findPendingPaytrMatch(readPendingPaytrOrdersMap(), order.id, orderNumber);
    const resolvedCustomerAddress = pickBestAddress(
      localMatch?.address,
      pendingMatch?.address,
      order.currentAccount?.address
    );
    if (resolvedCustomerAddress && order.currentAccountId && !pickBestAddress(order.currentAccount?.address)) {
      await resolveAndSyncCurrentAccount({
        accountId: order.currentAccountId,
        address: resolvedCustomerAddress,
        allowCreate: false,
      }).catch(() => {});
    }
    const orderTotalNum = typeof order.total?.toNumber === 'function' ? order.total.toNumber() : Number(order.total || 0);
    const orderShippingNum = Math.max(
      0,
      typeof order.shippingFee?.toNumber === 'function'
        ? order.shippingFee.toNumber()
        : Number(order.shippingFee ?? localMatch?.shippingFee ?? 0)
    );
    const parsedOrderItems = await parseOrderSummaryBackend(
      order.summary || localMatch?.summary || '',
      orderTotalNum,
      (localMatch as any)?.items,
      orderShippingNum
    );
    const ublItems =
      parsedOrderItems.length > 0
        ? parsedOrderItems.map((it) => ({
            name: it.name,
            quantity: it.quantity,
            unitCode: 'C62',
            price: it.price,
            taxRate: it.taxRate,
          }))
        : [
            {
              name: order.summary || 'PEKEFE Sipariş İçeriği',
              quantity: 1,
              unitCode: 'C62',
              price: Math.round((Math.max(0, orderTotalNum - orderShippingNum) / 1.01) * 100) / 100,
              taxRate: 1,
            },
            ...(orderShippingNum > 0
              ? [
                  {
                    name: 'Kargo / Sevkiyat Bedeli',
                    quantity: 1,
                    unitCode: 'C62',
                    price: Math.round((orderShippingNum / 1.20) * 100) / 100,
                    taxRate: 20,
                  },
                ]
              : []),
          ];
    const computedTaxAmount = Math.round(
      ublItems.reduce((sum, it) => sum + it.price * it.quantity * (it.taxRate / 100), 0) * 100
    ) / 100;

    const invoiceData: InvoiceData = {
      id: invoiceId,
      uuid: invoiceUuid,
      issueDate: new Date().toISOString().split('T')[0],
      issueTime: new Date().toLocaleTimeString('tr-TR'),
      invoiceTypeCode: docType === "e-İrsaliye" ? "SEVK" : "SATIS",
      currencyCode: "TRY",
      orderNumber,
      orderDate: orderDateFormatted,
      supplier: {
        name: companyName,
        taxId: companyVkn,
        taxOffice: companyTaxOffice,
        address: companyAddress,
        city: "Erzurum",
        country: "Türkiye"
      },
      customer: {
        name: order.currentAccount.name,
        taxId: order.currentAccount.taxId || "2222222222",
        taxOffice: order.currentAccount.taxOffice || "Vergi Dairesi",
        address: resolvedCustomerAddress || "Müşteri Adres Bilgisi Kayıtlı Değil",
        city: extractCityFromAddress(resolvedCustomerAddress, "İstanbul"),
        country: "Türkiye"
      },
      items: ublItems
    };

    // 3. Generate XML
    const xml = generateUBLXML(invoiceData);

    // 4. Save Invoice, Update Balance and Create Transaction
    const { savedInvoice } = await prisma.$transaction(async (tx) => {
      const inv = await tx.invoice.create({
        data: {
          id: invoiceId,
          orderId: order.id,
          currentAccountId: order.currentAccountId,
          date: new Date(),
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          totalAmount: order.total,
          taxAmount: computedTaxAmount,
          status: "Gönderildi",
          type: docType,
          externalLink: `/api/invoices/download/${invoiceId}`,
          items: JSON.stringify(invoiceData.items)
        }
      });

      // Sevk İrsaliyesi doesn't alter financial balance, only invoices do
      if (docType !== "e-İrsaliye") {
        await tx.currentAccount.update({
          where: { id: order.currentAccountId },
          data: { balance: { increment: order.total } }
        });
      }

      let transactionType = "Satış Faturası";
      if (docType === "e-Arşiv") transactionType = "e-Arşiv Satış Faturası";
      else if (docType === "e-İrsaliye") transactionType = "Sevk İrsaliyesi";

      await tx.transaction.create({
        data: {
          currentAccountId: order.currentAccountId,
          type: transactionType,
          amount: docType === "e-İrsaliye" ? 0 : order.total,
          description: `Sipariş #${orderNumber} için ${docType} oluşturuldu. Document ID: ${invoiceId}`,
          date: new Date()
        }
      });

      await tx.order.update({
        where: { id: orderId },
        data: { status: "Kargolandı" }
      });

      return { savedInvoice: inv };
    }, { maxWait: 10000, timeout: 30000 });

    return NextResponse.json({ 
      success: true, 
      invoiceId: savedInvoice.id,
      xml: xml 
    });

  } catch (error) {
    console.error('Invoice Generation Error:', error);
    return NextResponse.json({ error: 'Fatura oluşturulurken bir hata oluştu.' }, { status: 500 });
  }
}
