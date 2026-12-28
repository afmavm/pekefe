import { getIzibizSettings, getIzibizSoapBaseUrl, type IzibizEnvironment } from "./izibizConfig";

export interface IzibizCheckUserItem {
  identifier: string;
  alias: string;
  title: string;
  type: string;
  registerTime?: string;
  unit: "GB" | "PK" | string;
  aliasCreationTime?: string;
  accountType?: string;
  deleted?: string;
  documentType?: string;
}

export interface IzibizSoapStatusItem {
  id?: string;
  uuid?: string;
  status?: string;
  statusDescription?: string;
  gibStatusCode?: string;
  gibStatusDescription?: string;
  responseCode?: string;
  responseDesc?: string;
  gtbRefNo?: string;
  gtbGcbTescilNo?: string;
  gtbFiiliIhracatTarihi?: string;
  envelopeIdentifier?: string;
  direction?: string;
}

export interface IzibizEArchiveReportItem {
  reportNo: string;
  reportPeriod?: string;
  reportStatus?: string;
  reportSubStatus?: string;
}

interface CachedSoapSession {
  sessionId: string;
  expiresAtMs: number;
}

// AuthenticationWS.Login SESSION_ID 8 saat aktif kalır (dokümantasyon: 8 saat -> güvenli 7.5 saat cache)
const soapSessionCache = new Map<string, CachedSoapSession>();

function escXml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function decodeXmlEntities(v: string): string {
  return v
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function extractTagValue(xml: string, tagName: string): string | undefined {
  const re = new RegExp(`<(?:[\\w-]+:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?${tagName}>`, "i");
  const m = xml.match(re);
  return m ? decodeXmlEntities(m[1].trim()) : undefined;
}

function extractAllBlocks(xml: string, tagName: string): string[] {
  const re = new RegExp(`<(?:[\\w-]+:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?${tagName}>`, "gi");
  const out: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) {
    out.push(match[0]);
  }
  return out;
}

function extractAttr(tagXml: string, attrName: string): string | undefined {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*"([^"]*)"`, "i");
  return tagXml.match(re)?.[1];
}

export class IzibizSoapError extends Error {
  code?: string;
  raw?: string;

  constructor(message: string, code?: string, raw?: string) {
    super(message);
    this.name = "IzibizSoapError";
    this.code = code;
    this.raw = raw;
  }
}

export class IzibizSoapClient {
  private envOverride?: IzibizEnvironment;
  private soapBaseOverride?: string;
  private usernameOverride?: string;
  private passwordOverride?: string;

  constructor(opts?: {
    environment?: IzibizEnvironment;
    soapBaseUrl?: string;
    username?: string;
    password?: string;
  }) {
    this.envOverride = opts?.environment;
    this.soapBaseOverride = opts?.soapBaseUrl;
    this.usernameOverride = opts?.username;
    this.passwordOverride = opts?.password;
  }

  private getCtx() {
    const cfg = getIzibizSettings();
    const environment = this.envOverride ?? cfg.environment;
    const soapBaseUrl = getIzibizSoapBaseUrl(environment, this.soapBaseOverride ?? cfg.soapBaseUrl);
    if (!soapBaseUrl) {
      throw new IzibizSoapError("İzibiz SOAP Web Servis Base URL tanımlı değil.");
    }
    const username = (this.usernameOverride ?? cfg.username).trim();
    const password = (this.passwordOverride ?? cfg.password).trim();
    if (!username || !password) {
      throw new IzibizSoapError("İzibiz SOAP servisleri (CheckUser / Raporlama) için kullanıcı adı ve şifre zorunludur.");
    }
    return {
      cfg,
      environment,
      soapBaseUrl,
      username,
      password,
      applicationName: cfg.applicationName || "PEKEFE-ERP-v1",
      channelName: cfg.channelName || "PEKEFE",
    };
  }

  private async postSoap(servicePath: string, bodyInnerXml: string, soapAction = ""): Promise<string> {
    const { soapBaseUrl } = this.getCtx();
    const cleanPath = servicePath.startsWith("/") ? servicePath : `/${servicePath}`;
    const url = `${soapBaseUrl}${cleanPath}`;

    const envelope = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:wsdl="http://schemas.i2i.com/ei/wsdl">
  <soapenv:Header/>
  <soapenv:Body>
    ${bodyInnerXml}
  </soapenv:Body>
</soapenv:Envelope>`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/xml; charset=utf-8",
        ...(soapAction ? { SOAPAction: soapAction } : {}),
      },
      body: envelope,
      signal: AbortSignal.timeout(25000),
    });

    const xmlText = await res.text();
    const faultString = extractTagValue(xmlText, "faultstring") || extractTagValue(xmlText, "ERROR_SHORT_DESC");
    const faultCode = extractTagValue(xmlText, "ERROR_CODE") || extractTagValue(xmlText, "faultcode");

    if (!res.ok || faultString) {
      throw new IzibizSoapError(
        faultString ? `${faultCode ? `[${faultCode}] ` : ""}${faultString}` : `SOAP hatası (HTTP ${res.status})`,
        faultCode,
        xmlText
      );
    }

    return xmlText;
  }

  /**
   * AuthenticationWS.Login -> SESSION_ID alır (dokümana göre 8 saat geçerlidir).
   */
  async login(forceFresh = false): Promise<string> {
    const { soapBaseUrl, username, password, applicationName, channelName } = this.getCtx();
    const key = `${soapBaseUrl}::${username}`;
    const cached = soapSessionCache.get(key);
    if (!forceFresh && cached && cached.expiresAtMs - Date.now() > 10 * 60 * 1000) {
      return cached.sessionId;
    }

    const txn = `TXN-${Date.now()}`;
    const xml = await this.postSoap(
      "/AuthenticationWS",
      `<wsdl:LoginRequest>
        <REQUEST_HEADER>
          <CLIENT_TXN_ID>${escXml(txn)}</CLIENT_TXN_ID>
          <APPLICATION_NAME>${escXml(applicationName)}</APPLICATION_NAME>
          <CHANNEL_NAME>${escXml(channelName)}</CHANNEL_NAME>
        </REQUEST_HEADER>
        <USER_NAME>${escXml(username)}</USER_NAME>
        <PASSWORD>${escXml(password)}</PASSWORD>
      </wsdl:LoginRequest>`
    );

    const sessionId = extractTagValue(xml, "SESSION_ID");
    if (!sessionId) {
      throw new IzibizSoapError("AuthenticationWS.Login yanıtında SESSION_ID dönmedi.", undefined, xml);
    }

    // 7.5 saat cache (resmî 8 saat süresinin güvenle altında)
    soapSessionCache.set(key, {
      sessionId,
      expiresAtMs: Date.now() + 7.5 * 60 * 60 * 1000,
    });
    return sessionId;
  }

  /**
   * AuthenticationWS.CheckUser — Tekil VKN/TCKN için GİB e-Fatura / e-İrsaliye mükellefi ve PK/GB etiket sorgusu.
   * (`dev.izibiz.com.tr` dokümantasyonuna göre tekil CheckUser servisi yalnızca AuthenticationWS altındadır.)
   */
  async checkUser(
    identifier: string,
    documentType: "INVOICE" | "DESPATCHADVICE" = "INVOICE"
  ): Promise<{
    found: boolean;
    isEInvoiceUser: boolean;
    identifier: string;
    title?: string;
    users: IzibizCheckUserItem[];
    pkAliases: string[];
    defaultPkAlias?: string;
  }> {
    const cleanId = String(identifier || "").replace(/\D/g, "");
    if (cleanId.length !== 10 && cleanId.length !== 11) {
      return { found: false, isEInvoiceUser: false, identifier: cleanId, users: [], pkAliases: [] };
    }

    const { applicationName, channelName } = this.getCtx();
    const run = async (sessionId: string) =>
      this.postSoap(
        "/AuthenticationWS",
        `<wsdl:CheckUserRequest>
          <REQUEST_HEADER>
            <SESSION_ID>${escXml(sessionId)}</SESSION_ID>
            <CLIENT_TXN_ID>CHK-${Date.now()}</CLIENT_TXN_ID>
            <APPLICATION_NAME>${escXml(applicationName)}</APPLICATION_NAME>
            <CHANNEL_NAME>${escXml(channelName)}</CHANNEL_NAME>
          </REQUEST_HEADER>
          <USER>
            <IDENTIFIER>${escXml(cleanId)}</IDENTIFIER>
            <DOCUMENT_TYPE>${documentType}</DOCUMENT_TYPE>
          </USER>
        </wsdl:CheckUserRequest>`
      );

    let sessionId = await this.login(false);
    let xml: string;
    try {
      xml = await run(sessionId);
    } catch (err: any) {
      if (String(err?.message || "").toLowerCase().includes("session")) {
        sessionId = await this.login(true);
        xml = await run(sessionId);
      } else {
        throw err;
      }
    }

    const blocks = extractAllBlocks(xml, "USER");
    const users: IzibizCheckUserItem[] = blocks
      .map((b) => ({
        identifier: extractTagValue(b, "IDENTIFIER") || cleanId,
        alias: extractTagValue(b, "ALIAS") || "",
        title: extractTagValue(b, "TITLE") || "",
        type: extractTagValue(b, "TYPE") || "",
        registerTime: extractTagValue(b, "REGISTER_TIME"),
        unit: extractTagValue(b, "UNIT") || "",
        aliasCreationTime: extractTagValue(b, "ALIAS_CREATION_TIME"),
        accountType: extractTagValue(b, "ACCOUNT_TYPE"),
        deleted: extractTagValue(b, "DELETED"),
        documentType: extractTagValue(b, "DOCUMENT_TYPE") || documentType,
      }))
      .filter((u) => u.alias && String(u.deleted || "").toUpperCase() !== "Y");

    const pkAliases = users
      .filter((u) => String(u.unit || "").toUpperCase() === "PK" || u.alias.toLowerCase().includes("pk"))
      .map((u) => u.alias);

    const cfgPk = getIzibizSettings().aliasPk?.toLowerCase();
    const preferredPk =
      (cfgPk && pkAliases.find((a) => a.toLowerCase() === cfgPk)) ||
      pkAliases.find((a) => a.toLowerCase().includes("defaultpk@")) ||
      pkAliases[0] ||
      users[0]?.alias;

    return {
      found: users.length > 0,
      isEInvoiceUser: users.length > 0,
      identifier: cleanId,
      title: users[0]?.title || undefined,
      users,
      pkAliases,
      defaultPkAlias: preferredPk,
    };
  }

  /**
   * EInvoiceWS.GetInvoiceStatusAll — GİB durum kodu, ticari yanıt ve İhracat GTB alanlarını (GTB_REFNO vb.) döner.
   */
  async getInvoiceStatusAll(uuids: string[]): Promise<IzibizSoapStatusItem[]> {
    const { applicationName, channelName } = this.getCtx();
    const sessionId = await this.login(false);
    const uuidXml = uuids.map((u) => `<UUID>${escXml(u)}</UUID>`).join("\n");

    const xml = await this.postSoap(
      "/EInvoiceWS",
      `<wsdl:GetInvoiceStatusAllRequest>
        <REQUEST_HEADER>
          <SESSION_ID>${escXml(sessionId)}</SESSION_ID>
          <CLIENT_TXN_ID>STAT-${Date.now()}</CLIENT_TXN_ID>
          <APPLICATION_NAME>${escXml(applicationName)}</APPLICATION_NAME>
          <CHANNEL_NAME>${escXml(channelName)}</CHANNEL_NAME>
        </REQUEST_HEADER>
        ${uuidXml}
      </wsdl:GetInvoiceStatusAllRequest>`
    );

    return extractAllBlocks(xml, "INVOICE_STATUS").map((b) => ({
      id: extractAttr(b, "ID") || extractTagValue(b, "ID"),
      uuid: extractAttr(b, "UUID") || extractTagValue(b, "UUID"),
      status: extractTagValue(b, "STATUS"),
      statusDescription: extractTagValue(b, "STATUS_DESCRIPTION"),
      gibStatusCode: extractTagValue(b, "GIB_STATUS_CODE"),
      gibStatusDescription: extractTagValue(b, "GIB_STATUS_DESCRIPTION"),
      responseCode: extractTagValue(b, "RESPONSE_CODE"),
      responseDesc: extractTagValue(b, "RESPONSE_DESC"),
      gtbRefNo: extractTagValue(b, "GTB_REFNO"),
      gtbGcbTescilNo: extractTagValue(b, "GTB_GCB_TESCILNO"),
      gtbFiiliIhracatTarihi: extractTagValue(b, "GTB_FIILI_IHRACAT_TARIHI"),
      envelopeIdentifier: extractTagValue(b, "ENVELOPE_IDENTIFIER"),
      direction: extractTagValue(b, "DIRECTION"),
    }));
  }

  /**
   * EArchiveWS.GetEArchiveReport — GİB'e iletilen e-Arşiv rapor listesini döner (SOAP'a özel).
   */
  async getEArchiveReport(params: { reportPeriod?: string; reportStatusFlag?: "Y" | "N" }): Promise<IzibizEArchiveReportItem[]> {
    const { applicationName, channelName } = this.getCtx();
    const sessionId = await this.login(false);

    const xml = await this.postSoap(
      "/EIArchiveWS/EFaturaArchive",
      `<wsdl:GetEArchiveReportRequest>
        <REQUEST_HEADER>
          <SESSION_ID>${escXml(sessionId)}</SESSION_ID>
          <CLIENT_TXN_ID>REP-${Date.now()}</CLIENT_TXN_ID>
          <APPLICATION_NAME>${escXml(applicationName)}</APPLICATION_NAME>
          <CHANNEL_NAME>${escXml(channelName)}</CHANNEL_NAME>
          <COMPRESSED>N</COMPRESSED>
        </REQUEST_HEADER>
        ${params.reportPeriod ? `<REPORT_PERIOD>${escXml(params.reportPeriod)}</REPORT_PERIOD>` : ""}
        ${params.reportStatusFlag ? `<REPORT_STATUS_FLAG>${escXml(params.reportStatusFlag)}</REPORT_STATUS_FLAG>` : ""}
      </wsdl:GetEArchiveReportRequest>`
    );

    return extractAllBlocks(xml, "REPORT").map((b) => ({
      reportNo: extractTagValue(b, "REPORT_NO") || "",
      reportPeriod: extractTagValue(b, "REPORT_PERIOD"),
      reportStatus: extractTagValue(b, "REPORT_STATUS"),
      reportSubStatus: extractTagValue(b, "REPORT_SUB_STATUS"),
    }));
  }

  /**
   * EArchiveWS.ReadEArchiveReport — İmzalı GİB e-Arşiv rapor XML'ini döner (SOAP'a özel).
   */
  async readEArchiveReport(reportNo: string): Promise<{ reportNo: string; contentBase64?: string }> {
    const { applicationName, channelName } = this.getCtx();
    const sessionId = await this.login(false);

    const xml = await this.postSoap(
      "/EIArchiveWS/EFaturaArchive",
      `<wsdl:ReadEArchiveReportRequest>
        <REQUEST_HEADER>
          <SESSION_ID>${escXml(sessionId)}</SESSION_ID>
          <CLIENT_TXN_ID>READREP-${Date.now()}</CLIENT_TXN_ID>
          <APPLICATION_NAME>${escXml(applicationName)}</APPLICATION_NAME>
          <CHANNEL_NAME>${escXml(channelName)}</CHANNEL_NAME>
          <COMPRESSED>N</COMPRESSED>
        </REQUEST_HEADER>
        <RAPOR_NO>${escXml(reportNo)}</RAPOR_NO>
      </wsdl:ReadEArchiveReportRequest>`
    );

    return {
      reportNo,
      contentBase64: extractTagValue(xml, "EARCHIVEREPORT") || extractTagValue(xml, "CONTENT"),
    };
  }

  /**
   * EArchiveWS.GetEmailEarchiveInvoice — Kesilmiş e-Arşiv faturasını ek alıcı e-postalarına tekrar gönderir (SOAP'a özel).
   */
  async resendEArchiveEmail(uuid: string, emails: string[]): Promise<{ returnCode?: string; raw: string }> {
    const { applicationName, channelName } = this.getCtx();
    const sessionId = await this.login(false);

    const xml = await this.postSoap(
      "/EIArchiveWS/EFaturaArchive",
      `<wsdl:GetEmailEarchiveInvoiceRequest>
        <REQUEST_HEADER>
          <SESSION_ID>${escXml(sessionId)}</SESSION_ID>
          <CLIENT_TXN_ID>MAIL-${Date.now()}</CLIENT_TXN_ID>
          <APPLICATION_NAME>${escXml(applicationName)}</APPLICATION_NAME>
          <CHANNEL_NAME>${escXml(channelName)}</CHANNEL_NAME>
        </REQUEST_HEADER>
        <FATURA_UUID>${escXml(uuid)}</FATURA_UUID>
        <EMAIL>${escXml(emails.join(","))}</EMAIL>
      </wsdl:GetEmailEarchiveInvoiceRequest>`
    );

    return { returnCode: extractTagValue(xml, "RETURN_CODE"), raw: xml };
  }

  /**
   * EArchiveWS.EArchiveInvoiceCount — Tarih aralığına göre e-Arşiv fatura adet sorgulama (SOAP'a özel).
   */
  async getEArchiveInvoiceCount(params?: {
    issueDateStart?: string;
    issueDateEnd?: string;
    cdateStart?: string;
    cdateEnd?: string;
  }): Promise<{ count?: number; raw: string }> {
    const { applicationName, channelName } = this.getCtx();
    const sessionId = await this.login(false);

    const xml = await this.postSoap(
      "/EIArchiveWS/EFaturaArchive",
      `<wsdl:EArchiveInvoiceCountRequest>
        <REQUEST_HEADER>
          <SESSION_ID>${escXml(sessionId)}</SESSION_ID>
          <CLIENT_TXN_ID>CNT-${Date.now()}</CLIENT_TXN_ID>
          <APPLICATION_NAME>${escXml(applicationName)}</APPLICATION_NAME>
          <CHANNEL_NAME>${escXml(channelName)}</CHANNEL_NAME>
        </REQUEST_HEADER>
        ${params?.issueDateStart ? `<ISSUE_DATE_START>${escXml(params.issueDateStart)}</ISSUE_DATE_START>` : ""}
        ${params?.issueDateEnd ? `<ISSUE_DATE_END>${escXml(params.issueDateEnd)}</ISSUE_DATE_END>` : ""}
        ${params?.cdateStart ? `<CDATE_START>${escXml(params.cdateStart)}</CDATE_START>` : ""}
        ${params?.cdateEnd ? `<CDATE_END>${escXml(params.cdateEnd)}</CDATE_END>` : ""}
      </wsdl:EArchiveInvoiceCountRequest>`
    );

    const countStr = extractTagValue(xml, "COUNT") || extractTagValue(xml, "INVOICE_COUNT");
    return {
      count: countStr !== undefined ? Number(countStr) : undefined,
      raw: xml,
    };
  }

  /**
   * EArchiveWS.CancelEArchiveInvoice — İptal, e-posta bilgilendirme ve raporlanmamış faturayı silme (DELETE_FLAG=Y).
   */
  async cancelEArchiveInvoiceSoap(params: {
    uuid: string;
    invoiceId?: string;
    deleteFlag?: "Y" | "N";
    uploadFlag?: "Y" | "N";
    cancelEmails?: string[];
    cancelDate?: string;
    totalAmount?: number;
    cancelNote?: string;
  }) {
    const { applicationName, channelName } = this.getCtx();
    const sessionId = await this.login(false);

    const xml = await this.postSoap(
      "/EIArchiveWS/EFaturaArchive",
      `<wsdl:CancelEArchiveInvoiceRequest>
        <REQUEST_HEADER>
          <SESSION_ID>${escXml(sessionId)}</SESSION_ID>
          <CLIENT_TXN_ID>CANC-${Date.now()}</CLIENT_TXN_ID>
          <APPLICATION_NAME>${escXml(applicationName)}</APPLICATION_NAME>
          <CHANNEL_NAME>${escXml(channelName)}</CHANNEL_NAME>
        </REQUEST_HEADER>
        <CancelEArsivInvoiceContent>
          <FATURA_UUID>${escXml(params.uuid)}</FATURA_UUID>
          ${params.invoiceId ? `<FATURA_ID>${escXml(params.invoiceId)}</FATURA_ID>` : ""}
          ${params.uploadFlag ? `<UPLOAD_FLAG>${params.uploadFlag}</UPLOAD_FLAG>` : ""}
          ${params.deleteFlag ? `<DELETE_FLAG>${params.deleteFlag}</DELETE_FLAG>` : ""}
          ${params.cancelEmails?.length ? `<EARSIV_CANCEL_EMAIL>${escXml(params.cancelEmails.join(","))}</EARSIV_CANCEL_EMAIL>` : ""}
          ${params.cancelDate ? `<IPTAL_TARIHI>${escXml(params.cancelDate)}</IPTAL_TARIHI>` : ""}
          ${params.totalAmount !== undefined ? `<TOPLAM_TUTAR>${Number(params.totalAmount).toFixed(2)}</TOPLAM_TUTAR>` : ""}
          ${params.cancelNote ? `<IPTAL_NOTU>${escXml(params.cancelNote)}</IPTAL_NOTU>` : ""}
        </CancelEArsivInvoiceContent>
      </wsdl:CancelEArchiveInvoiceRequest>`
    );

    return {
      returnCode: extractTagValue(xml, "RETURN_CODE"),
      raw: xml,
    };
  }
}

export function createIzibizSoapClient(opts?: {
  environment?: IzibizEnvironment;
  soapBaseUrl?: string;
  username?: string;
  password?: string;
}) {
  return new IzibizSoapClient(opts);
}
