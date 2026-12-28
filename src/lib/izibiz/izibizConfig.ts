import fs from "fs";
import path from "path";

export type IzibizEnvironment = "test" | "live";
export type EfaturaActiveProvider = "auto" | "izibiz" | "nes";

export interface IzibizIntegrationSettings {
  environment: IzibizEnvironment;
  portalUrl: string;
  baseUrl: string;
  soapBaseUrl: string;
  vkn: string;
  aliasGb: string;
  aliasPk: string;
  username: string;
  password: string;
  accessToken: string;
  efaturaPrefix: string;
  earsivPrefix: string;
  earsivInternetPrefix: string;
  edespatchPrefix: string;
  emmPrefix: string;
  esmmPrefix: string;
  xsltName: string;
  assignNumber: boolean;
  isDirectSend: boolean;
  autoIssueOnPaid: boolean;
  mailFlag: boolean;
  onBehalfCustomer: string;
  onBehalfChannel: string;
  applicationName: string;
  channelName: string;
  updatedAt?: string;
}

const IZIBIZ_SETTINGS_PATH = path.join(process.cwd(), "data", "izibiz_settings.json");
const EFATURA_PROVIDER_PATH = path.join(process.cwd(), "data", "efatura_provider.json");

export const IZIBIZ_TEST_PORTAL_URL = "https://portaltest.izibiz.com.tr";
export const IZIBIZ_TEST_BASE_URL = "https://apitest.izibiz.com.tr";
export const IZIBIZ_TEST_SOAP_BASE_URL = "https://efaturatest.izibiz.com.tr";
export const IZIBIZ_TEST_VKN = "4840847211";
export const IZIBIZ_TEST_ALIAS_GB = "urn:mail:defaultgb@izibiz.com.tr";
export const IZIBIZ_TEST_ALIAS_PK = "urn:mail:defaultpk@izibiz.com.tr";

export const IZIBIZ_LIVE_PORTAL_URL = "https://portal.izibiz.com.tr";
export const IZIBIZ_LIVE_BASE_URL = "https://api.izibiz.com.tr";
export const IZIBIZ_LIVE_SOAP_BASE_URL = "https://efatura.izibiz.com.tr";

const DEFAULT_IZIBIZ_SETTINGS: IzibizIntegrationSettings = {
  environment: "test",
  portalUrl: IZIBIZ_TEST_PORTAL_URL,
  baseUrl: IZIBIZ_TEST_BASE_URL,
  soapBaseUrl: IZIBIZ_TEST_SOAP_BASE_URL,
  vkn: IZIBIZ_TEST_VKN,
  aliasGb: IZIBIZ_TEST_ALIAS_GB,
  aliasPk: IZIBIZ_TEST_ALIAS_PK,
  username: "",
  password: "",
  accessToken: "",
  efaturaPrefix: "GIB",
  earsivPrefix: "EAR",
  earsivInternetPrefix: "INT",
  edespatchPrefix: "IRS",
  emmPrefix: "EMM",
  esmmPrefix: "SMM",
  xsltName: "DEFAULT",
  assignNumber: true,
  isDirectSend: false,
  autoIssueOnPaid: false,
  mailFlag: true,
  onBehalfCustomer: "",
  onBehalfChannel: "",
  applicationName: "PEKEFE_ERP",
  channelName: "PEKEFE_WEB",
};

function readFileSettings(): Partial<IzibizIntegrationSettings> {
  try {
    if (!fs.existsSync(IZIBIZ_SETTINGS_PATH)) return {};
    const raw = fs.readFileSync(IZIBIZ_SETTINGS_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function getIzibizSettings(): IzibizIntegrationSettings {
  const fileCfg = readFileSettings();

  const envModeRaw = (process.env.IZIBIZ_ENV || "").toLowerCase();
  const envMode: IzibizEnvironment | undefined =
    envModeRaw === "live" || envModeRaw === "production"
      ? "live"
      : envModeRaw === "test"
        ? "test"
        : undefined;

  const environment = fileCfg.environment || envMode || DEFAULT_IZIBIZ_SETTINGS.environment;
  const rawPortalUrl = (fileCfg.portalUrl ?? process.env.IZIBIZ_PORTAL_URL ?? "").trim();
  const portalUrl =
    rawPortalUrl || (environment === "test" ? IZIBIZ_TEST_PORTAL_URL : IZIBIZ_LIVE_PORTAL_URL);
  const rawBaseUrl = (fileCfg.baseUrl ?? process.env.IZIBIZ_BASE_URL ?? "").trim();
  const baseUrl =
    rawBaseUrl || (environment === "test" ? IZIBIZ_TEST_BASE_URL : IZIBIZ_LIVE_BASE_URL);
  const rawSoapUrl = (fileCfg.soapBaseUrl ?? process.env.IZIBIZ_SOAP_BASE_URL ?? "").trim();
  const soapBaseUrl =
    rawSoapUrl || (environment === "test" ? IZIBIZ_TEST_SOAP_BASE_URL : IZIBIZ_LIVE_SOAP_BASE_URL);
  const vkn = (fileCfg.vkn ?? process.env.IZIBIZ_VKN ?? (environment === "test" ? IZIBIZ_TEST_VKN : "")).replace(/\D/g, "");
  const aliasGb = (fileCfg.aliasGb ?? process.env.IZIBIZ_ALIAS_GB ?? (environment === "test" ? IZIBIZ_TEST_ALIAS_GB : "")).trim();
  const aliasPk = (fileCfg.aliasPk ?? process.env.IZIBIZ_ALIAS_PK ?? (environment === "test" ? IZIBIZ_TEST_ALIAS_PK : "")).trim();

  return {
    environment,
    portalUrl: portalUrl.replace(/\/+$/, ""),
    baseUrl: baseUrl.replace(/\/+$/, ""),
    soapBaseUrl: soapBaseUrl.replace(/\/+$/, ""),
    vkn,
    aliasGb,
    aliasPk,
    username: (fileCfg.username ?? process.env.IZIBIZ_USERNAME ?? "").trim(),
    password: (fileCfg.password ?? process.env.IZIBIZ_PASSWORD ?? "").trim(),
    accessToken: (fileCfg.accessToken ?? process.env.IZIBIZ_ACCESS_TOKEN ?? "").trim(),
    efaturaPrefix: (
      fileCfg.efaturaPrefix ||
      process.env.IZIBIZ_EFATURA_PREFIX ||
      DEFAULT_IZIBIZ_SETTINGS.efaturaPrefix
    )
      .replace(/[^A-Z0-9]/gi, "")
      .slice(0, 3)
      .toUpperCase() || "GIB",
    earsivPrefix: (
      fileCfg.earsivPrefix ||
      process.env.IZIBIZ_EARSIV_PREFIX ||
      DEFAULT_IZIBIZ_SETTINGS.earsivPrefix
    )
      .replace(/[^A-Z0-9]/gi, "")
      .slice(0, 3)
      .toUpperCase() || "EAR",
    earsivInternetPrefix: (
      fileCfg.earsivInternetPrefix ||
      process.env.IZIBIZ_EARSIV_INTERNET_PREFIX ||
      DEFAULT_IZIBIZ_SETTINGS.earsivInternetPrefix
    )
      .replace(/[^A-Z0-9]/gi, "")
      .slice(0, 3)
      .toUpperCase() || "INT",
    edespatchPrefix: (
      fileCfg.edespatchPrefix ||
      process.env.IZIBIZ_EDESPATCH_PREFIX ||
      DEFAULT_IZIBIZ_SETTINGS.edespatchPrefix
    )
      .replace(/[^A-Z0-9]/gi, "")
      .slice(0, 3)
      .toUpperCase() || "IRS",
    emmPrefix: (
      fileCfg.emmPrefix ||
      process.env.IZIBIZ_EMM_PREFIX ||
      DEFAULT_IZIBIZ_SETTINGS.emmPrefix
    )
      .replace(/[^A-Z0-9]/gi, "")
      .slice(0, 3)
      .toUpperCase() || "EMM",
    esmmPrefix: (
      fileCfg.esmmPrefix ||
      process.env.IZIBIZ_ESMM_PREFIX ||
      DEFAULT_IZIBIZ_SETTINGS.esmmPrefix
    )
      .replace(/[^A-Z0-9]/gi, "")
      .slice(0, 3)
      .toUpperCase() || "SMM",
    xsltName: (fileCfg.xsltName || process.env.IZIBIZ_XSLT_NAME || DEFAULT_IZIBIZ_SETTINGS.xsltName).trim(),
    assignNumber:
      typeof fileCfg.assignNumber === "boolean"
        ? fileCfg.assignNumber
        : process.env.IZIBIZ_ASSIGN_NUMBER
          ? process.env.IZIBIZ_ASSIGN_NUMBER !== "false"
          : true,
    isDirectSend:
      typeof fileCfg.isDirectSend === "boolean"
        ? fileCfg.isDirectSend
        : process.env.IZIBIZ_DIRECT_SEND === "true",
    autoIssueOnPaid:
      typeof fileCfg.autoIssueOnPaid === "boolean"
        ? fileCfg.autoIssueOnPaid
        : process.env.IZIBIZ_AUTO_INVOICE_ON_PAID === "true",
    mailFlag:
      typeof fileCfg.mailFlag === "boolean"
        ? fileCfg.mailFlag
        : process.env.IZIBIZ_MAIL_FLAG
          ? process.env.IZIBIZ_MAIL_FLAG !== "false"
          : true,
    onBehalfCustomer: (fileCfg.onBehalfCustomer || process.env.IZIBIZ_ON_BEHALF_CUSTOMER || "").trim(),
    onBehalfChannel: (fileCfg.onBehalfChannel || process.env.IZIBIZ_ON_BEHALF_CHANNEL || "").trim(),
    applicationName: (fileCfg.applicationName || process.env.IZIBIZ_APP_NAME || DEFAULT_IZIBIZ_SETTINGS.applicationName).trim(),
    channelName: (fileCfg.channelName || process.env.IZIBIZ_CHANNEL_NAME || DEFAULT_IZIBIZ_SETTINGS.channelName).trim(),
    updatedAt: fileCfg.updatedAt,
  };
}

export function saveIzibizSettings(
  updates: Partial<IzibizIntegrationSettings>
): IzibizIntegrationSettings {
  const current = getIzibizSettings();
  const nextEnv: IzibizEnvironment =
    updates.environment === "live"
      ? "live"
      : updates.environment === "test"
        ? "test"
        : current.environment;

  let nextPortalUrl =
    updates.portalUrl !== undefined ? String(updates.portalUrl).trim().replace(/\/+$/, "") : current.portalUrl;
  if (!nextPortalUrl) {
    nextPortalUrl = nextEnv === "test" ? IZIBIZ_TEST_PORTAL_URL : IZIBIZ_LIVE_PORTAL_URL;
  }

  let nextBaseUrl =
    updates.baseUrl !== undefined ? String(updates.baseUrl).trim().replace(/\/+$/, "") : current.baseUrl;
  if (!nextBaseUrl) {
    nextBaseUrl = nextEnv === "test" ? IZIBIZ_TEST_BASE_URL : IZIBIZ_LIVE_BASE_URL;
  }

  let nextSoapBaseUrl =
    updates.soapBaseUrl !== undefined
      ? String(updates.soapBaseUrl).trim().replace(/\/+$/, "")
      : current.soapBaseUrl;
  if (!nextSoapBaseUrl) {
    nextSoapBaseUrl = nextEnv === "test" ? IZIBIZ_TEST_SOAP_BASE_URL : IZIBIZ_LIVE_SOAP_BASE_URL;
  }

  const nextVkn =
    updates.vkn !== undefined
      ? String(updates.vkn).replace(/\D/g, "")
      : current.vkn || (nextEnv === "test" ? IZIBIZ_TEST_VKN : "");

  const nextAliasGb =
    updates.aliasGb !== undefined
      ? String(updates.aliasGb).trim()
      : current.aliasGb || (nextEnv === "test" ? IZIBIZ_TEST_ALIAS_GB : "");

  const nextAliasPk =
    updates.aliasPk !== undefined
      ? String(updates.aliasPk).trim()
      : current.aliasPk || (nextEnv === "test" ? IZIBIZ_TEST_ALIAS_PK : "");

  const nextEarsivInternetPrefix = (
    updates.earsivInternetPrefix !== undefined
      ? String(updates.earsivInternetPrefix)
      : current.earsivInternetPrefix
  )
    .replace(/[^A-Z0-9]/gi, "")
    .slice(0, 3)
    .toUpperCase() || "INT";

  const next: IzibizIntegrationSettings = {
    ...current,
    ...updates,
    environment: nextEnv,
    portalUrl: nextPortalUrl,
    baseUrl: nextBaseUrl,
    soapBaseUrl: nextSoapBaseUrl,
    vkn: nextVkn,
    aliasGb: nextAliasGb,
    aliasPk: nextAliasPk,
    earsivInternetPrefix: nextEarsivInternetPrefix,
    username:
      updates.username !== undefined ? String(updates.username).trim() : current.username,
    password:
      updates.password !== undefined && !String(updates.password).includes("••••")
        ? String(updates.password).trim()
        : current.password,
    accessToken:
      updates.accessToken !== undefined && !String(updates.accessToken).includes("••••")
        ? String(updates.accessToken).trim()
        : current.accessToken,
    applicationName:
      updates.applicationName !== undefined
        ? String(updates.applicationName).trim() || DEFAULT_IZIBIZ_SETTINGS.applicationName
        : current.applicationName,
    channelName:
      updates.channelName !== undefined
        ? String(updates.channelName).trim() || DEFAULT_IZIBIZ_SETTINGS.channelName
        : current.channelName,
    updatedAt: new Date().toISOString(),
  };

  try {
    const dir = path.dirname(IZIBIZ_SETTINGS_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(IZIBIZ_SETTINGS_PATH, JSON.stringify(next, null, 2), "utf-8");
  } catch (err) {
    console.warn("[IZIBIZ CONFIG SAVE WARN]:", err);
  }

  process.env.IZIBIZ_ENV = next.environment;
  process.env.IZIBIZ_PORTAL_URL = next.portalUrl;
  process.env.IZIBIZ_BASE_URL = next.baseUrl;
  process.env.IZIBIZ_SOAP_BASE_URL = next.soapBaseUrl;
  process.env.IZIBIZ_VKN = next.vkn;
  process.env.IZIBIZ_ALIAS_GB = next.aliasGb;
  process.env.IZIBIZ_ALIAS_PK = next.aliasPk;
  process.env.IZIBIZ_USERNAME = next.username;
  process.env.IZIBIZ_PASSWORD = next.password;
  process.env.IZIBIZ_ACCESS_TOKEN = next.accessToken;
  process.env.IZIBIZ_EFATURA_PREFIX = next.efaturaPrefix;
  process.env.IZIBIZ_EARSIV_PREFIX = next.earsivPrefix;
  process.env.IZIBIZ_EARSIV_INTERNET_PREFIX = next.earsivInternetPrefix;
  process.env.IZIBIZ_EDESPATCH_PREFIX = next.edespatchPrefix;
  process.env.IZIBIZ_EMM_PREFIX = next.emmPrefix;
  process.env.IZIBIZ_ESMM_PREFIX = next.esmmPrefix;
  process.env.IZIBIZ_XSLT_NAME = next.xsltName;
  process.env.IZIBIZ_ASSIGN_NUMBER = String(next.assignNumber);
  process.env.IZIBIZ_DIRECT_SEND = String(next.isDirectSend);
  process.env.IZIBIZ_AUTO_INVOICE_ON_PAID = String(next.autoIssueOnPaid);
  process.env.IZIBIZ_MAIL_FLAG = String(next.mailFlag);
  process.env.IZIBIZ_APP_NAME = next.applicationName;
  process.env.IZIBIZ_CHANNEL_NAME = next.channelName;

  return next;
}

export function getIzibizPortalUrl(env?: IzibizEnvironment, customPortalUrl?: string): string {
  const cfg = getIzibizSettings();
  const mode = env || cfg.environment;
  const candidate = (customPortalUrl !== undefined ? customPortalUrl : cfg.portalUrl).trim().replace(/\/+$/, "");
  if (candidate) return candidate;
  if (mode === "test") return IZIBIZ_TEST_PORTAL_URL;
  return "https://portal.izibiz.com.tr";
}

export function getIzibizBaseUrl(env?: IzibizEnvironment, customBaseUrl?: string): string {
  const cfg = getIzibizSettings();
  const mode = env || cfg.environment;
  const candidate = (customBaseUrl !== undefined ? customBaseUrl : cfg.baseUrl).trim().replace(/\/+$/, "");
  if (candidate) return candidate;
  if (mode === "test") return IZIBIZ_TEST_BASE_URL;
  return "";
}

export function getIzibizSoapBaseUrl(env?: IzibizEnvironment, customSoapUrl?: string): string {
  const cfg = getIzibizSettings();
  const mode = env || cfg.environment;
  const candidate = (customSoapUrl !== undefined ? customSoapUrl : cfg.soapBaseUrl).trim().replace(/\/+$/, "");
  if (candidate) return candidate;
  if (mode === "test") return IZIBIZ_TEST_SOAP_BASE_URL;
  return "";
}

export function isIzibizConfigured(): boolean {
  const cfg = getIzibizSettings();
  const hasUrl = Boolean(getIzibizBaseUrl(cfg.environment, cfg.baseUrl));
  const hasAuth = Boolean((cfg.username && cfg.password) || cfg.accessToken);
  return hasUrl && hasAuth;
}

export function maskIzibizSecret(secret?: string): string {
  const s = String(secret || "").trim();
  if (!s) return "";
  if (s.length <= 8) return "••••••••";
  return `${s.slice(0, 4)}••••••••${s.slice(-4)}`;
}

export function getConfiguredEfaturaProvider(): EfaturaActiveProvider {
  const envPref = (process.env.EFATURA_ACTIVE_PROVIDER || "").trim().toLowerCase();
  if (envPref === "izibiz" || envPref === "nes" || envPref === "auto") {
    return envPref;
  }
  try {
    if (fs.existsSync(EFATURA_PROVIDER_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(EFATURA_PROVIDER_PATH, "utf-8"));
      const p = String(parsed?.provider || "").toLowerCase();
      if (p === "izibiz" || p === "nes" || p === "auto") {
        return p;
      }
    }
  } catch {}
  return "auto";
}

export function saveConfiguredEfaturaProvider(provider: EfaturaActiveProvider): EfaturaActiveProvider {
  const normalized: EfaturaActiveProvider =
    provider === "izibiz" || provider === "nes" ? provider : "auto";
  try {
    const dir = path.dirname(EFATURA_PROVIDER_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      EFATURA_PROVIDER_PATH,
      JSON.stringify({ provider: normalized, updatedAt: new Date().toISOString() }, null, 2),
      "utf-8"
    );
  } catch (err) {
    console.warn("[EFATURA PROVIDER SAVE WARN]:", err);
  }
  process.env.EFATURA_ACTIVE_PROVIDER = normalized;
  return normalized;
}
