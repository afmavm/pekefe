import fs from "fs";
import path from "path";
import { WhatsAppNotificationService } from "./whatsapp-service";

export interface WhatsAppOptOutEntry {
  phone: string; // normalized digits e.g. 905374408570
  reason: string;
  createdAt: string;
}

export interface WhatsAppBroadcastLog {
  id: string;
  templateName: string;
  languageCode: string;
  requestedCount: number;
  sentCount: number;
  skippedOptOutCount: number;
  failedCount: number;
  createdAt: string;
}

interface WhatsAppBroadcastStore {
  optOuts: WhatsAppOptOutEntry[];
  logs: WhatsAppBroadcastLog[];
}

const STORE_PATH = path.join(process.cwd(), "data", "whatsapp_broadcast.json");

function readStore(): WhatsAppBroadcastStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { optOuts: [], logs: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      optOuts: Array.isArray(parsed?.optOuts) ? parsed.optOuts : [],
      logs: Array.isArray(parsed?.logs) ? parsed.logs : [],
    };
  } catch {
    return { optOuts: [], logs: [] };
  }
}

function writeStore(store: WhatsAppBroadcastStore): void {
  const dir = path.dirname(STORE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

export function isWhatsAppOptOutCommand(rawText: string): boolean {
  const upper = String(rawText || "")
    .toLocaleUpperCase("tr-TR")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!upper) return false;
  return /^(?:İPTAL|IPTAL|DURDUR|STOP|UNSUBSCRIBE|ÇIKIŞ|CIKIS)$/.test(upper) ||
    /(?:DUYURU|MESAJ|KAMPANYA|REKLAM)\s*(?:İSTEMİYORUM|ISTEMIYORUM|ALMAK İSTEMİYORUM|ALMAK ISTEMIYORUM)/i.test(upper);
}

export function getWhatsAppOptOuts(): WhatsAppOptOutEntry[] {
  return readStore().optOuts;
}

export function getWhatsAppOptOutSet(): Set<string> {
  return new Set(readStore().optOuts.map((o) => o.phone));
}

export function addWhatsAppOptOut(phone: string, reason = "Müşteri talebi"): boolean {
  const digits = WhatsAppNotificationService.normalizeWhatsAppDigits(phone);
  if (!digits) return false;

  const store = readStore();
  if (store.optOuts.some((o) => o.phone === digits)) {
    return false;
  }
  store.optOuts.unshift({
    phone: digits,
    reason: reason.slice(0, 140),
    createdAt: new Date().toISOString(),
  });
  writeStore(store);
  return true;
}

export function removeWhatsAppOptOut(phone: string): boolean {
  const digits = WhatsAppNotificationService.normalizeWhatsAppDigits(phone);
  if (!digits) return false;

  const store = readStore();
  const next = store.optOuts.filter((o) => o.phone !== digits);
  if (next.length === store.optOuts.length) return false;
  store.optOuts = next;
  writeStore(store);
  return true;
}

export function getWhatsAppBroadcastLogs(): WhatsAppBroadcastLog[] {
  return readStore().logs;
}

export function appendWhatsAppBroadcastLog(entry: Omit<WhatsAppBroadcastLog, "id" | "createdAt">): WhatsAppBroadcastLog {
  const store = readStore();
  const full: WhatsAppBroadcastLog = {
    ...entry,
    id: `wa-bc-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  store.logs.unshift(full);
  store.logs = store.logs.slice(0, 30);
  writeStore(store);
  return full;
}
