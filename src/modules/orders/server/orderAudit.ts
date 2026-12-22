import fs from "fs";
import path from "path";
import { prisma, withTimeout } from "@/lib/prisma";

const LOCAL_AUDIT_PATH = path.join(process.cwd(), "data", "order_audit_logs.json");

export interface OrderAuditEventInput {
  orderId: string;
  action: string;
  oldData?: Record<string, any> | null;
  newData?: Record<string, any> | null;
  userId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  note?: string | null;
}

export interface OrderAuditEntry {
  id: string;
  orderId: string;
  action: string;
  actorName: string;
  actorEmail?: string;
  note?: string;
  oldData?: Record<string, any> | null;
  newData?: Record<string, any> | null;
  createdAt: string;
  source: "AUDIT" | "TRANSACTION" | "INVOICE" | "DESPATCH" | "CARGO_QUEUE";
}

function readLocalAuditLogs(): OrderAuditEntry[] {
  try {
    if (!fs.existsSync(LOCAL_AUDIT_PATH)) return [];
    const raw = fs.readFileSync(LOCAL_AUDIT_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendLocalAuditLog(entry: OrderAuditEntry) {
  try {
    const dir = path.dirname(LOCAL_AUDIT_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const list = readLocalAuditLogs();
    list.unshift(entry);
    // Son 3000 kaydı tut
    fs.writeFileSync(LOCAL_AUDIT_PATH, JSON.stringify(list.slice(0, 3000), null, 2), "utf-8");
  } catch (err) {
    console.warn("[ORDER AUDIT LOCAL WARN]:", err);
  }
}

/**
 * Sipariş üzerindeki her kritik değişikliği hem Prisma SystemAuditLog tablosuna
 * hem de yerel denetim günlüğüne (fallback) kaydeder.
 */
export async function recordOrderAuditLog(input: OrderAuditEventInput): Promise<void> {
  const nowIso = new Date().toISOString();
  const enrichedNewData = {
    ...(input.newData || {}),
    ...(input.actorName ? { actorName: input.actorName } : {}),
    ...(input.actorEmail ? { actorEmail: input.actorEmail } : {}),
    ...(input.note ? { note: input.note } : {}),
  };

  try {
    await withTimeout(
      prisma.systemAuditLog.create({
        data: {
          tableName: "Order",
          recordId: input.orderId,
          action: input.action,
          oldData: input.oldData ? (input.oldData as any) : undefined,
          newData: Object.keys(enrichedNewData).length > 0 ? (enrichedNewData as any) : undefined,
          userId: input.userId || input.actorEmail || null,
        },
      }),
      2500,
      null
    );
  } catch (dbErr) {
    console.warn("[ORDER AUDIT DB WARN]:", dbErr);
  }

  appendLocalAuditLog({
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    orderId: input.orderId,
    action: input.action,
    actorName: input.actorName || input.actorEmail || "Sistem",
    actorEmail: input.actorEmail || undefined,
    note: input.note || undefined,
    oldData: input.oldData || null,
    newData: Object.keys(enrichedNewData).length > 0 ? enrichedNewData : null,
    createdAt: nowIso,
    source: "AUDIT",
  });
}

function normalizeAuditKey(val?: string | null): string {
  return String(val || "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export async function fetchOrderTimelineEvents(
  rawOrderId: string,
  orderNumber?: string
): Promise<OrderAuditEntry[]> {
  const normA = normalizeAuditKey(rawOrderId);
  const normB = normalizeAuditKey(orderNumber);
  const candidates = Array.from(new Set([rawOrderId, orderNumber, normA, normB].filter(Boolean))) as string[];

  const events: OrderAuditEntry[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (entry: OrderAuditEntry, dedupeKey?: string) => {
    const key = dedupeKey || `${entry.source}:${entry.action}:${entry.createdAt}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      events.push(entry);
    }
  };

  try {
    const dbAuditRows = await withTimeout(
      prisma.systemAuditLog.findMany({
        where: {
          tableName: "Order",
          recordId: { in: candidates },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      2500,
      [] as any[]
    );

    for (const row of dbAuditRows) {
      const nd = (row.newData && typeof row.newData === "object" ? row.newData : {}) as Record<string, any>;
      const od = (row.oldData && typeof row.oldData === "object" ? row.oldData : {}) as Record<string, any>;
      pushUnique(
        {
          id: row.id,
          orderId: row.recordId,
          action: row.action,
          actorName: nd.actorName || nd.actorEmail || row.userId || "Yönetici / Sistem",
          actorEmail: nd.actorEmail || undefined,
          note: nd.note || undefined,
          oldData: od,
          newData: nd,
          createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
          source: "AUDIT",
        },
        `db:${row.id}`
      );
    }
  } catch {}

  // Yerel JSON loglarından da eksik kalanları birleştir
  const localRows = readLocalAuditLogs().filter((l) => {
    const lk = normalizeAuditKey(l.orderId);
    return (normA && lk === normA) || (normB && lk === normB);
  });

  for (const lr of localRows) {
    const secKey = `local:${lr.action}:${lr.createdAt.slice(0, 16)}`;
    if (!Array.from(seenKeys).some((k) => k.includes(lr.action) && events.some((e) => Math.abs(new Date(e.createdAt).getTime() - new Date(lr.createdAt).getTime()) < 5000))) {
      pushUnique(lr, secKey);
    }
  }

  // İlgili Faturalar, İrsaliyeler ve Kargo Kuyruk Olayları
  try {
    const [invoices, despatches, failedCargos] = await Promise.all([
      withTimeout(
        prisma.invoice.findMany({
          where: { orderId: { in: candidates }, isDeleted: false },
          orderBy: { date: "desc" },
        }),
        2000,
        [] as any[]
      ),
      withTimeout(
        prisma.despatchAdvice.findMany({
          where: { orderId: { in: candidates } },
          orderBy: { createdAt: "desc" },
        }),
        2000,
        [] as any[]
      ),
      withTimeout(
        prisma.failedCargoRequest.findMany({
          where: { orderId: { in: candidates } },
          orderBy: { createdAt: "desc" },
        }),
        2000,
        [] as any[]
      ),
    ]);

    for (const inv of invoices) {
      pushUnique(
        {
          id: `inv-${inv.id}`,
          orderId: inv.orderId || rawOrderId,
          action: inv.type === "IADE" ? "ALACAK_DEKONTU_OLUSTURULDU" : "FATURA_OLUSTURULDU",
          actorName: "Muhasebe / ERP",
          note: `Belge No: ${inv.id.slice(-8).toUpperCase()} • Tutar: ₺${Number(inv.totalAmount || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}`,
          createdAt: inv.date ? new Date(inv.date).toISOString() : new Date().toISOString(),
          source: "INVOICE",
        },
        `inv-${inv.id}`
      );
    }

    for (const desp of despatches) {
      pushUnique(
        {
          id: `desp-${desp.id}`,
          orderId: desp.orderId || rawOrderId,
          action: "IRSALIYE_KESILDI",
          actorName: "Depo / Sevkiyat",
          note: `İrsaliye: ${desp.despatchNo} • Durum: ${desp.status}`,
          createdAt: desp.createdAt ? new Date(desp.createdAt).toISOString() : new Date().toISOString(),
          source: "DESPATCH",
        },
        `desp-${desp.id}`
      );
    }

    for (const fc of failedCargos) {
      pushUnique(
        {
          id: `fc-${fc.id}`,
          orderId: fc.orderId,
          action: "KARGO_API_KUYRUK",
          actorName: "Kargo Entegrasyonu",
          note: `${fc.carrierName}: ${fc.errorMessage || "Yeniden deneme kuyruğunda"}`,
          createdAt: fc.createdAt ? new Date(fc.createdAt).toISOString() : new Date().toISOString(),
          source: "CARGO_QUEUE",
        },
        `fc-${fc.id}`
      );
    }
  } catch {}

  events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return events;
}
