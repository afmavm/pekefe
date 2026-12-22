import fs from "fs";
import path from "path";
import { prisma, withTimeout } from "@/lib/prisma";
import {
  isMeaningfulAddress,
  isMeaningfulPhone,
  pickBestAddress,
  pickBestName,
  pickBestPhone,
} from "@/lib/order-address";

const PENDING_PAYTR_PATH = path.join(process.cwd(), "data", "paytr_pending_orders.json");

export function normalizeOrderLookupKey(raw: unknown): string {
  return String(raw || "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
}

export function readPendingPaytrOrdersMap(): Map<string, any> {
  const m = new Map<string, any>();
  try {
    if (!fs.existsSync(PENDING_PAYTR_PATH)) return m;
    const list = JSON.parse(fs.readFileSync(PENDING_PAYTR_PATH, "utf-8"));
    if (!Array.isArray(list)) return m;
    for (const item of list) {
      const candidateKeys: string[] = [];
      for (const rawKey of [item?.orderId, item?.merchantOid]) {
        if (!rawKey) continue;
        const s = String(rawKey).trim();
        candidateKeys.push(s);
        if (s.includes("T")) {
          candidateKeys.push(s.split("T")[0]);
        }
      }
      for (const k of candidateKeys) {
        const norm = normalizeOrderLookupKey(k);
        if (norm && !m.has(norm)) {
          m.set(norm, item);
        }
      }
    }
  } catch {}
  return m;
}

export function findPendingPaytrMatch(
  pendingMap: Map<string, any>,
  ...keys: Array<unknown>
): any | null {
  for (const raw of keys) {
    if (!raw) continue;
    const s = String(raw).trim();
    const norm = normalizeOrderLookupKey(s);
    if (norm && pendingMap.has(norm)) {
      return pendingMap.get(norm);
    }
    if (s.includes("T")) {
      const stripped = normalizeOrderLookupKey(s.split("T")[0]);
      if (stripped && pendingMap.has(stripped)) {
        return pendingMap.get(stripped);
      }
    }
    if (norm.length >= 6) {
      const suffix = norm.slice(-6);
      for (const [mapKey, val] of pendingMap.entries()) {
        if (mapKey.endsWith(suffix)) {
          return val;
        }
      }
    }
  }
  return null;
}

function isSharedSystemEmail(email?: string | null): boolean {
  const clean = String(email || "").trim().toLowerCase();
  return !clean || !clean.includes("@") || clean === "guest@nexab2b.com" || clean === "info@pekefe.com";
}

export async function lookupUserSavedAddressByEmail(email?: string | null): Promise<string> {
  if (isSharedSystemEmail(email)) return "";
  try {
    const user = await withTimeout<any>(
      prisma.user.findUnique({
        where: { email: String(email).trim() },
        include: {
          addresses: {
            orderBy: { isDefault: "desc" },
            take: 1,
          },
        },
      }),
      1500,
      null
    );
    const saved = user?.addresses?.[0];
    if (!saved) return "";
    const formatted = `${saved.fullAddress || ""}${saved.district ? `, ${saved.district}` : ""}${saved.city ? ` / ${saved.city}` : ""}`.trim();
    return pickBestAddress(formatted);
  } catch {
    return "";
  }
}

export async function resolveAndSyncCurrentAccount(params: {
  accountId?: string | null;
  email?: string | null;
  name?: string | null;
  phone?: string | null;
  address?: string | null;
  allowCreate?: boolean;
}): Promise<any | null> {
  const cleanEmail = !isSharedSystemEmail(params.email) ? String(params.email).trim() : null;
  const bestName = pickBestName(params.name);
  const bestPhone = pickBestPhone(params.phone);
  let bestAddress = pickBestAddress(params.address);

  if (!bestAddress && cleanEmail) {
    bestAddress = await lookupUserSavedAddressByEmail(cleanEmail);
  }

  let account: any = null;
  if (params.accountId) {
    account = await withTimeout<any>(
      prisma.currentAccount.findUnique({ where: { id: params.accountId } }),
      1800,
      null
    );
  }
  if (!account && cleanEmail) {
    account = await withTimeout<any>(
      prisma.currentAccount.findFirst({ where: { email: cleanEmail } }),
      1800,
      null
    );
  }

  if (account) {
    const patch: Record<string, any> = {};
    if (bestAddress && (!isMeaningfulAddress(account.address) || account.address !== bestAddress)) {
      patch.address = bestAddress;
    }
    if (bestPhone && (!isMeaningfulPhone(account.phone) || account.phone !== bestPhone)) {
      patch.phone = bestPhone;
    }
    if (bestName && !pickBestName(account.name)) {
      patch.name = bestName;
    }

    if (Object.keys(patch).length > 0) {
      const updated = await withTimeout<any>(
        prisma.currentAccount.update({
          where: { id: account.id },
          data: patch,
        }),
        1800,
        null
      );
      if (updated) return updated;
      return { ...account, ...patch };
    }
    return account;
  }

  if (params.allowCreate === false) {
    return null;
  }

  let resolvedCariTipi = "INDIVIDUAL";
  let resolvedType = "B2C";
  if (cleanEmail) {
    const dbUser = await withTimeout<any>(
      prisma.user.findUnique({ where: { email: cleanEmail } }),
      1500,
      null
    );
    if (dbUser && (dbUser.customer_type === "b2b" || dbUser.role === "DEALER")) {
      resolvedCariTipi = "CORPORATE";
      resolvedType = "B2B";
    }
  }

  return await withTimeout<any>(
    prisma.currentAccount.create({
      data: {
        name: bestName || "PayTR Müşterisi",
        email: cleanEmail,
        phone: bestPhone || null,
        address: bestAddress || null,
        type: resolvedType,
        cariTipi: resolvedCariTipi,
      },
    }),
    2000,
    null
  );
}
