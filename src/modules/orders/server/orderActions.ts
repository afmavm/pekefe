"use server";

import { prisma, withTimeout } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { isAdminRole } from "@/lib/auth-helpers";
import { emailNotificationService } from "@/lib/email-notification-service";
import { buildCarrierTrackingUrl } from "@/lib/cargo-tracking-url";
import { readLocalOrders, saveLocalOrder, updateLocalOrderStatus } from "@/lib/jsonOrderDb";

/**
 * Asserts that the current session belongs to a verified ADMIN or DEALER profile.
 * Limiting action entry points strictly for role-based security.
 */
async function assertAuth() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    throw new Error("Oturum açılmamış. Lütfen giriş yapınız.");
  }
  
  const role = (session.user as any).role || "USER";
  if (!isAdminRole(role) && role !== "DEALER") {
    throw new Error("Yetkisiz işlem. Bu alan sadece yetkili bayilere veya yöneticilere açıktır.");
  }
  
  return session;
}

/**
 * Updates a single order's status securely on the database.
 */
export async function updateOrderStatusAction(orderId: string, status: string) {
  try {
    await assertAuth();
    let updated: any = null;

    try {
      updated = await prisma.order.update({
        where: { id: orderId },
        data: { status },
        include: { currentAccount: true }
      });
    } catch (dbErr) {
      console.warn("Prisma order update fallback to local disk DB:", dbErr);
    }

    // Also update local JSON DB
    const localUpdated = updateLocalOrderStatus(orderId, { status });
    if (!updated && localUpdated) {
      updated = {
        ...localUpdated,
        total: localUpdated.amount,
        currentAccount: {
          name: localUpdated.client,
          email: localUpdated.email,
          phone: localUpdated.phone,
          address: localUpdated.address
        }
      };
    }

    // Send Status Update Email to Customer
    const recipientEmail = updated?.currentAccount?.email || localUpdated?.email;
    if (recipientEmail && recipientEmail !== "guest@nexab2b.com") {
      try {
        let cargoCompany = localUpdated?.cargoCompany || "Belirtilmedi";
        let trackingNo = String(localUpdated?.trackingNo || "").trim();
        const combinedSummary = String(updated?.summary || localUpdated?.summary || "");
        if (combinedSummary.startsWith("[")) {
          const carrierMatch = combinedSummary.match(/^\[([^\]|]+)(?:\s*\|\s*([^\]]+))?\]/);
          if (carrierMatch) {
            if (carrierMatch[1]?.trim()) cargoCompany = carrierMatch[1].trim();
            if (carrierMatch[2]?.trim()) trackingNo = carrierMatch[2].trim();
          }
        }

        const isShippedStatus = /kargoland|kargoya/i.test(String(status || ""));
        const isDeliveredStatus = /teslim\s*edildi|tamamland/i.test(String(status || ""));
        const hasRealTracking = Boolean(trackingNo && trackingNo !== "—" && trackingNo !== "-");
        const hostUrl = emailNotificationService.getSiteUrl();
        const orderDateStr = updated?.date
          ? new Date(updated.date).toLocaleDateString("tr-TR")
          : new Date().toLocaleDateString("tr-TR");
        const trackingLink = hasRealTracking
          ? buildCarrierTrackingUrl(cargoCompany, trackingNo) || `${hostUrl}/hesap`
          : `${hostUrl}/hesap`;

        const targetTemplate = isDeliveredStatus
          ? "order_delivered"
          : isShippedStatus && hasRealTracking
          ? "cargo_shipped"
          : "order_status_updated";

        await emailNotificationService.queueEmail(
          recipientEmail,
          targetTemplate,
          {
            kullanici_adi: updated?.currentAccount?.name || localUpdated?.client || "Değerli Müşterimiz",
            siparis_no: orderId,
            siparis_durumu: status,
            siparis_tutari: Number(updated?.total || localUpdated?.amount || 0).toLocaleString("tr-TR", {
              minimumFractionDigits: 2,
            }),
            kargo_sirketi: cargoCompany,
            takip_no: hasRealTracking
              ? trackingNo
              : isShippedStatus
              ? "Takip kodu kargo şubesinden tanımlandığında ayrıca iletilecektir"
              : "Henüz atanmadı",
            tarih: isDeliveredStatus ? new Date().toLocaleDateString("tr-TR") : orderDateStr,
            deliveredAt: new Date().toLocaleDateString("tr-TR"),
            detay_linki: trackingLink,
          }
        );
      } catch (mailErr) {
        console.error("Order status notification email failed:", mailErr);
      }
    }

    return { success: true, order: updated };
  } catch (error: any) {
    console.error("Error in updateOrderStatusAction:", error);
    return { success: false, error: error.message || "Sipariş durumu güncellenemedi." };
  }
}

/**
 * Cancels a single order, releasing balance / logging transactions if applicable.
 */
export async function cancelOrderAction(orderId: string, reason?: string) {
  try {
    await assertAuth();
    let updatedOrder: any = null;

    try {
      let existingOrder = await withTimeout(
        prisma.order.findUnique({
          where: { id: orderId },
          include: { currentAccount: true }
        }),
        2000,
        null
      );

      if (!existingOrder) {
        const dashless = orderId.replace(/[^a-zA-Z0-9]/g, "");
        if (dashless && dashless !== orderId) {
          existingOrder = await withTimeout(
            prisma.order.findUnique({
              where: { id: dashless },
              include: { currentAccount: true }
            }),
            2000,
            null
          );
        }
      }

      if (existingOrder) {
        const dbOrderId = existingOrder.id;
        updatedOrder = await prisma.$transaction(async (tx) => {
          const order = await tx.order.update({
            where: { id: dbOrderId },
            data: { status: "İptal Edildi" }
          });

          // If it wasn't already cancelled, reverse the balance and record transaction
          if (existingOrder.status !== "İptal Edildi" && existingOrder.status !== "İptal") {
            const reverseAmount = Number(existingOrder.total);

            if (existingOrder.currentAccountId) {
              await tx.transaction.create({
                data: {
                  currentAccountId: existingOrder.currentAccountId,
                  type: "IPTAL",
                  amount: -reverseAmount,
                  description: `Sipariş İptali: #${dbOrderId}${reason ? ` (${reason})` : ""}`,
                  paymentMethod: existingOrder.method || "Belirtilmedi",
                  date: new Date(),
                }
              });

              await tx.currentAccount.update({
                where: { id: existingOrder.currentAccountId },
                data: { balance: { decrement: reverseAmount } }
              });
            }
          }

          return order;
        });
      }
    } catch (dbErr) {
      console.warn("Prisma cancel order fallback to local disk DB:", dbErr);
    }

    // Always update local disk DB
    const localUpdated = updateLocalOrderStatus(orderId, { status: "İptal Edildi" });

    // Send cancellation email if customer email exists
    const customerEmail = updatedOrder?.currentAccount?.email || localUpdated?.email;
    if (customerEmail && customerEmail !== "guest@nexab2b.com") {
      try {
        const hostUrl = emailNotificationService.getSiteUrl();
        await emailNotificationService.queueEmail(customerEmail, "order_cancelled", {
          kullanici_adi: updatedOrder?.currentAccount?.name || localUpdated?.client || "Değerli Müşterimiz",
          siparis_no: orderId,
          iptal_nedeni: reason || "Sipariş iptal talebi doğrultusunda iptal edilmiştir.",
          siparis_ozeti: String(updatedOrder?.summary || localUpdated?.summary || "PEKEFE Siparişi"),
          siparis_tutari: Number(updatedOrder?.total || localUpdated?.amount || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 }),
          odeme_yontemi: updatedOrder?.method || localUpdated?.method || "Online Ödeme / Havale",
          tarih: new Date().toLocaleDateString("tr-TR"),
          detay_linki: `${hostUrl}/hesap`
        });
      } catch (mailErr) {
        console.error("Order cancellation email failed:", mailErr);
      }
    }

    return { success: true, order: updatedOrder || localUpdated };
  } catch (error: any) {
    console.error("Error in cancelOrderAction:", error);
    return { success: false, error: error.message || "Sipariş iptal edilirken bir hata oluştu." };
  }
}

/**
 * Bulk updates the status of multiple orders.
 */
export async function bulkUpdateOrderStatusAction(orderIds: string[], status: string) {
  try {
    await assertAuth();
    
    try {
      await prisma.order.updateMany({
        where: {
          id: { in: orderIds }
        },
        data: { status }
      });
    } catch (dbErr) {
      console.warn("Prisma bulk update fallback to local disk DB:", dbErr);
    }

    // Update all in local DB
    orderIds.forEach(id => {
      updateLocalOrderStatus(id, { status });
    });

    return { success: true };
  } catch (error: any) {
    console.error("Error in bulkUpdateOrderStatusAction:", error);
    return { success: false, error: error.message || "Toplu sipariş durumu güncellenemedi." };
  }
}

/**
 * Bulk cancels multiple orders.
 */
export async function bulkCancelOrdersAction(orderIds: string[], reason?: string) {
  try {
    await assertAuth();
    for (const id of orderIds) {
      await cancelOrderAction(id, reason);
    }
    return { success: true };
  } catch (error: any) {
    console.error("Error in bulkCancelOrdersAction:", error);
    return { success: false, error: error.message || "Toplu sipariş iptal edilemedi." };
  }
}

/**
 * Bulk generates e-Invoices / e-Archive documents for selected orders.
 * B2B orders generate e-Fatura, while B2C orders generate e-Arşiv.
 */
export async function bulkGenerateInvoicesAction(orderIds: string[]) {
  try {
    await assertAuth();
    
    let orders: any[] = [];
    try {
      orders = await withTimeout(
        prisma.order.findMany({
          where: { id: { in: orderIds } },
          include: { currentAccount: true }
        }),
        2500,
        []
      );
    } catch (dbErr) {
      console.warn("[BULK INVOICE WARNING] DB unreachable, fallback to local disk DB:", dbErr);
    }

    if (!orders || orders.length === 0) {
      const localOrders = readLocalOrders();
      orders = localOrders
        .filter(lo => orderIds.includes(lo.id) || (lo.orderNumber && orderIds.includes(lo.orderNumber)))
        .map(lo => ({
          id: lo.id,
          orderNumber: lo.orderNumber || lo.id,
          type: lo.type || "B2C",
          total: { toNumber: () => Number(lo.amount || lo.total || 0) },
          summary: lo.summary || "",
          currentAccountId: null,
          currentAccount: {
            name: lo.client || "Müşteri",
            taxNo: lo.taxId || "",
            taxOffice: lo.taxOffice || "",
            address: lo.address || "",
            email: lo.email || "",
            phone: lo.phone || ""
          }
        }));
    }
    
    let successCount = 0;
    let existingCount = 0;
    const errors: string[] = [];
    
    for (const order of orders) {
      try {
        const docType = order.type === "B2B" ? "e-Fatura" : "e-Arşiv";
        
        // Ensure there is no existing invoice to avoid double billing (safe check)
        let existing = null;
        try {
          existing = await withTimeout(
            prisma.invoice.findFirst({
              where: { orderId: order.id }
            }),
            1500,
            null
          );
        } catch (_) {}
        
        if (existing) {
          existingCount++;
          continue;
        }
        
        // Calculate items subtotal and tax amounts (Temel gıda KDV %1 · Kargo > 0 ise ayrı %20 satırı)
        let totalAmount = typeof order.total?.toNumber === "function" ? order.total.toNumber() : Number(order.total || order.amount || 0);
        const orderShippingFee = Math.max(0, typeof order.shippingFee?.toNumber === "function" ? order.shippingFee.toNumber() : Number(order.shippingFee || 0));
        const parsed = await parseOrderSummaryBackend(order.summary || "", totalAmount, (order as any).items, orderShippingFee);
        let taxAmount = parsed.reduce((sum, item) => sum + (item.price * item.quantity * ((item.taxRate ?? 1) / 100)), 0);
        if (taxAmount <= 0 && totalAmount > 0) {
          taxAmount = Math.round((totalAmount - (totalAmount / 1.01)) * 100) / 100;
        }
        const invItemsData = parsed.map(item => ({
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.price,
          totalAmount: Math.round(item.price * item.quantity * 100) / 100,
          vatRate: item.taxRate ?? 1
        }));

        // Try creating in DB if available
        try {
          await prisma.invoice.create({
            data: {
              orderId: order.id,
              currentAccountId: order.currentAccountId,
              totalAmount: totalAmount,
              taxAmount: taxAmount,
              status: "ODENDI",
              type: docType,
              dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Due in 7 days
              items: order.summary || "Sipariş Detayı",
              notes: "Sipariş üzerinden otomatik fatura oluşturuldu.",
              invoiceItems: {
                create: invItemsData
              }
            }
          });
          
          await prisma.order.update({
            where: { id: order.id },
            data: { status: "Hazırlanıyor" }
          });
        } catch (dbCreateErr) {
          console.warn("[BULK INVOICE] DB invoice create skipped (offline/unreachable):", dbCreateErr);
        }

        // Always update local disk DB
        updateLocalOrderStatus(order.id, { status: "Hazırlanıyor" });
        
        successCount++;
      } catch (err: any) {
        errors.push(`${order.id}: ${err.message}`);
      }
    }
    
    return { success: true, count: successCount, existingCount, errors };
  } catch (error: any) {
    console.error("Error in bulkGenerateInvoicesAction:", error);
    return { success: false, error: error.message || "Toplu faturalandırma sırasında hata." };
  }
}

/**
 * Backend Helper: Parses Order summary into individual item lists
 */
export async function parseOrderSummaryBackend(summaryText: string, orderTotal?: number, rawItems?: any[], shippingFee?: number) {
  const safeShipping = Math.max(0, Number(shippingFee || 0));
  const withShipping = (list: Array<{ name: string; quantity: number; price: number; taxRate: number }>) => {
    if (safeShipping > 0 && !list.some((x) => /kargo|sevkiyat/i.test(x.name))) {
      list.push({
        name: "Kargo / Sevkiyat Bedeli",
        quantity: 1,
        price: Math.round((safeShipping / 1.20) * 100) / 100,
        taxRate: 20,
      });
    }
    return list;
  };

  // Öncelik 1: Gerçek sipariş kalemleri (gerçek birim fiyat, ölçü/varyant ve %1 gıda KDV; kargo ayrı satır)
  if (Array.isArray(rawItems) && rawItems.length > 0) {
    const mapped = rawItems
      .filter((it) => it && (it.name || it.productName))
      .map((it) => {
        const quantity = Math.max(1, Number(it.quantity || 1));
        const baseName = String(it.name || it.productName || "PEKEFE Ürün").trim();
        const vLabel = String(it.variantLabel || it.weight || it.unit || "").trim();
        const hasLabel = vLabel && baseName.toLowerCase().includes(vLabel.toLowerCase());
        const fullName = vLabel && !hasLabel ? `${baseName} [${vLabel}]` : baseName;
        const isCargo = /kargo|sevkiyat|hizmet/i.test(fullName);
        const taxRate = Number(it.vatRate ?? it.taxRate ?? (isCargo ? 20 : 1));
        const grossUnit = Number(it.price ?? it.unitPrice ?? 0);
        const netUnit = grossUnit > 0 ? Math.round((grossUnit / (1 + taxRate / 100)) * 100) / 100 : 0;
        return { name: fullName, quantity, price: netUnit, taxRate };
      });
    if (mapped.length > 0 && mapped.some((m) => m.price > 0)) {
      return withShipping(mapped);
    }
  }

  if (!summaryText) return withShipping([]);

  const cleanSummary = summaryText.replace(/^\[[^\]]+\]\s*/, "");
  let processedSummary = cleanSummary;
  const platformMatch = cleanSummary.match(/^(?:\d+\s*-\s*)(.*)/);
  if (platformMatch) {
    processedSummary = platformMatch[1];
  }

  const parts = processedSummary.split(/,\s*/);
  const items: Array<{ name: string; quantity: number; price: number; taxRate: number }> = [];

  for (const part of parts) {
    const trimmedPart = part.trim();
    if (!trimmedPart) continue;

    let name = trimmedPart;
    let quantity = 1;

    const parentheseMatch = trimmedPart.match(/(.+)\s*\((\d+)\)$/);
    const prefixMatch = trimmedPart.match(/^(\d+)\s*[xX*]\s*(.+)/);
    const suffixMatch = trimmedPart.match(/(.+?)\s*[xX*]\s*(\d+)$/);

    if (parentheseMatch) {
      name = parentheseMatch[1].trim();
      quantity = parseInt(parentheseMatch[2], 10);
    } else if (prefixMatch) {
      quantity = parseInt(prefixMatch[1], 10);
      name = prefixMatch[2].trim();
    } else if (suffixMatch) {
      name = suffixMatch[1].trim();
      quantity = parseInt(suffixMatch[2], 10);
    }

    const isCargo = /kargo|sevkiyat|hizmet/i.test(name);
    items.push({
      name,
      quantity,
      price: 100,
      taxRate: isCargo ? 20 : 1
    });
  }

  const productGrossTotal = Math.max(0, Number(orderTotal || 0) - safeShipping);
  if (productGrossTotal > 0 && items.length > 0) {
    const avgTaxRate = items[0]?.taxRate ?? 1;
    const targetSubtotal = Math.round((productGrossTotal / (1 + avgTaxRate / 100)) * 100) / 100;
    const totalQty = items.reduce((sum, item) => sum + item.quantity, 0);

    if (totalQty > 0) {
      let calculatedSubtotal = 0;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (i === items.length - 1) {
          const remainingSubtotal = Math.max(0, targetSubtotal - calculatedSubtotal);
          item.price = Math.round((remainingSubtotal / item.quantity) * 100) / 100;
        } else {
          item.price = Math.round((targetSubtotal / totalQty) * 100) / 100;
          calculatedSubtotal += item.price * item.quantity;
        }
      }
    }
  }

  return withShipping(items);
}

/**
 * Server Action: Fetches all order items and their current waybill/invoice quantities
 */
export async function getFulfillmentDetailsAction(orderId: string) {
  try {
    await assertAuth();

    let order: any = null;
    try {
      order = await withTimeout(
        prisma.order.findUnique({
          where: { id: orderId },
          include: {
            despatchAdvices: {
              include: { lines: { include: { product: true } } }
            },
            invoices: {
              include: { invoiceItems: true }
            }
          }
        }),
        2500,
        null
      );
    } catch (e) {
      console.warn("[FULFILLMENT WARNING] Prisma query timed out or failed:", e);
    }

    if (!order) {
      const localOrders = readLocalOrders();
      const localMatch = localOrders.find((o: any) => o.id === orderId || o.orderNumber === orderId);
      if (localMatch) {
        order = {
          id: localMatch.id,
          status: localMatch.status || "Yeni",
          date: new Date(localMatch.date || Date.now()),
          total: { toNumber: () => Number(localMatch.amount || localMatch.total || 0) },
          summary: localMatch.summary || "",
          type: localMatch.type || "B2C",
          despatchAdvices: [],
          invoices: []
        };
      }
    }

    if (!order) {
      return { success: false, error: "Sipariş bulunamadı." };
    }

    const totalNum = typeof order.total?.toNumber === "function" ? order.total.toNumber() : Number(order.total || 0);
    const parsed = await parseOrderSummaryBackend(order.summary || "", totalNum);

    const items = parsed.map(item => {
      let shippedQty = 0;
      (order.despatchAdvices || []).forEach((da: any) => {
        if (da.status !== "Cancelled") {
          (da.lines || []).forEach((l: any) => {
            if (l.product?.name?.toLowerCase().includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(l.product?.name?.toLowerCase())) {
              shippedQty += l.quantity;
            }
          });
        }
      });

      let invoicedQty = 0;
      (order.invoices || []).forEach((inv: any) => {
        if (inv.status !== "Cancelled") {
          (inv.invoiceItems || []).forEach((ii: any) => {
            if (ii.name?.toLowerCase().includes(item.name.toLowerCase()) || item.name.toLowerCase().includes(ii.name?.toLowerCase())) {
              invoicedQty += ii.quantity;
            }
          });
        }
      });

      return {
        productName: item.name,
        price: item.price,
        orderedQty: item.quantity,
        shippedQty: Math.min(item.quantity, shippedQty),
        invoicedQty: Math.min(item.quantity, invoicedQty)
      };
    });

    const orderDate = order.date instanceof Date ? order.date.toISOString() : new Date(order.date || Date.now()).toISOString();

    return { 
      success: true, 
      order: {
        id: order.id,
        status: order.status,
        date: orderDate,
        total: totalNum,
        summary: order.summary,
        type: order.type
      }, 
      items,
      waybills: (order.despatchAdvices || []).map((da: any) => ({ id: da.id, despatchNo: da.despatchNo, status: da.status, date: da.createdAt?.toISOString?.() || new Date().toISOString() })),
      invoices: (order.invoices || []).map((inv: any) => ({ id: inv.id, totalAmount: typeof inv.totalAmount?.toNumber === 'function' ? inv.totalAmount.toNumber() : Number(inv.totalAmount || 0), status: inv.status, type: inv.type, date: inv.date?.toISOString?.() || new Date().toISOString() }))
    };
  } catch (error: any) {
    console.error("Error in getFulfillmentDetailsAction:", error);
    return { success: false, error: error.message || "Sevkiyat detayları alınamadı." };
  }
}

/**
 * Server Action: Creates invoices and/or waybills for selected quantities
 */
export async function createInvoiceAndWaybillAction(
  orderId: string,
  together: boolean,
  items: Array<{ productName: string; price: number; orderedQty: number; shipQty: number; invoiceQty: number }>
) {
  try {
    await assertAuth();

    let order: any = null;
    try {
      order = await withTimeout(
        prisma.order.findUnique({
          where: { id: orderId }
        }),
        2500,
        null
      );
    } catch (e) {
      console.warn("[INVOICE/WAYBILL WARNING] Prisma error:", e);
    }

    if (!order) {
      const localOrders = readLocalOrders();
      order = localOrders.find((o: any) => o.id === orderId || o.orderNumber === orderId);
    }

    if (!order) {
      return { success: false, error: "Sipariş bulunamadı." };
    }

    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const randStr = Math.floor(1000 + Math.random() * 9000);
    const despatchNo = `IRS-${dateStr}-${randStr}`;
    const invoiceNo = `FAT-${dateStr}-${randStr}`;

    const result = await prisma.$transaction(async (tx) => {
      let createWaybill = false;
      let createInvoice = false;

      const daLinesData: any[] = [];
      const invItemsData: any[] = [];
      let totalInvoiceAmount = 0;

      for (const item of items) {
        let shipQty = 0;
        let invoiceQty = 0;

        if (together) {
          const existingDespatches = await tx.despatchAdvice.findMany({
            where: { orderId: order.id, status: { not: "Cancelled" } },
            include: { lines: { include: { product: true } } }
          });
          let shippedQtySoFar = 0;
          existingDespatches.forEach(da => {
            da.lines.forEach(l => {
              if (l.product.name.toLowerCase().includes(item.productName.toLowerCase()) || item.productName.toLowerCase().includes(l.product.name.toLowerCase())) {
                shippedQtySoFar += l.quantity;
              }
            });
          });

          const existingInvoices = await tx.invoice.findMany({
            where: { orderId: order.id, status: { not: "Cancelled" } },
            include: { invoiceItems: true }
          });
          let invoicedQtySoFar = 0;
          existingInvoices.forEach(inv => {
            inv.invoiceItems.forEach(ii => {
              if (ii.name.toLowerCase().includes(item.productName.toLowerCase()) || item.productName.toLowerCase().includes(ii.name.toLowerCase())) {
                invoicedQtySoFar += ii.quantity;
              }
            });
          });

          shipQty = Math.max(0, item.orderedQty - shippedQtySoFar);
          invoiceQty = Math.max(0, item.orderedQty - invoicedQtySoFar);
        } else {
          shipQty = item.shipQty;
          invoiceQty = item.invoiceQty;
        }

        if (shipQty > 0) {
          createWaybill = true;
          let dbProduct = await tx.product.findFirst({
            where: { name: { contains: item.productName } }
          });
          if (!dbProduct) {
            dbProduct = await tx.product.findFirst();
          }
          if (dbProduct) {
            daLinesData.push({
              productId: dbProduct.id,
              quantity: shipQty
            });
          }
        }

        if (invoiceQty > 0) {
          createInvoice = true;
          invItemsData.push({
            name: item.productName,
            quantity: invoiceQty,
            unitPrice: item.price,
            totalAmount: item.price * invoiceQty
          });
          totalInvoiceAmount += item.price * invoiceQty;
        }
      }

      let newDaId: string | null = null;
      let newInvId: string | null = null;

      if (createWaybill && daLinesData.length > 0) {
        const da = await tx.despatchAdvice.create({
          data: {
            despatchNo,
            customerAccountId: order.currentAccountId,
            orderId: order.id,
            issueDate: new Date(),
            actualDespatchDate: new Date(),
            status: "SEVK_EDILDI",
            lines: {
              create: daLinesData
            }
          }
        });
        newDaId = da.id;
      }

      if (createInvoice && invItemsData.length > 0) {
        const docType = order.type === "B2B" ? "e-Fatura" : "e-Arşiv";
        const inv = await tx.invoice.create({
          data: {
            orderId: order.id,
            currentAccountId: order.currentAccountId,
            totalAmount: totalInvoiceAmount,
            taxAmount: totalInvoiceAmount - (totalInvoiceAmount / 1.20),
            status: "BEKLEMEDE",
            type: docType,
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            items: order.summary || "Sipariş Detayı",
            notes: "Sipariş üzerinden akıllı fatura oluşturuldu.",
            invoiceItems: {
              create: invItemsData
            }
          }
        });
        newInvId = inv.id;

        if (newDaId) {
          await tx.despatchAdvice.update({
            where: { id: newDaId },
            data: { invoiceId: inv.id }
          });
        }
      }

      const nextStatus = together ? "Teslim Edildi" : "Hazırlanıyor";
      await tx.order.update({
        where: { id: order.id },
        data: { status: nextStatus }
      });

      return { success: true, waybillId: newDaId, invoiceId: newInvId };
    });

    return result;
  } catch (error: any) {
    console.error("Error in createInvoiceAndWaybillAction:", error);
    return { success: false, error: error.message || "Belgeler oluşturulurken hata." };
  }
}
