import fs from "fs";
import path from "path";

const LOG_PATH = path.join(process.cwd(), "data", "indexnow_logs.json");
const BASE_URL = "https://www.pekefe.com";
const HOST = "www.pekefe.com";
const DEBOUNCE_MS = 5 * 60 * 1000; // 5 dakika debounce

export interface IndexNowLogEntry {
  id: string;
  urls: string[];
  action: string;
  status: "success" | "skipped" | "error";
  responseCode: number;
  message?: string;
  createdAt: string;
}

const recentSubmissionMap = new Map<string, number>();

export function getIndexNowKey(): string {
  return String(process.env.INDEXNOW_API_KEY || "").trim();
}

export function isIndexNowConfigured(): boolean {
  const key = getIndexNowKey();
  return key.length >= 8 && /^[a-zA-Z0-9-]+$/.test(key);
}

export function readIndexNowLogs(): IndexNowLogEntry[] {
  try {
    if (!fs.existsSync(LOG_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(LOG_PATH, "utf-8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendIndexNowLog(entry: IndexNowLogEntry) {
  try {
    const dir = path.dirname(LOG_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const logs = readIndexNowLogs();
    logs.unshift(entry);
    fs.writeFileSync(LOG_PATH, JSON.stringify(logs.slice(0, 200), null, 2), "utf-8");
  } catch (err) {
    console.warn("[INDEXNOW LOG WRITE WARN]:", err);
  }
}

function normalizeUrl(raw: string): string | null {
  const s = String(raw || "").trim();
  if (!s) return null;
  if (s.startsWith("/")) return `${BASE_URL}${s}`;
  if (s.startsWith(BASE_URL)) return s;
  return null;
}

export async function submitIndexNowUrls(
  rawUrls: string[],
  action: string = "manual",
  options: { bypassDebounce?: boolean } = {}
): Promise<{
  ok: boolean;
  submittedCount: number;
  skippedCount: number;
  responseCode: number;
  message: string;
}> {
  const key = getIndexNowKey();
  if (!isIndexNowConfigured()) {
    return {
      ok: false,
      submittedCount: 0,
      skippedCount: rawUrls.length,
      responseCode: 0,
      message: "INDEXNOW_API_KEY ortam değişkeni tanımlı değil (.env dosyasına ekleyin).",
    };
  }

  const now = Date.now();
  const uniqueUrls = Array.from(
    new Set(rawUrls.map(normalizeUrl).filter((u): u is string => Boolean(u)))
  );

  const toSubmit: string[] = [];
  let skippedCount = 0;

  for (const url of uniqueUrls) {
    const lastSent = recentSubmissionMap.get(url) || 0;
    if (!options.bypassDebounce && now - lastSent < DEBOUNCE_MS) {
      skippedCount++;
      continue;
    }
    toSubmit.push(url);
  }

  if (toSubmit.length === 0) {
    return {
      ok: true,
      submittedCount: 0,
      skippedCount,
      responseCode: 204,
      message: "Gönderilecek yeni URL yok (son 5 dakika içinde zaten bildirildi).",
    };
  }

  // IndexNow API tek istekte en fazla 10.000 URL kabul eder
  const batch = toSubmit.slice(0, 10000);

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: HOST,
        key,
        keyLocation: `${BASE_URL}/indexnow-key.txt`,
        urlList: batch,
      }),
    });

    const isSuccess = res.status === 200 || res.status === 202;
    if (isSuccess) {
      for (const u of batch) recentSubmissionMap.set(u, now);
    }

    const msg = isSuccess
      ? `${batch.length} URL Bing/IndexNow servisine başarıyla bildirildi.`
      : `IndexNow API yanıt kodu: ${res.status}`;

    appendIndexNowLog({
      id: `idx-${now}-${Math.random().toString(36).slice(2, 7)}`,
      urls: batch.slice(0, 25),
      action,
      status: isSuccess ? "success" : "error",
      responseCode: res.status,
      message: msg,
      createdAt: new Date().toISOString(),
    });

    return {
      ok: isSuccess,
      submittedCount: isSuccess ? batch.length : 0,
      skippedCount,
      responseCode: res.status,
      message: msg,
    };
  } catch (err: any) {
    const msg = err?.message || "IndexNow bağlantı hatası";
    appendIndexNowLog({
      id: `idx-${now}-${Math.random().toString(36).slice(2, 7)}`,
      urls: batch.slice(0, 25),
      action,
      status: "error",
      responseCode: 0,
      message: msg,
      createdAt: new Date().toISOString(),
    });
    return {
      ok: false,
      submittedCount: 0,
      skippedCount,
      responseCode: 0,
      message: msg,
    };
  }
}
