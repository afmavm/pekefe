import {
  getIzibizBaseUrl,
  getIzibizPortalUrl,
  getIzibizSettings,
  type IzibizEnvironment,
} from "./izibizConfig";

export type IzibizFormat = "html" | "pdf" | "ubl";
export type IzibizDirection = "inbox" | "outbox";
export type IzibizReadFlagType = "portal" | "erp";
export type IzibizReadStatus = "READ" | "UNREAD";
export type IzibizTariffType = "PREPAID" | "POSTPAID" | "PAYASYOUUSAGE" | "ELEDGERARCHIVE";

export interface IzibizTokenPayload {
  accessToken: string;
  validity?: string;
  customerType?: string;
  privileges?: string[];
}

export interface IzibizEnvelope<T = any> {
  data: T;
  error: any;
  warning?: any;
}

export class IzibizApiError extends Error {
  status: number;
  code?: string;
  details: any;

  constructor(message: string, status: number, details?: any, code?: string) {
    super(message);
    this.name = "IzibizApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface CachedTokenEntry {
  token: string;
  expiresAtMs: number;
  validity?: string;
  customerType?: string;
  privileges?: string[];
}

// Sunucu süreci içinde kullanıcı+ortam anahtarı bazında JWT önbelleği
const tokenCache = new Map<string, CachedTokenEntry>();

function parseValidityTimestampMs(validity?: string): number {
  if (!validity) return Date.now() + 55 * 60 * 1000;
  // İzibiz formatı örn: "2026-07-14 22:25:08"
  const iso = validity.includes("T") ? validity : validity.replace(" ", "T");
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : Date.now() + 55 * 60 * 1000;
}

function parseIzibizError(status: number, body: any): { message: string; code?: string } {
  if (!body) return { message: `İzibiz API hatası (HTTP ${status})` };
  if (typeof body === "string") return { message: `İzibiz API (${status}): ${body}` };

  const errObj = body.error && typeof body.error === "object" ? body.error : body;
  const code = errObj?.code !== undefined ? String(errObj.code) : body?.code !== undefined ? String(body.code) : undefined;
  const detail =
    errObj?.detail ||
    errObj?.message ||
    errObj?.description ||
    body?.detail ||
    body?.message ||
    (Array.isArray(body?.errors) ? body.errors.map((e: any) => e?.message || e?.detail || JSON.stringify(e)).join(" | ") : "");

  if (detail) {
    return {
      code,
      message: code ? `[${code}] ${detail}` : String(detail),
    };
  }
  return { code, message: `İzibiz API hatası (HTTP ${status})` };
}

function formatContentTypeForView(format: IzibizFormat): string {
  if (format === "pdf") return "application/pdf";
  if (format === "ubl") return "application/xml";
  return "text/html";
}

function buildQuery(params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return "";
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v) !== "") {
      qs.set(k, String(v));
    }
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export class IzibizClient {
  private envOverride?: IzibizEnvironment;
  private baseUrlOverride?: string;
  private usernameOverride?: string;
  private passwordOverride?: string;
  private tokenOverride?: string;

  constructor(opts?: {
    environment?: IzibizEnvironment;
    baseUrl?: string;
    username?: string;
    password?: string;
    accessToken?: string;
  }) {
    this.envOverride = opts?.environment;
    this.baseUrlOverride = opts?.baseUrl;
    this.usernameOverride = opts?.username;
    this.passwordOverride = opts?.password;
    this.tokenOverride = opts?.accessToken;
  }

  private getContext() {
    const cfg = getIzibizSettings();
    const environment = this.envOverride ?? cfg.environment;
    const baseUrl = getIzibizBaseUrl(environment, this.baseUrlOverride ?? cfg.baseUrl);
    if (!baseUrl) {
      throw new IzibizApiError(
        "İzibiz REST API Base URL tanımlı değil. Test ortamı için https://apitest.izibiz.com.tr kullanın veya Canlı API URL adresinizi ayarlardan girin.",
        400
      );
    }
    const username = (this.usernameOverride ?? cfg.username).trim();
    const password = (this.passwordOverride ?? cfg.password).trim();
    const accessToken = (this.tokenOverride ?? cfg.accessToken).trim();

    return { cfg, environment, baseUrl, username, password, accessToken };
  }

  private getCacheKey(): string {
    const { baseUrl, username, environment } = this.getContext();
    return `${environment}::${baseUrl}::${username || "token"}`;
  }

  // ─── 1. AUTHENTICATION REST API (/v1/auth/token) ──────────────────────────

  /**
   * POST /v1/auth/token — Kullanıcı adı ve şifre ile JWT Access Token alır (İzibiz Adım 1).
   */
  async getToken(creds?: { username?: string; password?: string }): Promise<IzibizTokenPayload> {
    return this.authenticate(creds);
  }

  /**
   * POST /v1/auth/token — Kullanıcı adı ve şifre ile JWT Access Token alır.
   */
  async authenticate(creds?: { username?: string; password?: string }): Promise<IzibizTokenPayload> {
    const ctx = this.getContext();
    const u = (creds?.username ?? ctx.username).trim();
    const p = (creds?.password ?? ctx.password).trim();
    if (!u || !p) {
      throw new IzibizApiError("İzibiz REST API kullanıcı adı ve şifresi zorunludur.", 401);
    }

    const res = await fetch(`${ctx.baseUrl}/v1/auth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: u, password: p }),
      signal: AbortSignal.timeout(20000),
    });

    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    if (!res.ok || parsed?.error) {
      const e = parseIzibizError(res.status, parsed);
      throw new IzibizApiError(e.message, res.status, parsed, e.code);
    }

    const data: IzibizTokenPayload = parsed?.data || parsed;
    if (!data?.accessToken) {
      throw new IzibizApiError("İzibiz /v1/auth/token yanıtında accessToken dönmedi.", res.status || 500, parsed);
    }

    tokenCache.set(this.getCacheKey(), {
      token: data.accessToken,
      expiresAtMs: parseValidityTimestampMs(data.validity),
      validity: data.validity,
      customerType: data.customerType,
      privileges: data.privileges,
    });

    return data;
  }

  /**
   * PUT /v1/auth/token — Mevcut Access Token süresini uzatır.
   */
  async refreshToken(existingToken?: string): Promise<IzibizTokenPayload> {
    const ctx = this.getContext();
    const token = existingToken || tokenCache.get(this.getCacheKey())?.token || ctx.accessToken;
    if (!token) {
      return this.authenticate();
    }

    const res = await fetch(`${ctx.baseUrl}/v1/auth/token`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(20000),
    });

    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    if (!res.ok || parsed?.error) {
      // Uzatma reddedildiyse ve kullanıcı adı/şifre varsa taze oturum aç
      if (ctx.username && ctx.password) {
        return this.authenticate();
      }
      const e = parseIzibizError(res.status, parsed);
      throw new IzibizApiError(e.message, res.status, parsed, e.code);
    }

    const data: IzibizTokenPayload = parsed?.data || parsed;
    if (data?.accessToken) {
      tokenCache.set(this.getCacheKey(), {
        token: data.accessToken,
        expiresAtMs: parseValidityTimestampMs(data.validity),
        validity: data.validity,
        customerType: data.customerType,
        privileges: data.privileges,
      });
    }
    return data;
  }

  async ensureToken(forceFresh = false): Promise<string> {
    const ctx = this.getContext();
    const cacheKey = this.getCacheKey();
    const safetyWindowMs = 3 * 60 * 1000;

    if (!forceFresh) {
      const cached = tokenCache.get(cacheKey);
      if (cached && cached.expiresAtMs - Date.now() > safetyWindowMs) {
        return cached.token;
      }
      if (cached && ctx.username && ctx.password) {
        const refreshed = await this.refreshToken(cached.token);
        return refreshed.accessToken;
      }
      if (ctx.accessToken && !(ctx.username && ctx.password)) {
        return ctx.accessToken;
      }
    }

    if (ctx.username && ctx.password) {
      const auth = await this.authenticate();
      return auth.accessToken;
    }

    if (ctx.accessToken) {
      return ctx.accessToken;
    }

    throw new IzibizApiError("İzibiz kimlik bilgileri (kullanıcı adı/şifre veya token) tanımlı değil.", 401);
  }

  private async request<T = any>(
    endpointPath: string,
    init: RequestInit = {},
    opts?: {
      rawResponse?: boolean;
      extraHeaders?: Record<string, string>;
      timeoutMs?: number;
      retryOnAuth?: boolean;
    }
  ): Promise<T> {
    const ctx = this.getContext();
    const cleanPath = endpointPath.startsWith("/") ? endpointPath : `/${endpointPath}`;
    const url = `${ctx.baseUrl}${cleanPath}`;

    const attempt = async (token: string): Promise<{ res: Response; rawText?: string; buffer?: ArrayBuffer }> => {
      const headers = new Headers(init.headers);
      headers.set("Authorization", `Bearer ${token}`);
      if (init.body && typeof init.body === "string" && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      if (ctx.cfg.onBehalfCustomer && !headers.has("X-On-Behalf-Of-Customer")) {
        headers.set("X-On-Behalf-Of-Customer", ctx.cfg.onBehalfCustomer);
      }
      if (ctx.cfg.onBehalfChannel && !headers.has("X-On-Behalf-Of-Channel")) {
        headers.set("X-On-Behalf-Of-Channel", ctx.cfg.onBehalfChannel);
      }
      if (opts?.extraHeaders) {
        for (const [k, v] of Object.entries(opts.extraHeaders)) {
          if (v !== undefined && v !== null) headers.set(k, v);
        }
      }

      const res = await fetch(url, {
        ...init,
        headers,
        signal: init.signal || AbortSignal.timeout(opts?.timeoutMs || 25000),
      });

      if (opts?.rawResponse && res.ok) {
        const buffer = await res.arrayBuffer();
        return { res, buffer };
      }
      const rawText = await res.text();
      return { res, rawText };
    };

    let token = await this.ensureToken(false);
    let outcome = await attempt(token);

    // 401 veya İzibiz 10004 (Full authentication is required) hatasında bir kez yenileyip tekrar dene
    if (outcome.res.status === 401 && opts?.retryOnAuth !== false && ctx.username && ctx.password) {
      tokenCache.delete(this.getCacheKey());
      token = await this.ensureToken(true);
      outcome = await attempt(token);
    }

    if (opts?.rawResponse && outcome.res.ok) {
      return {
        buffer: outcome.buffer!,
        contentType: outcome.res.headers.get("content-type") || "application/octet-stream",
      } as unknown as T;
    }

    let parsed: any = null;
    try {
      parsed = outcome.rawText ? JSON.parse(outcome.rawText) : null;
    } catch {
      parsed = outcome.rawText;
    }

    if (!outcome.res.ok || (parsed && typeof parsed === "object" && parsed.error)) {
      const e = parseIzibizError(outcome.res.status, parsed);
      throw new IzibizApiError(e.message, outcome.res.status, parsed, e.code);
    }

    return (parsed && typeof parsed === "object" && "data" in parsed ? parsed.data : parsed) as T;
  }

  // ─── 2. MÜŞTERİ, HESAP, ÜRÜN, TARİFE & PAKET API ─────────────────────────

  async getCustomerMe() {
    return this.request("/v1/customers/me");
  }

  async getAccountMe() {
    return this.request("/v1/accounts/me");
  }

  async getAccountResources() {
    return this.request("/v1/accounts/resources");
  }

  async listCustomers(params?: {
    identifier?: string;
    subDealerRefId?: string;
    status?: "A" | "D";
    page?: number;
    pageSize?: number;
    sortProperty?: string;
    sort?: "asc" | "desc";
  }) {
    return this.request(`/v1/customers${buildQuery(params)}`);
  }

  async patchCustomer(customerId: string | number, fields: Record<string, any>) {
    return this.request(`/v1/customers/${encodeURIComponent(String(customerId))}`, {
      method: "PATCH",
      body: JSON.stringify({ op: "REPLACE", fields }),
    });
  }

  async getCustomerProducts(customerId: string | number) {
    return this.request(`/v1/customers/${encodeURIComponent(String(customerId))}/products`);
  }

  async cancelCustomerProduct(productCode: string, requestDate: string) {
    return this.request("/v1/customer-products/cancel", {
      method: "POST",
      body: JSON.stringify({ productCode, requestDate }),
    });
  }

  async activateAccountProducts(payload: {
    vknTckno?: string;
    accountId?: number | string;
    certificatePassword?: string;
    certificateSerialNumber?: string;
    products: Array<{
      type: "EINVOICE" | "EARCHIVE" | "EINVOICE_VUK_507" | "EARCHIVE_VUK_507" | string;
      aliasGb?: string;
      aliasPk?: string;
      activationDate?: string;
    }>;
  }) {
    return this.request("/v1/accounts/product/activation", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async deactivateAccountProducts(payload: {
    accountId: number | string;
    products: Array<{ type: string; aliasGb?: string; aliasPk?: string; deactivationDate?: string }>;
  }) {
    return this.request("/v1/accounts/product/deactivation", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async getAccountProductStatus(vknTckno: string, product: string) {
    return this.request(`/v1/accounts/product${buildQuery({ vknTckno, product })}`);
  }

  async updateGibActivationRequestDate(accountId: number | string, payload: Record<string, any>) {
    return this.request(`/v1/accounts/${encodeURIComponent(String(accountId))}/gib-activation-request-date`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  }

  // Tarife & Paket API
  async listTariffs(invoiced?: boolean) {
    return this.request(`/v1/tariffs${buildQuery(invoiced !== undefined ? { invoiced } : undefined)}`);
  }

  async listPrepaidTariffs(status?: "WAIT_APPROVAL" | "ACTIVE") {
    return this.request(`/v1/tariffs/prepaid${buildQuery(status ? { status } : undefined)}`);
  }

  async assignTariff(payload: Record<string, any>) {
    return this.request("/v1/tariffs", { method: "POST", body: JSON.stringify(payload) });
  }

  async purchaseTariff(payload: { id: number | string; type: IzibizTariffType; paymentType: string }) {
    return this.request("/v1/tariffs/purchase", { method: "POST", body: JSON.stringify(payload) });
  }

  async upgradeTariff(type: IzibizTariffType, id: number | string, payload: Record<string, any>) {
    return this.request(`/v1/tariffs/${encodeURIComponent(type)}/upgrade/${encodeURIComponent(String(id))}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async approveTariff(payload: { id: number | string; type: IzibizTariffType; approved: boolean }) {
    return this.request("/v1/tariffs/approval", { method: "POST", body: JSON.stringify(payload) });
  }

  async updateTariff(id: number | string, payload: Record<string, any>) {
    return this.request(`/v1/tariffs/${encodeURIComponent(String(id))}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async getTariffPlans(planKey: "prepaid" | "postpaid" | "payasyouusage" | "ELEDGERARCHIVE") {
    return this.request(`/v1/tariff-plans/${planKey}`);
  }

  async getUpgradableTariffPlans(type: IzibizTariffType, id: number | string) {
    return this.request(`/v1/tariff-plans/${encodeURIComponent(type)}/${encodeURIComponent(String(id))}/upgradable`);
  }

  async updateTariffPlan(id: number | string, payload: Record<string, any>) {
    return this.request(`/v1/tariff-plans/${encodeURIComponent(String(id))}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  }

  async getBundlesByType(type: "PREPAID" | "POSTPAID" | "PAYASYOUUSAGE" | "SMM", channelId?: string | number) {
    if (channelId !== undefined) {
      return this.request(`/v1/bundles/type/${encodeURIComponent(type)}/channel/${encodeURIComponent(String(channelId))}`);
    }
    return this.request(`/v1/bundles/type/${encodeURIComponent(type)}`);
  }

  async getBundleSystemProducts() {
    return this.request("/v1/bundles/system-products");
  }

  async getBundleProductFees() {
    return this.request("/v1/bundles/product-fees");
  }

  // ─── 3. GİB KAYITLI MÜKELLEF & NACE SORGULAMA ─────────────────────────────

  async queryTaxpayer(
    vkn: string,
    opts?: { includeActivities?: boolean; enforceFromGib?: boolean; documentDate?: string }
  ) {
    const cleanVkn = String(vkn || "").replace(/\D/g, "");
    return this.request(
      `/v2/taxpayers/${encodeURIComponent(cleanVkn)}${buildQuery({
        includeActivities: opts?.includeActivities ?? true,
        enforceFromGib: opts?.enforceFromGib ?? true,
        documentDate: opts?.documentDate,
      })}`
    );
  }

  async downloadGibUsersBinary(): Promise<{ buffer: ArrayBuffer; contentType: string }> {
    return this.request("/v1/resources/gib-users/binary", {}, { rawResponse: true, timeoutMs: 45000 });
  }

  async downloadGibUserRegisterDetails(responseType: "XML" | "CSV" = "CSV") {
    return this.request(`/v1/resources/gib-user-register-details/binary${buildQuery({ responseType })}`, {}, { timeoutMs: 45000 });
  }

  // ─── 4. E-FATURA REST API (v1 & v2) ───────────────────────────────────────

  /** POST /v1/einvoices — JSON ile e-Fatura gönderme */
  async sendEInvoiceV1Json(payload: Record<string, any>) {
    return this.request("/v1/einvoices", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  /** POST /v1/einvoices/ubl — UBL XML ile Taslak / Numara Ata Kaydet */
  async uploadEInvoiceV1Ubl(params: {
    xmlContent: string;
    documentAction?: "DRAFT" | "SEND";
    assignNumber?: boolean;
    seriePrefix?: string;
    compressed?: boolean;
    xsltName?: string;
  }) {
    const b64 = Buffer.from(params.xmlContent, "utf-8").toString("base64");
    return this.request("/v1/einvoices/ubl", {
      method: "POST",
      body: JSON.stringify({
        assignNumber: String(params.assignNumber ?? true),
        ...(params.seriePrefix ? { seriePrefix: params.seriePrefix } : {}),
        compressed: String(Boolean(params.compressed)),
        documentAction: params.documentAction || "DRAFT",
        ...(params.xsltName ? { xsltName: params.xsltName } : {}),
        content: b64,
      }),
    });
  }

  /** POST /v2/einvoices/send — e-Fatura JSON gönderme (v2) */
  async sendEInvoiceV2Json(payload: Record<string, any>) {
    return this.request("/v2/einvoices/send", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  /** POST /v2/einvoices/load — e-Arşiv JSON yükleme (v2) */
  async loadEArchiveV2ViaEinvoice(payload: Record<string, any>) {
    return this.request("/v2/einvoices/load", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async listEInvoices(
    direction: IzibizDirection,
    params?: {
      uuid?: string;
      dateType?: "DELIVERY" | "DOCUMENT";
      startDate?: string;
      endDate?: string;
      status?: string;
      page?: number;
      pageSize?: number;
      sortProperty?: "createDate" | "deliveryDate";
      sort?: "asc" | "desc";
    }
  ) {
    return this.request(
      `/v1/einvoices/${direction}${buildQuery({
        dateType: params?.dateType || "DELIVERY",
        page: params?.page ?? 0,
        pageSize: params?.pageSize ?? 50,
        uuid: params?.uuid,
        startDate: params?.startDate,
        endDate: params?.endDate,
        status: params?.status,
        sortProperty: params?.sortProperty,
        sort: params?.sort,
      })}`
    );
  }

  async getEInvoiceStatusLookup(direction: IzibizDirection) {
    // v1 kullanılmalı; /v2/einvoices/*/lookup/* 403 döner
    return this.request(`/v1/einvoices/${direction}/lookup-statuses`);
  }

  async checkEInvoiceStatusBatch(direction: IzibizDirection, uuids: string[]) {
    return this.request(`/v2/einvoices/${direction}/check-status`, {
      method: "POST",
      body: JSON.stringify(uuids.map((uuid) => ({ uuid }))),
    });
  }

  async checkEInvoiceStatusSingle(direction: IzibizDirection, uuid: string) {
    return this.request(`/v2/einvoices/${direction}/${encodeURIComponent(uuid)}/check-status`);
  }

  async previewEInvoiceV1(direction: IzibizDirection, id: string | number, format: IzibizFormat = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v1/einvoices/${direction}/${encodeURIComponent(String(id))}/preview/${format}`,
      {},
      { rawResponse: true }
    );
  }

  async viewEInvoiceV2(
    scope: "inbox" | "outbox" | "draft",
    uuidOrId: string,
    format: IzibizFormat = "pdf"
  ) {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/einvoices/${scope}/${encodeURIComponent(uuidOrId)}/view/${format}`,
      {},
      { rawResponse: true }
    );
  }

  async previewEInvoiceOutboxByIdV2(id: string | number, format: "html" | "pdf" = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/einvoices/outbox/${encodeURIComponent(String(id))}/preview/${format}`,
      {},
      { rawResponse: true }
    );
  }

  async downloadEInvoicesV2(
    scope: "inbox" | "outbox" | "draft",
    format: IzibizFormat,
    uuids: string[]
  ) {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/einvoices/${scope}/download/${format}`,
      {
        method: "POST",
        body: JSON.stringify(uuids.map((uuid) => ({ uuid }))),
      },
      { rawResponse: true }
    );
  }

  async previewUnsavedEInvoiceUbl(format: IzibizFormat, xmlContent: string, xsltName?: string) {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/einvoices/outbox/preview/ubl/${format}`,
      {
        method: "POST",
        body: JSON.stringify({
          compressed: false,
          ...(xsltName ? { xsltName } : {}),
          content: Buffer.from(xmlContent, "utf-8").toString("base64"),
        }),
      },
      { rawResponse: true }
    );
  }

  async previewUnsavedEInvoiceJson(format: IzibizFormat, content: Record<string, any>, xsltName?: string) {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/einvoices/outbox/preview/${format}`,
      {
        method: "POST",
        body: JSON.stringify({
          compressed: false,
          ...(xsltName ? { xsltName } : {}),
          content,
        }),
      },
      { rawResponse: true }
    );
  }

  async markEInvoiceInboxReadFlag(
    flagType: IzibizReadFlagType,
    status: IzibizReadStatus,
    items: Array<{ id?: number | string; documentUuid?: string; documentNo?: string }>
  ) {
    return this.request(`/v1/einvoices/inbox/${flagType}-read-flag/${status}`, {
      method: "POST",
      body: JSON.stringify(items),
    });
  }

  async respondIncomingEInvoice(id: string | number, responseType: "ACCEPT" | "REJECT", description?: string) {
    return this.request(`/v1/einvoices/inbox/${encodeURIComponent(String(id))}/response`, {
      method: "POST",
      body: JSON.stringify({
        responseType,
        ...(description ? { description } : {}),
      }),
    });
  }

  async parseEInvoiceExcel(contentBase64: string, documentType: string, type: string, compressed = false) {
    return this.request("/v1/einvoices/outbox/import/parse", {
      method: "POST",
      body: JSON.stringify({ documentType, type, compressed, content: contentBase64 }),
    });
  }

  async getEInvoiceSeriesMe() {
    return this.request("/v1/einvoices/series/me");
  }

  async createEInvoiceSeries(payload: {
    accountId: string | number;
    lastId: string | number;
    prefix: string;
    master?: boolean;
    active?: boolean;
    subType?: string;
    assignedUsers?: Array<string | number>;
  }) {
    return this.request("/v1/einvoices/series", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async cancelEArchiveViaV2(uuids: string[]) {
    return this.request("/v2/einvoices/cancel", {
      method: "DELETE",
      body: JSON.stringify(uuids.map((uuid) => ({ uuid }))),
    });
  }

  // ─── 5. E-ARŞİV REST API (v1 & v2) ────────────────────────────────────────

  async sendEArchiveJson(payload: Record<string, any>) {
    return this.request("/v1/earchives", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async sendEArchiveUbl(
    xmlOrParams:
      | string
      | {
          xmlContent: string;
          documentAction?: "DRAFT" | "SEND";
          assignNumber?: boolean;
          seriePrefix?: string;
          compressed?: boolean;
          xsltName?: string;
          mailFlag?: boolean;
          mailAdress?: string[];
        },
    compressedArg = false
  ) {
    const params =
      typeof xmlOrParams === "string"
        ? { xmlContent: xmlOrParams, compressed: compressedArg }
        : xmlOrParams;
    return this.request("/v1/earchives/ubl", {
      method: "POST",
      body: JSON.stringify({
        assignNumber: String(params.assignNumber ?? true),
        ...(params.seriePrefix ? { seriePrefix: params.seriePrefix } : {}),
        compressed: String(Boolean(params.compressed)),
        documentAction: params.documentAction || "DRAFT",
        ...(params.xsltName ? { xsltName: params.xsltName } : {}),
        ...(params.mailFlag !== undefined ? { mailFlag: String(Boolean(params.mailFlag)) } : {}),
        ...(params.mailAdress && params.mailAdress.length > 0 ? { mailAdress: params.mailAdress } : {}),
        content: Buffer.from(params.xmlContent, "utf-8").toString("base64"),
      }),
    });
  }

  async validateEArchiveUbl(xmlContent: string, compressed = false) {
    return this.request("/v1/earchives/validate", {
      method: "POST",
      body: JSON.stringify({
        compressed,
        content: Buffer.from(xmlContent, "utf-8").toString("base64"),
      }),
    });
  }

  async listEArchives(params?: {
    documentNo?: string;
    dateType?: "DELIVERY" | "DOCUMENT";
    startDate?: string;
    page?: number;
    pageSize?: number;
    sort?: "asc" | "desc";
    direction?: "OUT" | "IN";
  }) {
    return this.request(
      `/v1/earchives${buildQuery(params)}`,
      {},
      {
        extraHeaders: {
          "Accept-Language": "tr-TR",
          vendor: "PEKEFE",
        },
      }
    );
  }

  async queryEArchiveStatusByDocumentNo(documentNo: string) {
    return this.request(
      `/v1/earchives${buildQuery({ documentNo })}`,
      {},
      { extraHeaders: { "Accept-Language": "tr-TR" } }
    );
  }

  async previewEArchiveV1(id: string | number, format: "html" | "pdf" = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v1/earchives/${encodeURIComponent(String(id))}/preview/${format}`,
      {},
      { rawResponse: true }
    );
  }

  async getEArchiveUbl(id: string | number) {
    return this.request(`/v1/earchives/${encodeURIComponent(String(id))}/ubl`);
  }

  async getEArchiveXml(id: string | number) {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v1/earchives/${encodeURIComponent(String(id))}/xml`,
      {},
      { rawResponse: true }
    );
  }

  async downloadEArchives(format: IzibizFormat, ids: Array<string | number>) {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v1/earchives/download/${format}`,
      {
        method: "POST",
        body: JSON.stringify(ids.map((id) => ({ id: String(id) }))),
      },
      {
        rawResponse: true,
        extraHeaders: { "Accept-Language": "tr-TR" },
      }
    );
  }

  async listIncomingEArchives(params?: {
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
    documentNo?: string;
    uuid?: string;
    senderIdentifier?: string;
    portalReadStatus?: boolean;
  }) {
    return this.request(`/v2/earchives/inbox${buildQuery(params)}`);
  }

  async viewIncomingEArchive(id: string | number, format: IzibizFormat = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/earchives/inbox/${encodeURIComponent(String(id))}/view/${format}`,
      {},
      {
        rawResponse: true,
        extraHeaders: { "Content-Type": formatContentTypeForView(format) },
      }
    );
  }

  async getEArchiveSeriesMe() {
    return this.request("/v1/earchives/series/me");
  }

  async createEArchiveSeries(payload: Record<string, any>) {
    return this.request("/v1/earchives/series", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  // ─── 6. E-İRSALİYE REST API (v2 & Yanıtlar) ───────────────────────────────

  async sendEDespatchJson(payload: Record<string, any>) {
    return this.request("/v2/edespatches/send", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async sendEDespatchUbl(params: {
    xmlContent: string;
    assignNumber?: boolean;
    seriePrefix?: string;
    compressed?: boolean;
    documentAction?: "SEND" | "DRAFT";
  }) {
    return this.request("/v2/edespatches/send/ubl", {
      method: "POST",
      body: JSON.stringify({
        assignNumber: String(params.assignNumber ?? false),
        ...(params.seriePrefix ? { seriePrefix: params.seriePrefix } : {}),
        compressed: String(Boolean(params.compressed)),
        documentAction: params.documentAction || "SEND",
        content: Buffer.from(params.xmlContent, "utf-8").toString("base64"),
      }),
    });
  }

  async listEDespatches(
    direction: IzibizDirection,
    params?: {
      direction?: "OUT" | "IN";
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
      sortProperties?: string;
    }
  ) {
    return this.request(`/v2/edespatches/${direction}${buildQuery(params)}`);
  }

  async checkEDespatchStatus(direction: IzibizDirection, uuids: string[]) {
    return this.request(`/v2/edespatches/${direction}/check-status`, {
      method: "POST",
      body: JSON.stringify(uuids),
    });
  }

  async viewEDespatch(direction: IzibizDirection, id: string | number, format: IzibizFormat = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/edespatches/${direction}/${encodeURIComponent(String(id))}/view/${format}`,
      {},
      { rawResponse: true }
    );
  }

  async downloadEDespatches(direction: IzibizDirection, format: IzibizFormat, ids: Array<string | number>) {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/edespatches/${direction}/download/${format}`,
      {
        method: "POST",
        body: JSON.stringify(ids.map((id) => ({ id: String(id) }))),
      },
      { rawResponse: true }
    );
  }

  async markEDespatchReadFlag(
    flagType: IzibizReadFlagType,
    status: IzibizReadStatus,
    items: Array<{ id?: number | string; documentUuid?: string; documentNo?: string }>
  ) {
    return this.request(`/v2/edespatches/inbox/${flagType}-read-flag/${status}`, {
      method: "POST",
      body: JSON.stringify(items),
    });
  }

  async validateEDespatchUbl(xmlContent: string, compressed = false) {
    return this.request("/v2/edespatches/outbox/validate", {
      method: "POST",
      body: JSON.stringify({
        compressed,
        content: Buffer.from(xmlContent, "utf-8").toString("base64"),
      }),
    });
  }

  async sendEDespatchResponseJson(payload: Record<string, any>) {
    return this.request("/v2/edespatch-responses/send", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async sendEDespatchResponseUbl(params: {
    xmlContent: string;
    assignNumber?: boolean;
    seriePrefix?: string;
    compressed?: boolean;
    documentAction?: "SEND" | "DRAFT";
  }) {
    return this.request("/v2/edespatch-responses/send/ubl", {
      method: "POST",
      body: JSON.stringify({
        assignNumber: String(params.assignNumber ?? false),
        ...(params.seriePrefix ? { seriePrefix: params.seriePrefix } : {}),
        compressed: String(Boolean(params.compressed)),
        documentAction: params.documentAction || "SEND",
        content: Buffer.from(params.xmlContent, "utf-8").toString("base64"),
      }),
    });
  }

  async listEDespatchResponses(
    direction: IzibizDirection,
    params: {
      directionType: "IN" | "OUT";
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
      sort?: "asc" | "desc";
      sortProperty?: string;
      status?: string;
    }
  ) {
    return this.request(`/v2/edespatch-responses/${direction}${buildQuery(params)}`);
  }

  // ─── 7. E-MÜSTAHSİL (e-MM) REST API ──────────────────────────────────────

  async listEmmVouchers(params?: {
    dateType?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    page?: number;
    pageSize?: number;
    sortProperty?: string;
    sort?: "asc" | "desc";
  }) {
    return this.request(`/v1/ecreditnotes${buildQuery(params)}`);
  }

  async listEmmDetails(params?: {
    dateType?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
  }) {
    return this.request(`/v2/ecreditnotes/details${buildQuery(params)}`);
  }

  async sendEmmSmsCode(payload: { phoneNumber: string; amount?: number; documentNo?: string }) {
    return this.request("/v2/ecreditnotes/outbox/send-sms-code", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async verifyEmmSmsCode(payload: { phoneNumber: string; code: string }) {
    return this.request("/v2/ecreditnotes/outbox/verify-sms-code", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async sendEmmJson(payload: Record<string, any>) {
    return this.request("/v2/ecreditnotes/send", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async sendEmmUbl(params: {
    xmlContent: string;
    seriePrefix?: string;
    assignNumber?: boolean;
    idAssigned?: boolean;
    compressed?: boolean;
    xsltName?: string;
  }) {
    return this.request("/v1/ecreditnotes/send/ubl", {
      method: "POST",
      body: JSON.stringify({
        ...(params.seriePrefix ? { seriePrefix: params.seriePrefix } : {}),
        assignNumber: params.assignNumber ?? true,
        idAssigned: params.idAssigned ?? true,
        compressed: Boolean(params.compressed),
        ...(params.xsltName ? { xsltName: params.xsltName } : {}),
        content: Buffer.from(params.xmlContent, "utf-8").toString("base64"),
      }),
    });
  }

  async loadEmmDraftJson(payload: Record<string, any>) {
    return this.request("/v2/ecreditnotes/load", { method: "POST", body: JSON.stringify(payload) });
  }

  async sendEmmFromDraft(uuid: string) {
    return this.request("/v2/ecreditnotes/send-from-draft", {
      method: "POST",
      body: JSON.stringify({ uuid }),
    });
  }

  async checkEmmStatus(uuids: string[]) {
    return this.request("/v2/ecreditnotes/check-status", {
      method: "POST",
      body: JSON.stringify(uuids),
    });
  }

  async cancelEmm(items: Array<{ deleteDocument?: boolean; uuid: string }>) {
    return this.request("/v2/ecreditnotes/cancel", {
      method: "DELETE",
      body: JSON.stringify(items),
    });
  }

  async previewEmm(id: string | number, format: IzibizFormat = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v1/ecreditnotes/${encodeURIComponent(String(id))}/preview/${format}`,
      {},
      { rawResponse: true }
    );
  }

  async getEmmSeries() {
    return this.request("/v2/ecreditnotes/series");
  }

  async listEmmXslts() {
    return this.request("/v2/ecreditnotes/xslts");
  }

  async listIncomingEmm(params?: {
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
    documentNo?: string;
    uuid?: string;
    senderIdentifier?: string;
    portalReadStatus?: boolean;
  }) {
    return this.request(`/v2/ecreditnotes/inbox${buildQuery(params)}`);
  }

  async viewIncomingEmm(id: string | number, format: IzibizFormat = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/ecreditnotes/inbox/${encodeURIComponent(String(id))}/view/${format}`,
      {},
      {
        rawResponse: true,
        extraHeaders: { "Content-Type": formatContentTypeForView(format) },
      }
    );
  }

  // ─── 8. E-SERBEST MESLEK MAKBUZU (e-SMM) REST API ────────────────────────

  async listEsmm(params?: {
    dateType?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    page?: number;
    pageSize?: number;
    sortProperty?: string;
    sort?: "asc" | "desc";
  }) {
    return this.request(`/v1/esmms${buildQuery(params)}`);
  }

  async listEsmmDetails(params?: {
    dateType?: string;
    startDate?: string;
    endDate?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }) {
    return this.request(`/v2/esmms/details${buildQuery(params)}`);
  }

  async sendEsmmUbl(params: {
    xmlContent: string;
    seriePrefix?: string;
    assignNumber?: boolean;
    idAssigned?: boolean;
    compressed?: boolean;
    sendingType?: "ELEKTRONIK" | "KAGIT";
  }) {
    return this.request("/v1/esmms/send/ubl", {
      method: "POST",
      body: JSON.stringify({
        ...(params.seriePrefix ? { seriePrefix: params.seriePrefix } : {}),
        assignNumber: params.assignNumber ?? true,
        idAssigned: params.idAssigned ?? true,
        compressed: Boolean(params.compressed),
        sendingType: params.sendingType || "ELEKTRONIK",
        content: Buffer.from(params.xmlContent, "utf-8").toString("base64"),
      }),
    });
  }

  async previewEsmm(id: string | number, format: "html" | "pdf" = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v1/esmms/${encodeURIComponent(String(id))}/preview/${format}`,
      {},
      { rawResponse: true }
    );
  }

  async getEsmmSeries() {
    return this.request("/v2/esmms/series");
  }

  async listIncomingEsmm(params?: {
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
    documentNo?: string;
    uuid?: string;
    senderIdentifier?: string;
    portalReadStatus?: boolean;
  }) {
    return this.request(`/v2/esmms/inbox${buildQuery(params)}`);
  }

  async viewIncomingEsmm(id: string | number, format: IzibizFormat = "pdf") {
    return this.request<{ buffer: ArrayBuffer; contentType: string }>(
      `/v2/esmms/inbox/${encodeURIComponent(String(id))}/view/${format}`,
      {},
      {
        rawResponse: true,
        extraHeaders: { "Content-Type": formatContentTypeForView(format) },
      }
    );
  }

  // ─── 9. BAĞLANTI & YETKİ TESTİ ─────────────────────────────────────────────

  async testConnection(): Promise<{
    connected: boolean;
    environment: IzibizEnvironment;
    portalUrl: string;
    baseUrl: string;
    vkn?: string;
    aliasGb?: string;
    aliasPk?: string;
    tokenValidity?: string;
    accessTokenPreview?: string;
    customerType?: string;
    privileges?: string[];
    customer?: any;
    account?: any;
    einvoiceSeries?: any;
    earchiveSeries?: any;
    emmSeries?: any;
    esmmSeries?: any;
  }> {
    const { cfg, environment, baseUrl } = this.getContext();
    const portalUrl = getIzibizPortalUrl(environment, cfg.portalUrl);
    const auth = await this.authenticate();

    const [customer, account, einvoiceSeries, earchiveSeries, emmSeries, esmmSeries] = await Promise.all([
      this.getCustomerMe().catch(() => null),
      this.getAccountMe().catch(() => null),
      this.getEInvoiceSeriesMe().catch(() => null),
      this.getEArchiveSeriesMe().catch(() => null),
      this.getEmmSeries().catch(() => null),
      this.getEsmmSeries().catch(() => null),
    ]);

    const tok = String(auth.accessToken || "");
    const accessTokenPreview = tok ? `${tok.slice(0, 12)}...${tok.slice(-6)}` : undefined;

    return {
      connected: true,
      environment,
      portalUrl,
      baseUrl,
      vkn: account?.vknTckno || account?.vkn || cfg.vkn || undefined,
      aliasGb: account?.aliasGb || cfg.aliasGb || undefined,
      aliasPk: account?.aliasPk || cfg.aliasPk || undefined,
      tokenValidity: auth.validity,
      accessTokenPreview,
      customerType: auth.customerType,
      privileges: auth.privileges,
      customer,
      account,
      einvoiceSeries,
      earchiveSeries,
      emmSeries,
      esmmSeries,
    };
  }
}

export function createIzibizClient(opts?: {
  environment?: IzibizEnvironment;
  baseUrl?: string;
  username?: string;
  password?: string;
  accessToken?: string;
}) {
  return new IzibizClient(opts);
}
