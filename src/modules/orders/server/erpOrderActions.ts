"use server";

import fs from "fs";
import path from "path";
import { prisma, withTimeout } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { isAdminRole } from "@/lib/auth-helpers";
import { readLocalOrders, saveLocalOrder, updateLocalOrderStatus } from "@/lib/jsonOrderDb";
import { readLocalProducts, restoreLocalProductStock } from "@/lib/jsonProductDb";
import { CargoService } from "@/modules/orders/server/cargo-service";
import { refundPayTROrder } from "@/lib/paytr";
import { emailNotificationService } from "@/lib/email-notification-service";
import { WhatsAppNotificationService } from "@/lib/whatsapp-service";
import { buildCarrierTrackingUrl } from "@/lib/cargo-tracking-url";
import { queryAiAssistant } from "@/modules/ai-assistant/knowledgeBase";
import { fetchOrderTimelineEvents, recordOrderAuditLog, type OrderAuditEntry } from "./orderAudit";
import { parseOrderSummaryBackend } from "./orderActions";
import { calculateMixedTaxBreakdown, extractCarrierAndChannel } from "../utils/orderHelpers";

async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    throw new Error("Oturum açılmamış. Lütfen giriş yapınız.");
  }
  const role = String((session.user as any).role || "USER");
  if (!isAdminRole(role)) {
    throw new Error("Yetkisiz işlem. Sadece yönetici yetkisine sahip kullanıcılar işlem yapabilir.");
  }
  return {
    session,
    userId: (session.user as any).id || null,
    actorName: session.user.name || session.user.email || "Yönetici",
    actorEmail: session.user.email || "admin@pekefe.com",
  };
}

function normalizeName(val?: string | null): string {
  return String(val || "")
    .replace(/\s*\[[^\]]+\]\s*$/, "")
    .toLocaleLowerCase("tr-TR")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SavedOrderView {
  id: string;
  name: string;
  filterStatus: string;
  filterType: string;
  filterPayment?: string;
  dateStart?: string;
  dateEnd?: string;
  minAmount?: string;
  maxAmount?: string;
  searchQuery?: string;
  createdBy?: string;
  createdAt: string;
}

const SAVED_VIEWS_PATH = path.join(process.cwd(), "data", "order_saved_views.json");

function readSavedViewsFile(): SavedOrderView[] {
  try {
    if (!fs.existsSync(SAVED_VIEWS_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(SAVED_VIEWS_PATH, "utf-8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getSavedOrderViewsAction(): Promise<{ success: boolean; views: SavedOrderView[] }> {
  try {
    await assertAdmin();
    return { success: true, views: readSavedViewsFile() };
  } catch (err: any) {
    return { success: false, views: [] };
  }
}

export async function saveOrderViewsAction(views: SavedOrderView[]): Promise<{ success: boolean; views: SavedOrderView[]; error?: string }> {
  try {
    await assertAdmin();
    const dir = path.dirname(SAVED_VIEWS_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(SAVED_VIEWS_PATH, JSON.stringify(views, null, 2), "utf-8");
    return { success: true, views };
  } catch (err: any) {
    return { success: false, views: [], error: err.message };
  }
}

export interface OrderErpDetailResult {
  success: boolean;
  error?: string;
  timeline: OrderAuditEntry[];
  cariFinance: {
    hasAccount: boolean;
    accountId?: string;
    cariKod?: string;
    name?: string;
    cariTipi: "CORPORATE" | "INDIVIDUAL";
    balance: number;
    creditLimit: number;
    riskLimit: number;
    vadeGun: number;
    blokeDurumu: boolean;
    eFaturaDurumu: boolean;
    usedRiskPercent: number;
    availableLimit: number;
    isRiskExceeded: boolean;
    openInvoiceCount: number;
    openInvoiceTotal: number;
  };
  profitability: {
    grossTotal: number;
    foodNetRevenue: number;
    shippingGross: number;
    cogsTotal: number;
    estimatedPosFee: number;
    estimatedPackagingCost: number;
    netProfit: number;
    marginPercent: number;
    hasMissingCosts: boolean;
    lines: Array<{
      name: string;
      quantity: number;
      netRevenue: number;
      unitCost: number;
      totalCost: number;
      profit: number;
    }>;
  };
  stockStatus: Array<{
    name: string;
    sku?: string;
    productId?: string;
    orderedQty: number;
    availableStock: number;
    reservedStock: number;
    warehouseName: string;
    rack?: string;
    recentLots: Array<{ lotCode: string; expiryDate?: string; warehouse?: string; date: string }>;
  }>;
  invoices: Array<{
    id: string;
    type: string;
    status: string;
    totalAmount: number;
    taxAmount: number;
    date: string;
    externalLink?: string | null;
  }>;
  despatches: Array<{
    id: string;
    despatchNo: string;
    status: string;
    issueDate: string;
  }>;
  stockReservedForOrder: boolean;
  cargoQueueCount: number;
}

export async function getOrderErpDetailAction(params: {
  orderId: string;
  orderNumber?: string;
  currentAccountId?: string;
  email?: string;
  summary?: string;
  amount?: number;
  shippingFee?: number;
  type?: string;
  method?: string;
  items?: any[];
}): Promise<OrderErpDetailResult> {
  const emptyFinance = {
    hasAccount: false,
    cariTipi: (params.type === "B2B" ? "CORPORATE" : "INDIVIDUAL") as "CORPORATE" | "INDIVIDUAL",
    balance: 0,
    creditLimit: 0,
    riskLimit: 0,
    vadeGun: 0,
    blokeDurumu: false,
    eFaturaDurumu: false,
    usedRiskPercent: 0,
    availableLimit: 0,
    isRiskExceeded: false,
    openInvoiceCount: 0,
    openInvoiceTotal: 0,
  };

  try {
    await assertAdmin();

    const localOrders = readLocalOrders();
    const localMatch = localOrders.find(
      (o) =>
        o.id === params.orderId ||
        o.orderNumber === params.orderId ||
        (params.orderNumber && (o.id === params.orderNumber || o.orderNumber === params.orderNumber))
    );

    const dbOrder: any = await withTimeout(
      prisma.order.findFirst({
        where: {
          OR: [
            { id: params.orderId },
            ...(params.orderNumber ? [{ id: params.orderNumber }] : []),
          ],
        },
        include: {
          currentAccount: {
            include: {
              invoices: {
                where: { isDeleted: false, status: { in: ["BEKLEMEDE", "KESILDI", "GECIKMIS"] } },
                select: { id: true, totalAmount: true },
              },
            },
          },
          invoices: { where: { isDeleted: false }, orderBy: { date: "desc" } },
          despatchAdvices: { orderBy: { createdAt: "desc" } },
        },
      }),
      3000,
      null
    );

    let account = dbOrder?.currentAccount || null;
    if (!account && (params.currentAccountId || params.email)) {
      account = await withTimeout(
        prisma.currentAccount.findFirst({
          where: {
            OR: [
              ...(params.currentAccountId ? [{ id: params.currentAccountId }] : []),
              ...(params.email && params.email !== "Belirtilmedi" ? [{ email: params.email }] : []),
            ],
          },
          include: {
            invoices: {
              where: { isDeleted: false, status: { in: ["BEKLEMEDE", "KESILDI", "GECIKMIS"] } },
              select: { id: true, totalAmount: true },
            },
          },
        }),
        2000,
        null
      );
    }

    const cariFinance = account
      ? (() => {
          const bal = Number(account.balance || 0);
          const cLim = Number(account.creditLimit || 0);
          const rLim = Number(account.riskLimit || cLim || 0);
          const openInvoices = account.invoices || [];
          const openTotal = openInvoices.reduce((s: number, i: any) => s + Number(i.totalAmount || 0), 0);
          const usedPct = rLim > 0 ? Math.min(100, Math.round((Math.max(0, bal) / rLim) * 1000) / 10) : 0;
          return {
            hasAccount: true,
            accountId: account.id,
            cariKod: account.cariKod || undefined,
            name: account.name,
            cariTipi: (account.cariTipi === "CORPORATE" || account.type === "BAYI" ? "CORPORATE" : "INDIVIDUAL") as "CORPORATE" | "INDIVIDUAL",
            balance: bal,
            creditLimit: cLim,
            riskLimit: rLim,
            vadeGun: Number(account.vadeGun || 0),
            blokeDurumu: Boolean(account.blokeDurumu),
            eFaturaDurumu: Boolean(account.eFaturaDurumu),
            usedRiskPercent: usedPct,
            availableLimit: rLim > 0 ? Math.max(0, rLim - bal) : 0,
            isRiskExceeded: Boolean(account.blokeDurumu) || (rLim > 0 && bal > rLim),
            openInvoiceCount: openInvoices.length,
            openInvoiceTotal: Number(openTotal.toFixed(2)),
          };
        })()
      : emptyFinance;

    const effectiveTotal = Number(dbOrder?.total ?? params.amount ?? localMatch?.amount ?? 0);
    const effectiveShipping = Number(dbOrder?.shippingFee ?? params.shippingFee ?? localMatch?.shippingFee ?? 0);
    const effectiveItems =
      (Array.isArray(params.items) && params.items.length > 0 ? params.items : localMatch?.items) || [];
    const parsedLines = await parseOrderSummaryBackend(
      dbOrder?.summary || params.summary || localMatch?.summary || "",
      effectiveTotal,
      effectiveItems,
      effectiveShipping
    );

    const catalogDb = await withTimeout(
      prisma.product.findMany({
        where: { isDeleted: false },
        include: {
          variants: true,
          locations: { include: { warehouse: true } },
        },
      }),
      2500,
      [] as any[]
    );
    const localCatalog = readLocalProducts();

    const productIds = new Set<string>();
    const stockStatus: OrderErpDetailResult["stockStatus"] = [];
    const profitabilityLines: OrderErpDetailResult["profitability"]["lines"] = [];
    let foodNetRevenue = 0;
    let shippingGross = 0;
    let cogsTotal = 0;
    let hasMissingCosts = false;

    for (const line of parsedLines) {
      const isShip = /kargo|sevkiyat|hizmet/i.test(line.name);
      const lineNet = Number((line.price * line.quantity).toFixed(2));
      const lineGross = Number((lineNet * (1 + (line.taxRate ?? (isShip ? 20 : 1)) / 100)).toFixed(2));

      if (isShip) {
        shippingGross += lineGross;
        continue;
      }

      foodNetRevenue += lineNet;
      const keyName = normalizeName(line.name);
      const matchedRawItem = effectiveItems.find((ei: any) => normalizeName(ei?.name || ei?.productName) === keyName);

      const dbProd =
        catalogDb.find((p: any) => matchedRawItem?.productId && p.id === matchedRawItem.productId) ||
        catalogDb.find((p: any) => matchedRawItem?.sku && p.sku === matchedRawItem.sku) ||
        catalogDb.find((p: any) => normalizeName(p.name) === keyName) ||
        catalogDb.find((p: any) => normalizeName(p.name).includes(keyName) || keyName.includes(normalizeName(p.name)));

      const localProd =
        !dbProd
          ? localCatalog.find((p: any) => normalizeName(p.name) === keyName) ||
            localCatalog.find((p: any) => normalizeName(p.name).includes(keyName))
          : null;

      let unitCost = Number(dbProd?.cost || localProd?.cost || 0);
      if (dbProd?.variants?.length && matchedRawItem?.variantId) {
        const mv = dbProd.variants.find((v: any) => v.id === matchedRawItem.variantId || v.sku === matchedRawItem.sku);
        if (mv && Number(mv.cost || 0) > 0) unitCost = Number(mv.cost);
      }

      if (unitCost <= 0) hasMissingCosts = true;
      const lineCost = Number((unitCost * line.quantity).toFixed(2));
      cogsTotal += lineCost;

      profitabilityLines.push({
        name: line.name,
        quantity: line.quantity,
        netRevenue: lineNet,
        unitCost,
        totalCost: lineCost,
        profit: Number((lineNet - lineCost).toFixed(2)),
      });

      if (dbProd?.id) productIds.add(dbProd.id);

      const locations = Array.isArray(dbProd?.locations) ? dbProd.locations : [];
      const totalAvail =
        locations.length > 0
          ? locations.reduce((s: number, l: any) => s + Number(l.stock || 0), 0)
          : Number(dbProd?.stock ?? localProd?.stock ?? 0);
      const totalReserved = locations.reduce((s: number, l: any) => s + Number(l.reserved || 0), 0);
      const primaryLoc = locations[0];

      stockStatus.push({
        name: line.name,
        sku: matchedRawItem?.sku || dbProd?.sku || undefined,
        productId: dbProd?.id,
        orderedQty: line.quantity,
        availableStock: totalAvail,
        reservedStock: totalReserved,
        warehouseName: primaryLoc?.warehouse?.name || "Ana Depo (İspir)",
        rack: primaryLoc?.rack || undefined,
        recentLots: [],
      });
    }

    // Lot/SKT geçmişini StockTransaction'dan çek
    if (productIds.size > 0) {
      const recentLotTxs = await withTimeout(
        prisma.stockTransaction.findMany({
          where: {
            productId: { in: Array.from(productIds) },
            type: { in: ["IN", "PRODUCTION_IN", "RETURN"] },
          },
          include: { warehouse: { select: { name: true } } },
          orderBy: { date: "desc" },
          take: 40,
        }),
        2000,
        [] as any[]
      );

      for (const ss of stockStatus) {
        if (!ss.productId) continue;
        ss.recentLots = recentLotTxs
          .filter((t) => t.productId === ss.productId)
          .slice(0, 3)
          .map((t) => {
            const md = (t.metadata && typeof t.metadata === "object" ? t.metadata : {}) as Record<string, any>;
            return {
              lotCode: md.lotCode || md.batchNo || `LOT-${new Date(t.date).toISOString().slice(0, 10).replace(/-/g, "")}`,
              expiryDate: md.expiryDate || undefined,
              warehouse: t.warehouse?.name || ss.warehouseName,
              date: new Date(t.date).toLocaleDateString("tr-TR"),
            };
          });
      }
    }

    const methodStr = String(dbOrder?.method || params.method || "").toLocaleLowerCase("tr-TR");
    const isCardMethod = /kart|paytr|iyzico|online/i.test(methodStr);
    const estimatedPosFee = isCardMethod ? Number((effectiveTotal * 0.0249).toFixed(2)) : 0;
    const estimatedPackagingCost = Number((Math.max(1, profitabilityLines.length) * 18).toFixed(2));
    // Kargo tahsilatı müşteriden alınmadıysa (ücretsiz kargo), standart kargo giderini hesaptan düşmek yerine gerçek marjı net göster
    const shippingExpenseOffset = shippingGross > 0 ? 0 : 120;
    const netProfit = Number(
      (foodNetRevenue - cogsTotal - estimatedPosFee - estimatedPackagingCost - shippingExpenseOffset).toFixed(2)
    );
    const marginPercent = foodNetRevenue > 0 ? Number(((netProfit / foodNetRevenue) * 100).toFixed(1)) : 0;

    // Sipariş için stok rezervasyonu yapılmış mı?
    const timeline = await fetchOrderTimelineEvents(params.orderId, params.orderNumber);
    const latestReserveEvt = timeline.find((e) => e.action === "STOCK_RESERVED" || e.action === "STOCK_RELEASED");
    const stockReservedForOrder = latestReserveEvt?.action === "STOCK_RESERVED";

    const cargoQueueCount = await withTimeout(
      prisma.failedCargoRequest.count({
        where: {
          orderId: { in: [params.orderId, ...(params.orderNumber ? [params.orderNumber] : [])] },
          status: "PENDING",
        },
      }),
      1500,
      0
    );

    return {
      success: true,
      timeline,
      cariFinance,
      profitability: {
        grossTotal: effectiveTotal,
        foodNetRevenue: Number(foodNetRevenue.toFixed(2)),
        shippingGross: Number(shippingGross.toFixed(2)),
        cogsTotal: Number(cogsTotal.toFixed(2)),
        estimatedPosFee,
        estimatedPackagingCost,
        netProfit,
        marginPercent,
        hasMissingCosts,
        lines: profitabilityLines,
      },
      stockStatus,
      invoices: (dbOrder?.invoices || []).map((inv: any) => ({
        id: inv.id,
        type: inv.type,
        status: inv.status,
        totalAmount: Number(inv.totalAmount || 0),
        taxAmount: Number(inv.taxAmount || 0),
        date: inv.date ? new Date(inv.date).toISOString() : new Date().toISOString(),
        externalLink: inv.externalLink || null,
      })),
      despatches: (dbOrder?.despatchAdvices || []).map((da: any) => ({
        id: da.id,
        despatchNo: da.despatchNo,
        status: da.status,
        issueDate: da.issueDate ? new Date(da.issueDate).toISOString() : new Date().toISOString(),
      })),
      stockReservedForOrder,
      cargoQueueCount,
    };
  } catch (err: any) {
    console.error("[getOrderErpDetailAction ERROR]:", err);
    return {
      success: false,
      error: err.message,
      timeline: [],
      cariFinance: emptyFinance,
      profitability: {
        grossTotal: 0,
        foodNetRevenue: 0,
        shippingGross: 0,
        cogsTotal: 0,
        estimatedPosFee: 0,
        estimatedPackagingCost: 0,
        netProfit: 0,
        marginPercent: 0,
        hasMissingCosts: true,
        lines: [],
      },
      stockStatus: [],
      invoices: [],
      despatches: [],
      stockReservedForOrder: false,
      cargoQueueCount: 0,
    };
  }
}

export async function reserveOrReleaseOrderStockAction(params: {
  orderId: string;
  mode: "reserve" | "release";
  items: Array<{ productId?: string; sku?: string; name: string; quantity: number }>;
}) {
  try {
    const actor = await assertAdmin();
    let updatedLocations = 0;

    const allProducts = await withTimeout(
      prisma.product.findMany({
        where: { isDeleted: false },
        include: { locations: true },
      }),
      2500,
      [] as any[]
    );

    for (const item of params.items) {
      const qty = Math.max(1, Number(item.quantity || 1));
      const key = normalizeName(item.name);
      const prod =
        allProducts.find((p: any) => item.productId && p.id === item.productId) ||
        allProducts.find((p: any) => item.sku && p.sku === item.sku) ||
        allProducts.find((p: any) => normalizeName(p.name) === key) ||
        allProducts.find((p: any) => normalizeName(p.name).includes(key));

      if (prod && Array.isArray(prod.locations) && prod.locations.length > 0) {
        const targetLoc = prod.locations[0];
        const nextReserved =
          params.mode === "reserve"
            ? Number(targetLoc.reserved || 0) + qty
            : Math.max(0, Number(targetLoc.reserved || 0) - qty);

        await prisma.stockLocation.update({
          where: { id: targetLoc.id },
          data: { reserved: nextReserved },
        });
        updatedLocations++;
      }
    }

    await recordOrderAuditLog({
      orderId: params.orderId,
      action: params.mode === "reserve" ? "STOCK_RESERVED" : "STOCK_RELEASED",
      newData: { mode: params.mode, updatedLocations, itemCount: params.items.length },
      userId: actor.userId,
      actorName: actor.actorName,
      actorEmail: actor.actorEmail,
      note:
        params.mode === "reserve"
          ? `${params.items.length} kalem için depo stoku siparişe rezerve edildi (${updatedLocations} lokasyon).`
          : `Siparişe ait stok rezervasyonu serbest bırakıldı (${updatedLocations} lokasyon).`,
    });

    return { success: true, updatedLocations };
  } catch (err: any) {
    return { success: false, error: err.message || "Stok rezervasyon işlemi başarısız." };
  }
}

export async function editOrderAction(payload: {
  orderId: string;
  orderNumber?: string;
  address?: string;
  phone?: string;
  cargoCompany?: string;
  trackingNo?: string;
  shippingFee?: number;
  note?: string;
  items: Array<{
    name: string;
    variantLabel?: string;
    sku?: string;
    quantity: number;
    unitPrice: number;
  }>;
}) {
  try {
    const actor = await assertAdmin();

    const localOrders = readLocalOrders();
    const localMatch = localOrders.find(
      (o) =>
        o.id === payload.orderId ||
        o.orderNumber === payload.orderId ||
        (payload.orderNumber && (o.id === payload.orderNumber || o.orderNumber === payload.orderNumber))
    );

    const dbOrder: any = await withTimeout(
      prisma.order.findFirst({
        where: {
          OR: [
            { id: payload.orderId },
            ...(payload.orderNumber ? [{ id: payload.orderNumber }] : []),
          ],
        },
        include: { currentAccount: true },
      }),
      2500,
      null
    );

    if (!dbOrder && !localMatch) {
      return { success: false, error: "Düzenlenecek sipariş bulunamadı." };
    }

    const oldTotal = Number(dbOrder?.total ?? localMatch?.amount ?? 0);
    const oldSummary = String(dbOrder?.summary ?? localMatch?.summary ?? "");
    const safeShipping = Math.max(0, Number(payload.shippingFee ?? 0));
    const itemsGross = payload.items.reduce(
      (sum, it) => sum + Math.max(0, Number(it.unitPrice || 0)) * Math.max(1, Number(it.quantity || 1)),
      0
    );
    const newTotal = Number((itemsGross + safeShipping).toFixed(2));
    const delta = Number((newTotal - oldTotal).toFixed(2));

    const summaryBody = payload.items
      .map((it) => {
        const label = it.variantLabel ? `${it.name} [${it.variantLabel}]` : it.name;
        return `${label} (${Math.max(1, Number(it.quantity || 1))})`;
      })
      .join(", ");

    const carrier = String(payload.cargoCompany || "").trim();
    const tracking = String(payload.trackingNo || "").trim();
    const { channelLabel } = extractCarrierAndChannel(oldSummary, carrier, tracking, dbOrder?.type || localMatch?.type);

    let bracketPrefix = "";
    if (carrier && tracking) bracketPrefix = `[${carrier} | ${tracking}] `;
    else if (carrier) bracketPrefix = `[${carrier}] `;
    else if (tracking) bracketPrefix = `[Kargo | ${tracking}] `;
    else if (oldSummary.startsWith("[") && !channelLabel.includes("Web")) {
      const m = oldSummary.match(/^\[[^\]]+\]\s*/);
      if (m) bracketPrefix = m[0];
    }

    const newSummary = `${bracketPrefix}${summaryBody}`.trim();

    if (dbOrder) {
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: dbOrder.id },
          data: {
            total: newTotal,
            shippingFee: safeShipping,
            summary: newSummary,
          },
        });

        if (dbOrder.currentAccountId) {
          if (payload.address || payload.phone) {
            await tx.currentAccount.update({
              where: { id: dbOrder.currentAccountId },
              data: {
                ...(payload.address ? { address: payload.address } : {}),
                ...(payload.phone ? { phone: payload.phone } : {}),
              },
            });
          }

          if (Math.abs(delta) >= 0.01) {
            await tx.transaction.create({
              data: {
                currentAccountId: dbOrder.currentAccountId,
                type: "DUZELTME",
                amount: delta,
                description: `Sipariş Düzenleme Farkı (#${dbOrder.id})${payload.note ? ` - ${payload.note}` : ""}`,
                paymentMethod: dbOrder.method || "Düzenleme",
                date: new Date(),
              },
            });

            await tx.currentAccount.update({
              where: { id: dbOrder.currentAccountId },
              data: { balance: { increment: delta } },
            });
          }
        }
      });
    }

    const normalizedItemsForJson = payload.items.map((it) => ({
      name: it.name,
      variantLabel: it.variantLabel || "",
      sku: it.sku || "",
      quantity: Math.max(1, Number(it.quantity || 1)),
      price: Math.max(0, Number(it.unitPrice || 0)),
    }));

    if (localMatch) {
      saveLocalOrder({
        ...localMatch,
        address: payload.address ?? localMatch.address,
        phone: payload.phone ?? localMatch.phone,
        cargoCompany: carrier || localMatch.cargoCompany,
        trackingNo: tracking || localMatch.trackingNo,
        shippingFee: safeShipping,
        amount: newTotal,
        total: newTotal,
        summary: newSummary,
        items: normalizedItemsForJson,
      });
    } else if (dbOrder) {
      updateLocalOrderStatus(dbOrder.id, {
        address: payload.address,
        phone: payload.phone,
        cargoCompany: carrier || undefined,
        trackingNo: tracking || undefined,
        shippingFee: safeShipping,
        amount: newTotal,
        total: newTotal,
        summary: newSummary,
        items: normalizedItemsForJson,
      });
    }

    await recordOrderAuditLog({
      orderId: dbOrder?.id || payload.orderId,
      action: "ORDER_EDITED",
      oldData: { total: oldTotal, summary: oldSummary },
      newData: { total: newTotal, shippingFee: safeShipping, delta, summary: newSummary },
      userId: actor.userId,
      actorName: actor.actorName,
      actorEmail: actor.actorEmail,
      note: payload.note || `Sipariş kalemleri/teslimat bilgileri güncellendi (₺${oldTotal.toFixed(2)} → ₺${newTotal.toFixed(2)}).`,
    });

    return {
      success: true,
      newTotal,
      delta,
      newSummary,
    };
  } catch (err: any) {
    console.error("[editOrderAction ERROR]:", err);
    return { success: false, error: err.message || "Sipariş düzenlenemedi." };
  }
}

export async function processRmaReturnAction(payload: {
  orderId: string;
  orderNumber?: string;
  reason: string;
  restock: boolean;
  issueCreditNote: boolean;
  triggerPaytrRefund: boolean;
  returnedItems: Array<{
    name: string;
    sku?: string;
    returnQty: number;
    orderedQty: number;
    unitPrice: number;
  }>;
}) {
  try {
    const actor = await assertAdmin();

    const validReturns = payload.returnedItems.filter((it) => Number(it.returnQty) > 0);
    if (validReturns.length === 0) {
      return { success: false, error: "En az bir ürün için iade adedi girmelisiniz." };
    }

    const totalReturnGross = Number(
      validReturns
        .reduce((sum, it) => sum + Number(it.returnQty || 0) * Number(it.unitPrice || 0), 0)
        .toFixed(2)
    );
    const isFullReturn = validReturns.every((it) => it.returnQty >= it.orderedQty) &&
      validReturns.length === payload.returnedItems.length;
    const nextStatus = isFullReturn ? "İade Tamamlandı" : "Kısmi İade";

    const dbOrder: any = await withTimeout(
      prisma.order.findFirst({
        where: {
          OR: [
            { id: payload.orderId },
            ...(payload.orderNumber ? [{ id: payload.orderNumber }] : []),
          ],
        },
        include: { currentAccount: true },
      }),
      2500,
      null
    );

    const localMatch = readLocalOrders().find(
      (o) => o.id === payload.orderId || o.orderNumber === payload.orderId
    );

    let paytrRefundResult: { success: boolean; error?: string } | null = null;
    if (payload.triggerPaytrRefund && totalReturnGross > 0) {
      const targetOid = dbOrder?.id || payload.orderNumber || payload.orderId;
      paytrRefundResult = await refundPayTROrder({
        merchantOid: targetOid,
        returnAmount: totalReturnGross,
        referenceNo: `RMA-${Date.now()}`,
      }).catch((e: any) => ({ success: false, error: e.message }));
    }

    let creditInvoiceId: string | null = null;
    let restockedCount = 0;

    if (payload.restock) {
      const dbProducts = await withTimeout(
        prisma.product.findMany({ where: { isDeleted: false }, include: { locations: true } }),
        2000,
        [] as any[]
      );

      for (const ret of validReturns) {
        restoreLocalProductStock({ sku: ret.sku, name: ret.name }, ret.returnQty);
        const key = normalizeName(ret.name);
        const matchedProd =
          dbProducts.find((p: any) => ret.sku && p.sku === ret.sku) ||
          dbProducts.find((p: any) => normalizeName(p.name) === key) ||
          dbProducts.find((p: any) => normalizeName(p.name).includes(key));

        if (matchedProd) {
          await prisma.product.update({
            where: { id: matchedProd.id },
            data: { stock: { increment: ret.returnQty } },
          });
          if (matchedProd.locations?.[0]) {
            await prisma.stockLocation.update({
              where: { id: matchedProd.locations[0].id },
              data: { stock: { increment: ret.returnQty } },
            });
          }
          await prisma.stockTransaction.create({
            data: {
              productId: matchedProd.id,
              warehouseId: matchedProd.locations?.[0]?.warehouseId || null,
              type: "RETURN",
              quantity: ret.returnQty,
              description: `RMA İade Kabul (#${dbOrder?.id || payload.orderId}): ${payload.reason}`,
              userId: actor.userId,
              userEmail: actor.actorEmail,
              moduleSource: "RMA",
              referenceId: dbOrder?.id || payload.orderId,
            },
          });
          restockedCount++;
        }
      }
    }

    if (dbOrder) {
      await prisma.$transaction(async (tx) => {
        await tx.order.update({
          where: { id: dbOrder.id },
          data: { status: nextStatus },
        });

        if (dbOrder.currentAccountId && totalReturnGross > 0) {
          await tx.transaction.create({
            data: {
              currentAccountId: dbOrder.currentAccountId,
              type: "IADE",
              amount: -totalReturnGross,
              description: `Kısmi/Tam İade Alacak Dekontu (#${dbOrder.id}): ${payload.reason}`,
              paymentMethod: dbOrder.method || "İade / RMA",
              date: new Date(),
            },
          });

          await tx.currentAccount.update({
            where: { id: dbOrder.currentAccountId },
            data: { balance: { decrement: totalReturnGross } },
          });

          // PayTR üzerinden kredi kartına para iadesi otomatik gönderildiyse, cariyi kapatacak ODEME satırını da işle
          if (paytrRefundResult?.success) {
            await tx.transaction.create({
              data: {
                currentAccountId: dbOrder.currentAccountId,
                type: "ODEME",
                amount: totalReturnGross,
                description: `PayTR Kredi Kartı İadesi Gönderildi (#${dbOrder.id})`,
                paymentMethod: "PayTR Sanal POS İade",
                date: new Date(),
              },
            });
            await tx.currentAccount.update({
              where: { id: dbOrder.currentAccountId },
              data: { balance: { increment: totalReturnGross } },
            });
          }
        }

        if (payload.issueCreditNote && dbOrder.currentAccountId && totalReturnGross > 0) {
          const breakdown = calculateMixedTaxBreakdown(
            validReturns.map((r) => ({
              unitPrice: r.unitPrice,
              quantity: r.returnQty,
              name: r.name,
            })),
            totalReturnGross
          );

          const creditInv = await tx.invoice.create({
            data: {
              orderId: dbOrder.id,
              currentAccountId: dbOrder.currentAccountId,
              totalAmount: breakdown.gross,
              taxAmount: breakdown.taxAmount,
              status: "IADE_EDILDI",
              type: "IADE",
              dueDate: new Date(),
              items: validReturns as any,
              notes: `RMA Alacak Dekontu / İade Faturası — Neden: ${payload.reason}`,
              invoiceItems: {
                create: validReturns.map((r) => {
                  const netUnit = Number((r.unitPrice / 1.01).toFixed(2));
                  return {
                    name: `İADE: ${r.name}`,
                    quantity: r.returnQty,
                    unitPrice: netUnit,
                    vatRate: 1,
                    totalAmount: Number((r.unitPrice * r.returnQty).toFixed(2)),
                  };
                }),
              },
            },
          });
          creditInvoiceId = creditInv.id;
        }
      });
    }

    updateLocalOrderStatus(localMatch?.id || payload.orderId, { status: nextStatus });

    await recordOrderAuditLog({
      orderId: dbOrder?.id || payload.orderId,
      action: "RMA_PROCESSED",
      newData: {
        nextStatus,
        totalReturnGross,
        restock: payload.restock,
        restockedCount,
        creditInvoiceId,
        paytrRefundResult,
      },
      userId: actor.userId,
      actorName: actor.actorName,
      actorEmail: actor.actorEmail,
      note: `RMA İşlendi (${nextStatus}): ₺${totalReturnGross.toFixed(2)} • Neden: ${payload.reason}`,
    });

    return {
      success: true,
      nextStatus,
      totalReturnGross,
      restockedCount,
      creditInvoiceId,
      paytrRefundResult,
    };
  } catch (err: any) {
    console.error("[processRmaReturnAction ERROR]:", err);
    return { success: false, error: err.message || "İade / RMA işlemi başarısız." };
  }
}

export async function generateCargoShipmentAction(payload: {
  orderId: string;
  orderNumber?: string;
  carrierName: string;
  markShipped?: boolean;
}) {
  try {
    const actor = await assertAdmin();

    const localOrders = readLocalOrders();
    const localMatch = localOrders.find(
      (o) =>
        o.id === payload.orderId ||
        o.orderNumber === payload.orderId ||
        (payload.orderNumber && (o.id === payload.orderNumber || o.orderNumber === payload.orderNumber))
    );

    const dbOrder: any = await withTimeout(
      prisma.order.findFirst({
        where: {
          OR: [
            { id: payload.orderId },
            ...(payload.orderNumber ? [{ id: payload.orderNumber }] : []),
          ],
        },
        include: { currentAccount: true },
      }),
      2500,
      null
    );

    if (!dbOrder && !localMatch) {
      return { success: false, error: "Sipariş bulunamadı." };
    }

    const low = payload.carrierName.toLocaleLowerCase("tr-TR");
    const integrationType: "none" | "yurtici" | "aras" | "mng" = low.includes("yurtiçi") || low.includes("yurtici")
      ? "yurtici"
      : low.includes("aras")
        ? "aras"
        : low.includes("mng")
          ? "mng"
          : "none";

    const cargoRes = await CargoService.generateTrackingNumber({
      orderId: dbOrder?.id || payload.orderNumber || payload.orderId,
      customerName: dbOrder?.currentAccount?.name || localMatch?.client || "Müşteri",
      customerAddress: localMatch?.address || dbOrder?.currentAccount?.address || "Türkiye",
      customerPhone: localMatch?.phone || dbOrder?.currentAccount?.phone || "",
      weight: 2.5,
      packageCount: 1,
      integrationType,
    });

    const resolvedCarrier = payload.carrierName || cargoRes.carrier;
    const rawSummary = String(dbOrder?.summary || localMatch?.summary || "");
    const cleanSummary = rawSummary.replace(/^\[[^\]]+\]\s*/, "").trim();
    const newSummary = `[${resolvedCarrier} | ${cargoRes.trackingNumber}] ${cleanSummary}`.trim();
    const nextStatus = payload.markShipped ? "Kargolandı" : (dbOrder?.status || localMatch?.status || "Hazırlanıyor");

    if (dbOrder) {
      await prisma.order.update({
        where: { id: dbOrder.id },
        data: { summary: newSummary, status: nextStatus },
      }).catch(() => {});
    }

    updateLocalOrderStatus(localMatch?.id || dbOrder?.id || payload.orderId, {
      cargoCompany: resolvedCarrier,
      trackingNo: cargoRes.trackingNumber,
      summary: newSummary,
      status: nextStatus,
    });

    const custEmail = dbOrder?.currentAccount?.email || localMatch?.email;
    const custPhone = dbOrder?.currentAccount?.phone || localMatch?.phone;
    const custName = dbOrder?.currentAccount?.name || localMatch?.client || "Değerli Müşterimiz";
    const siteUrl = emailNotificationService.getSiteUrl();
    const trackingUrl = buildCarrierTrackingUrl(resolvedCarrier, cargoRes.trackingNumber) || `${siteUrl}/hesap`;

    if (payload.markShipped && custEmail && custEmail !== "guest@nexab2b.com") {
      emailNotificationService.queueEmail(custEmail, "cargo_shipped", {
        kullanici_adi: custName,
        siparis_no: dbOrder?.id || payload.orderNumber || payload.orderId,
        siparis_durumu: nextStatus,
        siparis_tutari: Number(dbOrder?.total || localMatch?.amount || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 }),
        kargo_sirketi: resolvedCarrier,
        takip_no: cargoRes.trackingNumber,
        tarih: new Date().toLocaleDateString("tr-TR"),
        detay_linki: trackingUrl,
      }).catch(() => {});
    }

    if (payload.markShipped && custPhone && String(custPhone).replace(/\D/g, "").length >= 10) {
      WhatsAppNotificationService.sendCustomerCargoShipped({
        to: custPhone,
        customerName: custName,
        orderId: dbOrder?.id || payload.orderNumber || payload.orderId,
        carrierName: resolvedCarrier,
        trackingNo: cargoRes.trackingNumber,
        trackingUrl,
      }).catch(() => {});
    }

    await recordOrderAuditLog({
      orderId: dbOrder?.id || payload.orderId,
      action: "CARGO_SHIPMENT_CREATED",
      newData: { carrier: resolvedCarrier, trackingNumber: cargoRes.trackingNumber, status: nextStatus },
      userId: actor.userId,
      actorName: actor.actorName,
      actorEmail: actor.actorEmail,
      note: `${resolvedCarrier} gönderi barkodu üretildi: ${cargoRes.trackingNumber}`,
    });

    return {
      success: true,
      trackingNumber: cargoRes.trackingNumber,
      carrier: resolvedCarrier,
      zplData: cargoRes.zplData,
      trackingUrl,
      status: nextStatus,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Kargo gönderisi oluşturulamadı." };
  }
}

export async function queryOrdersAiCopilotAction(
  query: string,
  snapshot: {
    totalOrders: number;
    pendingCount: number;
    inProgressCount: number;
    completedCount: number;
    totalVolume: number;
    b2bCount: number;
    b2cCount: number;
  }
): Promise<{ success: boolean; reply: string }> {
  try {
    const actor = await assertAdmin();
    const low = query.toLocaleLowerCase("tr-TR");

    // Canlı veritabanı sinyalleri
    const [lowStockProducts, blockedAccounts, pendingInvoices, failedCargo] = await Promise.all([
      withTimeout(
        prisma.product.findMany({
          where: { isDeleted: false },
          select: { name: true, stock: true, criticalLimit: true },
          take: 25,
        }),
        1500,
        [] as any[]
      ),
      withTimeout(
        prisma.currentAccount.findMany({
          where: { isDeleted: false, OR: [{ blokeDurumu: true }, { balance: { gt: 0 } }] },
          select: { name: true, balance: true, riskLimit: true, blokeDurumu: true },
          orderBy: { balance: "desc" },
          take: 5,
        }),
        1500,
        [] as any[]
      ),
      withTimeout(
        prisma.invoice.count({ where: { isDeleted: false, status: { in: ["BEKLEMEDE", "GECIKMIS"] } } }),
        1200,
        0
      ),
      withTimeout(
        prisma.failedCargoRequest.count({ where: { status: "PENDING" } }),
        1200,
        0
      ),
    ]);

    const criticalItems = lowStockProducts.filter(
      (p) => Number(p.stock || 0) <= Math.max(5, Number(p.criticalLimit || 5))
    );

    if (low.includes("gecik") || low.includes("bekley") || low.includes("acil") || low.includes("sevk")) {
      return {
        success: true,
        reply: `Canlı Operasyon Özeti:\n• Yeni / Ödeme Bekleyen: ${snapshot.pendingCount} sipariş\n• Hazırlanan / Kargoda: ${snapshot.inProgressCount} sipariş\n• Kargo API Kuyruğu: ${failedCargo} bekleyen kayıt\n• Kritik Stok Uyarısı: ${criticalItems.length} ürün düşük stok seviyesinde${criticalItems.length > 0 ? ` (${criticalItems.slice(0, 3).map((x) => `${x.name}: ${x.stock}`).join(", ")})` : ""}.`,
      };
    }

    if (low.includes("cari") || low.includes("risk") || low.includes("b2b") || low.includes("bakiye")) {
      const topList = blockedAccounts
        .map((a) => `• ${a.name}: ₺${Number(a.balance || 0).toLocaleString("tr-TR")}${a.blokeDurumu ? " [BLOKELİ]" : ""}`)
        .join("\n");
      return {
        success: true,
        reply: `B2B & Cari Risk Raporu:\n• Toplam B2B / B2C Sipariş: ${snapshot.b2bCount} B2B / ${snapshot.b2cCount} B2C\n• Açık / Bekleyen Fatura: ${pendingInvoices} adet\n${topList || "• Riskli açık cari bakiyesi bulunmuyor."}`,
      };
    }

    if (low.includes("ciro") || low.includes("özet") || low.includes("rapor") || low.includes("stok")) {
      return {
        success: true,
        reply: `ERP Finans & Stok Durumu (${actor.actorName}):\n• Toplam Sipariş: ${snapshot.totalOrders} adet\n• Toplam Sipariş Hacmi: ₺${snapshot.totalVolume.toLocaleString("tr-TR", { minimumFractionDigits: 2 })}\n• Tamamlanan: ${snapshot.completedCount} sipariş\n• Kritik Stokta Ürün: ${criticalItems.length} adet`,
      };
    }

    const kbReply = await queryAiAssistant(query, "ADMIN", actor.actorEmail);
    return { success: true, reply: kbReply };
  } catch (err: any) {
    return { success: false, reply: err.message || "ERP AI asistan yanıt üretemedi." };
  }
}
