import { getNesBaseUrl, getNesSettings, type NesEnvironment } from "./nesConfig";

export type NesApiModule = "general" | "einvoice" | "earchive" | "edespatch" | "esmm" | "emm";

export interface NesAliasItem {
  id: string;
  alias: string;
  isDefault?: boolean;
}

export interface NesCreditSummary {
  totalDefinedCount?: number;
  totalUsedCount?: number;
  totalExpiredUnUsedCount?: number;
  pendingFraction?: number;
}

export interface NesTaxpayerInfo {
  found: boolean;
  isEInvoiceUser: boolean;
  identifier: string;
  title?: string;
  type?: string;
  firstCreationTime?: string;
  aliases: Array<{ alias: string; type?: string; creationTime?: string }>;
  defaultPkAlias?: string;
}

export interface NesUploadResponse {
  uuid: string;
  documentNumber: string;
  preview?: {
    content?: string;
    errorMessage?: string;
    isUsingDefaultTemplate?: boolean;
  };
}

export class NesApiError extends Error {
  status: number;
  details: any;

  constructor(message: string, status: number, details?: any) {
    super(message);
    this.name = "NesApiError";
    this.status = status;
    this.details = details;
  }
}

function parseNesErrorMessage(status: number, body: any): string {
  if (!body) return `NES API hatası (HTTP ${status})`;
  if (typeof body === "string") return `NES API (${status}): ${body}`;

  // 400 invalidFields formatı: { message: "GECERSIZ ISTEK", invalidFields: [{ field, description, detail }] }
  if (Array.isArray(body.invalidFields) && body.invalidFields.length > 0) {
    const msgs = body.invalidFields
      .map((f: any) => `${f.field || "Alan"}: ${f.description || f.detail || "Geçersiz"}`)
      .join(" | ");
    return `${body.message || "Geçersiz İstek"} (${msgs})`;
  }

  // 422 Schematron errors formatı: { message: "HATALI ISTEK", errors: [{ code, description, detail }] }
  if (Array.isArray(body.errors) && body.errors.length > 0) {
    const msgs = body.errors
      .map((e: any) => `[${e.code || "ERR"}] ${e.description || ""}${e.detail ? `: ${e.detail}` : ""}`)
      .join(" | ");
    return `${body.message || "Schematron/Doğrulama Hatası"} (${msgs})`;
  }

  if (body.message || body.detail || body.title) {
    return `${body.message || body.title}${body.detail ? ` — ${body.detail}` : ""}`;
  }

  return `NES API hatası (HTTP ${status})`;
}

export class NesClient {
  private apiKeyOverride?: string;
  private envOverride?: NesEnvironment;

  constructor(opts?: { apiKey?: string; environment?: NesEnvironment }) {
    this.apiKeyOverride = opts?.apiKey;
    this.envOverride = opts?.environment;
  }

  private getCredentials() {
    const cfg = getNesSettings();
    const apiKey = (this.apiKeyOverride ?? cfg.apiKey).trim();
    const environment = this.envOverride ?? cfg.environment;
    if (!apiKey) {
      throw new NesApiError("NES API anahtarı (Bearer Token) tanımlı değil.", 401);
    }
    return {
      apiKey,
      environment,
      baseUrl: getNesBaseUrl(environment),
      cfg,
    };
  }

  private async requestJson<T = any>(
    moduleName: NesApiModule,
    endpointPath: string,
    init: RequestInit = {}
  ): Promise<T> {
    const { apiKey, baseUrl } = this.getCredentials();
    const cleanPath = endpointPath.startsWith("/") ? endpointPath : `/${endpointPath}`;
    const url = `${baseUrl}/${moduleName}${cleanPath}`;

    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${apiKey}`);
    if (!(init.body instanceof FormData) && !headers.has("Content-Type") && init.body) {
      headers.set("Content-Type", "application/json");
    }

    const res = await fetch(url, {
      ...init,
      headers,
      signal: init.signal || AbortSignal.timeout(20000),
    });

    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = text;
    }

    if (!res.ok) {
      throw new NesApiError(parseNesErrorMessage(res.status, parsed), res.status, parsed);
    }

    return parsed as T;
  }

  private async requestBinary(
    moduleName: NesApiModule,
    endpointPath: string
  ): Promise<{ buffer: ArrayBuffer; contentType: string }> {
    const { apiKey, baseUrl } = this.getCredentials();
    const cleanPath = endpointPath.startsWith("/") ? endpointPath : `/${endpointPath}`;
    const url = `${baseUrl}/${moduleName}${cleanPath}`;

    const res = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => "");
      let parsed: any = errTxt;
      try {
        parsed = errTxt ? JSON.parse(errTxt) : null;
      } catch {}
      throw new NesApiError(parseNesErrorMessage(res.status, parsed), res.status, parsed);
    }

    const buffer = await res.arrayBuffer();
    const contentType = res.headers.get("content-type") || "application/octet-stream";
    return { buffer, contentType };
  }

  // ─── GENERAL / ACCOUNT ENDPOINTS ───────────────────────────────────────────

  async getEInvoiceAliases(aliasType: "All" | "Gb" | "Pk" = "Gb"): Promise<NesAliasItem[]> {
    return this.requestJson<NesAliasItem[]>("general", `/v1/einvoice/aliases/${aliasType}`);
  }

  async getEDespatchAliases(aliasType: "All" | "Gb" | "Pk" = "Gb"): Promise<NesAliasItem[]> {
    return this.requestJson<NesAliasItem[]>("general", `/v1/edespatch/aliases/${aliasType}`);
  }

  async getCreditSummary(): Promise<NesCreditSummary> {
    return this.requestJson<NesCreditSummary>("general", `/v1/management/creditsummary`);
  }

  async testConnection(): Promise<{
    connected: boolean;
    environment: NesEnvironment;
    baseUrl: string;
    einvoiceGbAliases: NesAliasItem[];
    edespatchGbAliases: NesAliasItem[];
    creditSummary: NesCreditSummary | null;
  }> {
    const { environment, baseUrl } = this.getCredentials();
    const [einvoiceGbAliases, edespatchGbAliases, creditSummary] = await Promise.all([
      this.getEInvoiceAliases("Gb"),
      this.getEDespatchAliases("Gb").catch(() => [] as NesAliasItem[]),
      this.getCreditSummary().catch(() => null),
    ]);

    return {
      connected: true,
      environment,
      baseUrl,
      einvoiceGbAliases: Array.isArray(einvoiceGbAliases) ? einvoiceGbAliases : [],
      edespatchGbAliases: Array.isArray(edespatchGbAliases) ? edespatchGbAliases : [],
      creditSummary,
    };
  }

  async getEArchiveReport(year: number, month: string) {
    return this.requestJson("general", `/v1/earchivedocumentsreport/${year}/${encodeURIComponent(month)}`);
  }

  async getCompanies(query: string, includeRegistryQuery = true) {
    const qs = new URLSearchParams({
      companiesType: "AllCompanies",
      includeRegistryQuery: String(includeRegistryQuery),
      query,
      page: "1",
      pageSize: "10",
    });
    return this.requestJson("general", `/v1/companies?${qs.toString()}`);
  }

  // ─── GİB MÜKELLEF SORGULAMA (/einvoice & /edespatch) ──────────────────────

  async checkEInvoiceTaxpayer(
    identifier: string,
    aliasType: "All" | "Gb" | "Pk" = "Pk"
  ): Promise<NesTaxpayerInfo> {
    const cleanId = String(identifier || "").replace(/\D/g, "");
    if (cleanId.length !== 10 && cleanId.length !== 11) {
      return { found: false, isEInvoiceUser: false, identifier: cleanId, aliases: [] };
    }

    try {
      const data = await this.requestJson<any>("einvoice", `/v1/users/${cleanId}/${aliasType}`);
      const aliases = Array.isArray(data?.aliases) ? data.aliases : [];
      const pkAlias = aliases.find((a: any) => String(a?.type || "").toLowerCase() === "pk")?.alias || aliases[0]?.alias;
      return {
        found: true,
        isEInvoiceUser: aliases.length > 0,
        identifier: data?.identifier || cleanId,
        title: data?.title || undefined,
        type: data?.type || undefined,
        firstCreationTime: data?.firstCreationTime || undefined,
        aliases,
        defaultPkAlias: pkAlias,
      };
    } catch (err: any) {
      if (err instanceof NesApiError && err.status === 404) {
        return { found: false, isEInvoiceUser: false, identifier: cleanId, aliases: [] };
      }
      throw err;
    }
  }

  async checkEDespatchTaxpayer(
    identifier: string,
    aliasType: "All" | "Gb" | "Pk" = "Pk"
  ): Promise<NesTaxpayerInfo> {
    const cleanId = String(identifier || "").replace(/\D/g, "");
    if (cleanId.length !== 10 && cleanId.length !== 11) {
      return { found: false, isEInvoiceUser: false, identifier: cleanId, aliases: [] };
    }

    try {
      const data = await this.requestJson<any>("edespatch", `/v1/users/${cleanId}/${aliasType}`);
      const aliases = Array.isArray(data?.aliases) ? data.aliases : [];
      const pkAlias = aliases.find((a: any) => String(a?.type || "").toLowerCase() === "pk")?.alias || aliases[0]?.alias;
      return {
        found: true,
        isEInvoiceUser: aliases.length > 0,
        identifier: data?.identifier || cleanId,
        title: data?.title || undefined,
        type: data?.type || undefined,
        firstCreationTime: data?.firstCreationTime || undefined,
        aliases,
        defaultPkAlias: pkAlias,
      };
    } catch (err: any) {
      if (err instanceof NesApiError && err.status === 404) {
        return { found: false, isEInvoiceUser: false, identifier: cleanId, aliases: [] };
      }
      throw err;
    }
  }

  async searchTaxpayerByTitle(query: string, aliasType: "All" | "Gb" | "Pk" = "All") {
    return this.requestJson("einvoice", `/v1/users/search/${encodeURIComponent(query)}/${aliasType}`);
  }

  // ─── UPLOAD & DRAFT WORKFLOW (UBL-TR XML multipart/form-data) ─────────────

  async uploadDocument(
    moduleName: "einvoice" | "earchive" | "edespatch" | "esmm" | "emm",
    params: {
      xmlContent: string;
      fileName: string;
      isDirectSend?: boolean;
      autoSaveCompany?: boolean;
      previewType?: "None" | "Html";
      senderAlias?: string;
      receiverAlias?: string;
      sourceApp?: string;
      sourceAppRecordId?: string;
      documentTemplate?: string;
      branchCode?: string;
      marketPlaceProvider?: string;
      marketPlaceOrderNumber?: string;
      marketPlaceOrderDate?: string;
    }
  ): Promise<NesUploadResponse> {
    const { cfg } = this.getCredentials();
    const form = new FormData();

    const xmlBlob = new Blob([params.xmlContent], { type: "application/xml" });
    form.append("File", xmlBlob, params.fileName.endsWith(".xml") ? params.fileName : `${params.fileName}.xml`);
    form.append("AutoSaveCompany", String(params.autoSaveCompany ?? true));
    form.append("IsDirectSend", String(params.isDirectSend ?? cfg.isDirectSend));
    form.append("PreviewType", params.previewType || "None");
    form.append("SourceApp", params.sourceApp || cfg.sourceApp || "PEKEFE-ERP");

    if (params.sourceAppRecordId) {
      form.append("SourceAppRecordId", params.sourceAppRecordId);
    }
    if (params.documentTemplate) {
      form.append("DocumentTemplate", params.documentTemplate);
    }
    if (params.branchCode || cfg.branchCode) {
      form.append("BranchCode", params.branchCode || cfg.branchCode);
    }

    // e-Fatura ve e-İrsaliye SenderAlias gerektirir; e-Arşiv, e-SMM ve e-MM'de SenderAlias/ReceiverAlias kullanılmaz
    if (moduleName === "einvoice" || moduleName === "edespatch") {
      const fallbackAlias =
        moduleName === "edespatch"
          ? cfg.despatchSenderAlias || cfg.senderAlias
          : cfg.senderAlias;
      const sender = (params.senderAlias || fallbackAlias).trim();
      if (sender) {
        form.append("SenderAlias", sender);
      }
      if (params.receiverAlias) {
        form.append("ReceiverAlias", params.receiverAlias);
      }
    }

    if ((moduleName === "einvoice" || moduleName === "earchive") && params.marketPlaceProvider) {
      form.append("MarketPlaceProvider", params.marketPlaceProvider);
      if (params.marketPlaceOrderNumber) form.append("MarketPlaceOrderNumber", params.marketPlaceOrderNumber);
      if (params.marketPlaceOrderDate) form.append("MarketPlaceOrderDate", params.marketPlaceOrderDate);
    }

    return this.requestJson<NesUploadResponse>(moduleName, "/v1/uploads/document", {
      method: "POST",
      body: form,
    });
  }

  async previewDocument(
    moduleName: "einvoice" | "earchive" | "edespatch" | "esmm" | "emm",
    xmlContent: string,
    documentTemplateTitle?: string
  ) {
    const form = new FormData();
    form.append("File", new Blob([xmlContent], { type: "application/xml" }), "preview.xml");
    if (documentTemplateTitle) {
      form.append("DocumentTemplateTitle", documentTemplateTitle);
    }
    return this.requestJson("einvoice" === moduleName ? "einvoice" : moduleName, "/v1/uploads/document/preview", {
      method: "POST",
      body: form,
    });
  }

  async sendDrafts(moduleName: "einvoice" | "earchive" | "edespatch" | "esmm" | "emm", uuids: string[]) {
    return this.requestJson(moduleName, "/v1/uploads/draft/send", {
      method: "POST",
      body: JSON.stringify(uuids),
    });
  }

  async resendDocument(moduleName: "einvoice" | "edespatch", uuid: string) {
    return this.requestJson(moduleName, `/v1/uploads/resend/${encodeURIComponent(uuid)}`, {
      method: "POST",
    });
  }

  // ─── STATUS, CANCEL, INCOMING ANSWERS & FILE DOWNLOADS ────────────────────

  async getOutgoingDocumentDetail(
    moduleName: "einvoice" | "earchive" | "edespatch" | "esmm" | "emm",
    uuid: string
  ) {
    const pathByMod: Record<string, string> = {
      einvoice: `/v1/outgoing/invoices/${encodeURIComponent(uuid)}`,
      earchive: `/v1/invoices/${encodeURIComponent(uuid)}`,
      edespatch: `/v1/outgoing/despatches/${encodeURIComponent(uuid)}`,
      esmm: `/v1/vouchers/${encodeURIComponent(uuid)}`,
      emm: `/v1/vouchers/${encodeURIComponent(uuid)}`,
    };
    return this.requestJson(moduleName, pathByMod[moduleName]);
  }

  async downloadDocumentBinary(
    moduleName: "einvoice" | "earchive" | "edespatch" | "esmm" | "emm",
    uuid: string,
    format: "pdf" | "html" | "xml" = "pdf",
    direction: "outgoing" | "incoming" = "outgoing"
  ) {
    const id = encodeURIComponent(uuid);
    let endpoint = "";
    if (moduleName === "einvoice") {
      endpoint = `/v1/${direction}/invoices/${id}/${format}`;
    } else if (moduleName === "edespatch") {
      endpoint = `/v1/${direction}/despatches/${id}/${format}`;
    } else if (moduleName === "earchive") {
      endpoint = `/v1/invoices/${id}/${format}`;
    } else {
      endpoint = `/v1/vouchers/${id}/${format}`;
    }
    return this.requestBinary(moduleName, endpoint);
  }

  async cancelEArchiveInvoices(uuids: string[]) {
    return this.requestJson("earchive", "/v1/invoices/cancel", {
      method: "POST",
      body: JSON.stringify({ uuids }),
    });
  }

  async withdrawEArchiveCancellation(uuids: string[]) {
    return this.requestJson("earchive", "/v1/invoices/canceled/withdraw", {
      method: "POST",
      body: JSON.stringify({ uuids }),
    });
  }

  async sendEInvoiceAnswer(uuid: string, answer: "KABUL" | "RED", answerNote?: string) {
    return this.requestJson("einvoice", `/v1/incoming/invoices/${encodeURIComponent(uuid)}/documentAnswer`, {
      method: "POST",
      body: JSON.stringify({
        incomingInvoiceAnswerParameter: answer,
        ...(answerNote ? { answerNote: answerNote.slice(0, 500) } : {}),
      }),
    });
  }

  async listIncomingEInvoices(page = 1, pageSize = 20) {
    const qs = new URLSearchParams({
      sort: "CreateDate desc",
      page: String(page),
      pageSize: String(pageSize),
    });
    return this.requestJson("einvoice", `/v1/incoming/invoices?${qs.toString()}`);
  }

  async listOutgoingEInvoices(page = 1, pageSize = 20) {
    const qs = new URLSearchParams({
      sort: "CreateDate desc",
      page: String(page),
      pageSize: String(pageSize),
    });
    return this.requestJson("einvoice", `/v1/outgoing/invoices?${qs.toString()}`);
  }

  async sendDespatchReceiptAdvice(
    uuid: string,
    answerType: "AllAccepted" | "AllRejected" | "PartialAnswered",
    receiptAdviceXml: string,
    documentTemplate?: string
  ) {
    const form = new FormData();
    form.append("AnswerType", answerType);
    form.append("File", new Blob([receiptAdviceXml], { type: "application/xml" }), `receipt-${uuid}.xml`);
    if (documentTemplate) form.append("DocumentTemplate", documentTemplate);

    return this.requestJson("edespatch", `/v1/incoming/despatches/${encodeURIComponent(uuid)}/receiptadvice`, {
      method: "POST",
      body: form,
    });
  }

  async cancelVouchers(moduleName: "esmm" | "emm", uuids: string[]) {
    return this.requestJson(moduleName, "/v1/vouchers/cancel", {
      method: "POST",
      body: JSON.stringify({ uuids }),
    });
  }
}

export function createNesClient(opts?: { apiKey?: string; environment?: NesEnvironment }) {
  return new NesClient(opts);
}
