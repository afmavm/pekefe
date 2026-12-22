import fs from "fs";
import path from "path";

export type NesEnvironment = "test" | "live";

export interface NesIntegrationSettings {
  apiKey: string;
  environment: NesEnvironment;
  senderAlias: string;
  despatchSenderAlias: string;
  branchCode: string;
  sourceApp: string;
  isDirectSend: boolean;
  autoIssueOnPaid: boolean;
  autoSendCustomerEmail: boolean;
  efaturaTemplate: string;
  earsivTemplate: string;
  edespatchTemplate: string;
  updatedAt?: string;
}

const NES_SETTINGS_PATH = path.join(process.cwd(), "data", "nes_settings.json");

const DEFAULT_NES_SETTINGS: NesIntegrationSettings = {
  apiKey: "",
  environment: "test",
  senderAlias: "",
  despatchSenderAlias: "",
  branchCode: "",
  sourceApp: "PEKEFE-ERP",
  isDirectSend: false, // Test ortamında güvenli başlangıç: taslak ya da ayarlandığında doğrudan gönderim
  autoIssueOnPaid: false, // API anahtarı girilip yönetici aktif edene kadar güvenli varsayılan
  autoSendCustomerEmail: true,
  efaturaTemplate: "",
  earsivTemplate: "",
  edespatchTemplate: "",
};

function readFileSettings(): Partial<NesIntegrationSettings> {
  try {
    if (!fs.existsSync(NES_SETTINGS_PATH)) return {};
    const raw = fs.readFileSync(NES_SETTINGS_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function getNesSettings(): NesIntegrationSettings {
  const fileCfg = readFileSettings();

  const envApiKey = process.env.NES_API_KEY || "";
  const envModeRaw = (process.env.NES_ENV || "").toLowerCase();
  const envMode: NesEnvironment | undefined =
    envModeRaw === "live" || envModeRaw === "production"
      ? "live"
      : envModeRaw === "test"
        ? "test"
        : undefined;

  return {
    apiKey: (envApiKey || fileCfg.apiKey || DEFAULT_NES_SETTINGS.apiKey).trim(),
    environment: fileCfg.environment || envMode || DEFAULT_NES_SETTINGS.environment,
    senderAlias: (fileCfg.senderAlias || process.env.NES_SENDER_ALIAS || DEFAULT_NES_SETTINGS.senderAlias).trim(),
    despatchSenderAlias: (
      fileCfg.despatchSenderAlias ||
      process.env.NES_DESPATCH_SENDER_ALIAS ||
      fileCfg.senderAlias ||
      process.env.NES_SENDER_ALIAS ||
      ""
    ).trim(),
    branchCode: (fileCfg.branchCode || process.env.NES_BRANCH_CODE || "").trim(),
    sourceApp: (fileCfg.sourceApp || process.env.NES_SOURCE_APP || "PEKEFE-ERP").trim(),
    isDirectSend:
      typeof fileCfg.isDirectSend === "boolean"
        ? fileCfg.isDirectSend
        : process.env.NES_DIRECT_SEND === "true",
    autoIssueOnPaid:
      typeof fileCfg.autoIssueOnPaid === "boolean"
        ? fileCfg.autoIssueOnPaid
        : process.env.NES_AUTO_INVOICE_ON_PAID === "true",
    autoSendCustomerEmail:
      typeof fileCfg.autoSendCustomerEmail === "boolean"
        ? fileCfg.autoSendCustomerEmail
        : true,
    efaturaTemplate: (fileCfg.efaturaTemplate || "").trim(),
    earsivTemplate: (fileCfg.earsivTemplate || "").trim(),
    edespatchTemplate: (fileCfg.edespatchTemplate || "").trim(),
    updatedAt: fileCfg.updatedAt,
  };
}

export function saveNesSettings(
  updates: Partial<NesIntegrationSettings>
): NesIntegrationSettings {
  const current = getNesSettings();
  const next: NesIntegrationSettings = {
    ...current,
    ...updates,
    apiKey:
      updates.apiKey !== undefined && !updates.apiKey.includes("••••")
        ? updates.apiKey.trim()
        : current.apiKey,
    environment: updates.environment === "live" ? "live" : updates.environment === "test" ? "test" : current.environment,
    updatedAt: new Date().toISOString(),
  };

  try {
    const dir = path.dirname(NES_SETTINGS_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(NES_SETTINGS_PATH, JSON.stringify(next, null, 2), "utf-8");
  } catch (err) {
    console.warn("[NES CONFIG SAVE WARN]:", err);
  }

  // Çalışan süreçte process.env senkronu
  process.env.NES_API_KEY = next.apiKey;
  process.env.NES_ENV = next.environment;
  process.env.NES_SENDER_ALIAS = next.senderAlias;
  process.env.NES_DESPATCH_SENDER_ALIAS = next.despatchSenderAlias;
  process.env.NES_BRANCH_CODE = next.branchCode;
  process.env.NES_SOURCE_APP = next.sourceApp;
  process.env.NES_DIRECT_SEND = String(next.isDirectSend);
  process.env.NES_AUTO_INVOICE_ON_PAID = String(next.autoIssueOnPaid);

  return next;
}

export function getNesBaseUrl(env?: NesEnvironment): string {
  const mode = env || getNesSettings().environment;
  return mode === "live" ? "https://api.nes.com.tr" : "https://apitest.nes.com.tr";
}

export function isNesConfigured(): boolean {
  const cfg = getNesSettings();
  return Boolean(cfg.apiKey && cfg.apiKey.length >= 12);
}

export function maskNesApiKey(key?: string): string {
  const s = String(key || "").trim();
  if (!s) return "";
  if (s.length <= 10) return "••••••••";
  return `${s.slice(0, 6)}••••••••${s.slice(-4)}`;
}
