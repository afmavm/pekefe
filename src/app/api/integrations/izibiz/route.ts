import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { createIzibizClient, IzibizApiError } from "@/lib/izibiz/izibizClient";
import { createIzibizSoapClient, IzibizSoapError } from "@/lib/izibiz/izibizSoapClient";
import { describeIzibizStatus } from "@/lib/izibiz/izibizStatusMap";
import {
  getConfiguredEfaturaProvider,
  getIzibizSettings,
  isIzibizConfigured,
  IZIBIZ_TEST_ALIAS_GB,
  IZIBIZ_TEST_ALIAS_PK,
  IZIBIZ_TEST_BASE_URL,
  IZIBIZ_TEST_PORTAL_URL,
  IZIBIZ_TEST_SOAP_BASE_URL,
  IZIBIZ_TEST_VKN,
  maskIzibizSecret,
  saveConfiguredEfaturaProvider,
  saveIzibizSettings,
} from "@/lib/izibiz/izibizConfig";
import { buildUblTrInvoiceXml } from "@/lib/nes/ublTrBuilder";
import {
  issueLegalDespatchToIzibiz,
  issueLegalInvoiceToIzibiz,
  issueVoucherToIzibiz,
} from "@/lib/izibiz/izibizService";
import { resolveActiveEfaturaProvider } from "@/lib/efatura/efaturaDispatcher";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  const settings = getIzibizSettings();
  const { searchParams } = new URL(request.url);
  const withCheck = searchParams.get("check") === "true";

  let connectionStatus: any = null;
  if (withCheck && isIzibizConfigured()) {
    try {
      const client = createIzibizClient();
      connectionStatus = await client.testConnection();
    } catch (err: any) {
      connectionStatus = {
        connected: false,
        error: err?.message || "İzibiz bağlantısı doğrulanamadı.",
      };
    }
  }

  return NextResponse.json({
    configured: isIzibizConfigured(),
    activeProviderPreference: getConfiguredEfaturaProvider(),
    resolvedProvider: resolveActiveEfaturaProvider(),
    settings: {
      environment: settings.environment,
      portalUrl: settings.portalUrl,
      baseUrl: settings.baseUrl,
      soapBaseUrl: settings.soapBaseUrl,
      vkn: settings.vkn,
      aliasGb: settings.aliasGb,
      aliasPk: settings.aliasPk,
      username: settings.username,
      hasPassword: Boolean(settings.password),
      passwordMasked: maskIzibizSecret(settings.password),
      hasAccessToken: Boolean(settings.accessToken),
      accessTokenMasked: maskIzibizSecret(settings.accessToken),
      efaturaPrefix: settings.efaturaPrefix,
      earsivPrefix: settings.earsivPrefix,
      earsivInternetPrefix: settings.earsivInternetPrefix,
      edespatchPrefix: settings.edespatchPrefix,
      emmPrefix: settings.emmPrefix,
      esmmPrefix: settings.esmmPrefix,
      xsltName: settings.xsltName,
      assignNumber: settings.assignNumber,
      isDirectSend: settings.isDirectSend,
      autoIssueOnPaid: settings.autoIssueOnPaid,
      mailFlag: settings.mailFlag,
      onBehalfCustomer: settings.onBehalfCustomer,
      onBehalfChannel: settings.onBehalfChannel,
      applicationName: settings.applicationName,
      channelName: settings.channelName,
      updatedAt: settings.updatedAt,
    },
    connectionStatus,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  try {
    const body = await request.json();
    const { action = "save_settings" } = body || {};

    if (action === "set_active_provider") {
      const savedPref = saveConfiguredEfaturaProvider(body.provider);
      return NextResponse.json({
        success: true,
        activeProviderPreference: savedPref,
        resolvedProvider: resolveActiveEfaturaProvider(),
        message:
          savedPref === "izibiz"
            ? "Aktif e-Belge entegratörü İzibiz REST API olarak seçildi."
            : savedPref === "nes"
              ? "Aktif e-Belge entegratörü NES Bilgi olarak seçildi."
              : "e-Belge entegratörü otomatik seçim moduna alındı.",
      });
    }

    if (action === "apply_test_defaults") {
      const saved = saveIzibizSettings({
        environment: "test",
        portalUrl: IZIBIZ_TEST_PORTAL_URL,
        baseUrl: IZIBIZ_TEST_BASE_URL,
        soapBaseUrl: IZIBIZ_TEST_SOAP_BASE_URL,
        vkn: IZIBIZ_TEST_VKN,
        aliasGb: IZIBIZ_TEST_ALIAS_GB,
        aliasPk: IZIBIZ_TEST_ALIAS_PK,
        efaturaPrefix: "EFA",
        earsivPrefix: "TES",
        earsivInternetPrefix: "TLI",
        ...(body.username ? { username: String(body.username) } : {}),
        ...(body.password && !String(body.password).includes("••••") ? { password: String(body.password) } : {}),
      });
      if (body.activeProvider !== undefined) {
        saveConfiguredEfaturaProvider(body.activeProvider);
      }
      return NextResponse.json({
        success: true,
        message: "İzibiz Test ortamı parametreleri (VKN 4840847211, GB/PK ve EFA/TES/TLI serileri) uygulandı.",
        configured: isIzibizConfigured(),
        activeProviderPreference: getConfiguredEfaturaProvider(),
        resolvedProvider: resolveActiveEfaturaProvider(),
        settings: {
          ...saved,
          password: undefined,
          accessToken: undefined,
          passwordMasked: maskIzibizSecret(saved.password),
          accessTokenMasked: maskIzibizSecret(saved.accessToken),
        },
      });
    }

    if (action === "save_settings") {
      const saved = saveIzibizSettings({
        ...(body.environment !== undefined ? { environment: body.environment } : {}),
        ...(body.portalUrl !== undefined ? { portalUrl: String(body.portalUrl) } : {}),
        ...(body.baseUrl !== undefined ? { baseUrl: String(body.baseUrl) } : {}),
        ...(body.soapBaseUrl !== undefined ? { soapBaseUrl: String(body.soapBaseUrl) } : {}),
        ...(body.vkn !== undefined ? { vkn: String(body.vkn) } : {}),
        ...(body.aliasGb !== undefined ? { aliasGb: String(body.aliasGb) } : {}),
        ...(body.aliasPk !== undefined ? { aliasPk: String(body.aliasPk) } : {}),
        ...(body.username !== undefined ? { username: String(body.username) } : {}),
        ...(body.password !== undefined ? { password: String(body.password) } : {}),
        ...(body.accessToken !== undefined ? { accessToken: String(body.accessToken) } : {}),
        ...(body.efaturaPrefix !== undefined ? { efaturaPrefix: String(body.efaturaPrefix) } : {}),
        ...(body.earsivPrefix !== undefined ? { earsivPrefix: String(body.earsivPrefix) } : {}),
        ...(body.earsivInternetPrefix !== undefined ? { earsivInternetPrefix: String(body.earsivInternetPrefix) } : {}),
        ...(body.edespatchPrefix !== undefined ? { edespatchPrefix: String(body.edespatchPrefix) } : {}),
        ...(body.emmPrefix !== undefined ? { emmPrefix: String(body.emmPrefix) } : {}),
        ...(body.esmmPrefix !== undefined ? { esmmPrefix: String(body.esmmPrefix) } : {}),
        ...(body.xsltName !== undefined ? { xsltName: String(body.xsltName) } : {}),
        ...(body.assignNumber !== undefined ? { assignNumber: Boolean(body.assignNumber) } : {}),
        ...(body.isDirectSend !== undefined ? { isDirectSend: Boolean(body.isDirectSend) } : {}),
        ...(body.autoIssueOnPaid !== undefined ? { autoIssueOnPaid: Boolean(body.autoIssueOnPaid) } : {}),
        ...(body.mailFlag !== undefined ? { mailFlag: Boolean(body.mailFlag) } : {}),
        ...(body.onBehalfCustomer !== undefined ? { onBehalfCustomer: String(body.onBehalfCustomer) } : {}),
        ...(body.onBehalfChannel !== undefined ? { onBehalfChannel: String(body.onBehalfChannel) } : {}),
        ...(body.applicationName !== undefined ? { applicationName: String(body.applicationName) } : {}),
        ...(body.channelName !== undefined ? { channelName: String(body.channelName) } : {}),
      });

      if (body.activeProvider !== undefined) {
        saveConfiguredEfaturaProvider(body.activeProvider);
      }

      return NextResponse.json({
        success: true,
        message: "İzibiz REST & SOAP entegrasyon ayarları kaydedildi.",
        configured: isIzibizConfigured(),
        activeProviderPreference: getConfiguredEfaturaProvider(),
        resolvedProvider: resolveActiveEfaturaProvider(),
        environment: saved.environment,
        portalUrl: saved.portalUrl,
        baseUrl: saved.baseUrl,
        soapBaseUrl: saved.soapBaseUrl,
        vkn: saved.vkn,
        aliasGb: saved.aliasGb,
        aliasPk: saved.aliasPk,
        efaturaPrefix: saved.efaturaPrefix,
        earsivPrefix: saved.earsivPrefix,
        earsivInternetPrefix: saved.earsivInternetPrefix,
        passwordMasked: maskIzibizSecret(saved.password),
        accessTokenMasked: maskIzibizSecret(saved.accessToken),
      });
    }

    if (action === "test_connection") {
      const tempPassword =
        body.password && !String(body.password).includes("••••") ? String(body.password) : undefined;
      const tempToken =
        body.accessToken && !String(body.accessToken).includes("••••") ? String(body.accessToken) : undefined;

      const client = createIzibizClient({
        environment: body.environment,
        baseUrl: body.baseUrl,
        username: body.username,
        password: tempPassword,
        accessToken: tempToken,
      });
      const res = await client.testConnection();

      let soapConnected = false;
      let soapError: string | undefined;
      const soapUrlToTest = body.soapBaseUrl || getIzibizSettings().soapBaseUrl;
      const effectiveUser = body.username || getIzibizSettings().username;
      const effectivePass = tempPassword || getIzibizSettings().password;
      if (soapUrlToTest && effectiveUser && effectivePass) {
        try {
          const soap = createIzibizSoapClient({
            environment: body.environment,
            soapBaseUrl: soapUrlToTest,
            username: effectiveUser,
            password: effectivePass,
          });
          await soap.login(true);
          soapConnected = true;
        } catch (se: any) {
          soapError = se?.message || "SOAP login doğrulanamadı.";
        }
      }

      return NextResponse.json({ success: true, ...res, soapConnected, soapError });
    }

    if (action === "get_token") {
      const tempPassword =
        body.password && !String(body.password).includes("••••") ? String(body.password) : undefined;
      const client = createIzibizClient({
        environment: body.environment,
        baseUrl: body.baseUrl,
        username: body.username,
        password: tempPassword,
      });
      const auth = await client.getToken();
      const tok = String(auth.accessToken || "");
      return NextResponse.json({
        success: true,
        data: {
          accessTokenPreview: tok ? `${tok.slice(0, 12)}...${tok.slice(-6)}` : "",
          validity: auth.validity,
          customerType: auth.customerType,
          privilegesCount: Array.isArray(auth.privileges) ? auth.privileges.length : 0,
        },
      });
    }

    if (action === "validate_test_scenario") {
      const settings = getIzibizSettings();
      const client = createIzibizClient();
      const soap = createIzibizSoapClient();

      // 1. Token Al
      const auth = await client.getToken();

      // 2. e-Fatura mükellef doğrulama (4840847211)
      const testVkn = settings.vkn || IZIBIZ_TEST_VKN;
      const [tp484, soap484] = await Promise.all([
        client.queryTaxpayer(testVkn, { includeActivities: false, enforceFromGib: true }).catch(() => null),
        soap.checkUser(testVkn, "INVOICE").catch(() => null),
      ]);

      // 3. e-Arşiv UBL Şema/İzibiz Doğrulama (Alıcı 11111111111 — e-Fatura mükellefi olmayan tüketici)
      const now = new Date();
      const today = now.toISOString().split("T")[0];
      const time = now.toTimeString().split(" ")[0];
      const sampleXml = buildUblTrInvoiceXml({
        id: `${settings.earsivInternetPrefix || "TLI"}${now.getFullYear()}000000001`,
        uuid: "11111111-2222-4333-8444-555555555555",
        issueDate: today,
        issueTime: time,
        documentKind: "EARSIV",
        profileId: "EARSIVFATURA",
        invoiceTypeCode: "SATIS",
        currencyCode: "TRY",
        supplier: {
          name: "PEKEFE İSPİR YÖRESEL ÜRÜNLER",
          taxId: testVkn,
          taxOffice: "Küçükyalı Vergi Dairesi",
          address: "Çamlıca Mah. İspir/Erzurum",
          city: "Erzurum",
          district: "İspir",
          country: "Türkiye",
          website: "https://www.pekefe.com",
        },
        customer: {
          name: "Test Bireysel Tüketici",
          taxId: "11111111111",
          taxOffice: "Bireysel",
          address: "Test Mah. İstanbul",
          district: "Kadıköy",
          city: "İstanbul",
          country: "Türkiye",
        },
        items: [{ name: "İspir Dut Pekmezi 450 gr", quantity: 1, unitPriceNet: 450, vatRate: 1 }],
        integrator: "izibiz",
        sendType: "ELEKTRONIK",
        isInternetSale: true,
        internetWebsite: "https://www.pekefe.com",
        internetPaymentMethod: "KREDIKARTI/BANKAKARTI",
        internetPaymentDate: today,
        carrierName: "Yurtiçi Kargo A.Ş.",
      });

      const earchiveValidate = await client.validateEArchiveUbl(sampleXml, false).catch((e: any) => ({
        error: e?.message || "Doğrulama hatası",
      }));

      // 4. e-Fatura UBL Şema & XSLT Önizleme Doğrulama (Alıcı 4840847211 — kayıtlı e-Fatura mükellefi)
      const sampleEfaturaXml = buildUblTrInvoiceXml({
        id: `${settings.efaturaPrefix || "EFA"}${now.getFullYear()}000000001`,
        uuid: "22222222-3333-4444-8555-666666666666",
        issueDate: today,
        issueTime: time,
        documentKind: "EFATURA",
        profileId: "TEMELFATURA",
        invoiceTypeCode: "SATIS",
        currencyCode: "TRY",
        supplier: {
          name: "PEKEFE İSPİR YÖRESEL ÜRÜNLER",
          taxId: testVkn,
          taxOffice: "Küçükyalı Vergi Dairesi",
          address: "Çamlıca Mah. İspir/Erzurum",
          city: "Erzurum",
          district: "İspir",
          country: "Türkiye",
          website: "https://www.pekefe.com",
        },
        customer: {
          name: "İZİBİZ TEST ALICI",
          taxId: testVkn,
          taxOffice: "Küçükyalı Vergi Dairesi",
          address: "Maltepe / İstanbul",
          district: "Maltepe",
          city: "İstanbul",
          country: "Türkiye",
        },
        items: [{ name: "İspir Dut Pekmezi 450 gr", quantity: 1, unitPriceNet: 450, vatRate: 1 }],
      });

      const eFaturaPreview = await client
        .previewUnsavedEInvoiceUbl("html", sampleEfaturaXml, settings.xsltName || "DEFAULT")
        .then((r) => ({ ok: true, bytes: r.buffer.byteLength }))
        .catch((e: any) => ({ ok: false, error: e?.message || "e-Fatura önizleme hatası" }));

      return NextResponse.json({
        success: true,
        tokenObtained: Boolean(auth?.accessToken),
        tokenValidity: auth?.validity,
        eFaturaTestReceiver: {
          vkn: testVkn,
          soapFound: Boolean(soap484?.found),
          defaultPkAlias: soap484?.defaultPkAlias || settings.aliasPk,
          restFound: Boolean(tp484),
        },
        eArchiveValidation: earchiveValidate,
        eFaturaValidation: eFaturaPreview,
      });
    }

    if (action === "send_test_draft") {
      const settings = getIzibizSettings();
      if (settings.environment !== "test") {
        return NextResponse.json(
          { success: false, error: "Örnek test taslağı yalnızca TEST ortamında çalıştırılabilir." },
          { status: 400 }
        );
      }
      const kind: "EFATURA" | "EARSIV" = body.documentKind === "EFATURA" ? "EFATURA" : "EARSIV";
      const client = createIzibizClient();
      const testVkn = settings.vkn || IZIBIZ_TEST_VKN;
      const now = new Date();
      const today = now.toISOString().split("T")[0];
      const time = now.toTimeString().split(" ")[0];
      const seq = String(Math.floor(100000000 + Math.random() * 900000000));
      const docUuid = crypto.randomUUID();

      if (kind === "EFATURA") {
        const efPrefix = settings.efaturaPrefix || "EFA";
        const xml = buildUblTrInvoiceXml({
          id: `${efPrefix}${now.getFullYear()}${seq}`,
          uuid: docUuid,
          issueDate: today,
          issueTime: time,
          documentKind: "EFATURA",
          profileId: "TEMELFATURA",
          invoiceTypeCode: "SATIS",
          currencyCode: "TRY",
          notes: ["PEKEFE Test e-Fatura Taslak (Otomatik faturalandırmadan bağımsız)"],
          supplier: {
            name: "PEKEFE İSPİR YÖRESEL ÜRÜNLER",
            taxId: testVkn,
            taxOffice: "Küçükyalı Vergi Dairesi",
            address: "Çamlıca Mah. İspir/Erzurum",
            city: "Erzurum",
            district: "İspir",
            country: "Türkiye",
            website: "https://www.pekefe.com",
          },
          customer: {
            name: "İZİBİZ TEST ALICI A.Ş.",
            taxId: testVkn,
            taxOffice: "Küçükyalı Vergi Dairesi",
            address: "Maltepe / İstanbul",
            district: "Maltepe",
            city: "İstanbul",
            country: "Türkiye",
          },
          items: [{ name: "İspir Dut Pekmezi 450 gr (Test Kalem)", quantity: 1, unitPriceNet: 445.54, vatRate: 1 }],
          integrator: "izibiz",
        });

        const res = await client.uploadEInvoiceV1Ubl({
          xmlContent: xml,
          documentAction: "DRAFT",
          assignNumber: true,
          seriePrefix: efPrefix,
          compressed: false,
          xsltName: settings.xsltName || "DEFAULT",
        });
        const item = Array.isArray(res) ? res[0] : res;
        return NextResponse.json({
          success: true,
          documentKind: "EFATURA",
          id: item?.id,
          documentNo: item?.documentNo,
          uuid: item?.uuid || docUuid,
          status: item?.documentStatus?.label || item?.invoiceStatus || "Taslak",
          portalUrl: settings.portalUrl || IZIBIZ_TEST_PORTAL_URL,
        });
      }

      const eaPrefix = settings.earsivInternetPrefix || "TLI";
      const xmlArc = buildUblTrInvoiceXml({
        id: `${eaPrefix}${now.getFullYear()}${seq}`,
        uuid: docUuid,
        issueDate: today,
        issueTime: time,
        documentKind: "EARSIV",
        profileId: "EARSIVFATURA",
        invoiceTypeCode: "SATIS",
        currencyCode: "TRY",
        notes: ["PEKEFE Test e-Arşiv Taslak (İnternet Satışı)"],
        supplier: {
          name: "PEKEFE İSPİR YÖRESEL ÜRÜNLER",
          taxId: testVkn,
          taxOffice: "Küçükyalı Vergi Dairesi",
          address: "Çamlıca Mah. İspir/Erzurum",
          city: "Erzurum",
          district: "İspir",
          country: "Türkiye",
          website: "https://www.pekefe.com",
        },
        customer: {
          name: "Test Bireysel Tüketici",
          taxId: "11111111111",
          taxOffice: "Bireysel",
          address: "Kadıköy / İstanbul",
          district: "Kadıköy",
          city: "İstanbul",
          country: "Türkiye",
        },
        items: [{ name: "İspir Dut Pekmezi 450 gr (Test Kalem)", quantity: 1, unitPriceNet: 445.54, vatRate: 1 }],
        integrator: "izibiz",
        sendType: "ELEKTRONIK",
        isInternetSale: true,
        internetWebsite: "https://www.pekefe.com",
        internetPaymentMethod: "KREDIKARTI/BANKAKARTI",
        internetPaymentDate: today,
        carrierName: "Yurtiçi Kargo A.Ş.",
      });

      const resArc = await client.sendEArchiveUbl({
        xmlContent: xmlArc,
        documentAction: "DRAFT",
        assignNumber: true,
        seriePrefix: eaPrefix,
        compressed: false,
        xsltName: settings.xsltName || "DEFAULT",
      });
      const arcItem = Array.isArray(resArc) ? resArc[0] : resArc;
      return NextResponse.json({
        success: true,
        documentKind: "EARSIV",
        id: arcItem?.id,
        documentNo: arcItem?.documentNo,
        uuid: arcItem?.uuid || docUuid,
        status: arcItem?.documentStatus?.label || "Taslak",
        webKey: arcItem?.webKey || null,
        portalUrl: settings.portalUrl || IZIBIZ_TEST_PORTAL_URL,
      });
    }

    if (action === "refresh_token") {
      const client = createIzibizClient();
      const res = await client.refreshToken();
      return NextResponse.json({ success: true, data: res });
    }

    if (action === "check_taxpayer") {
      const identifier = body.identifier || body.vkn;
      const client = createIzibizClient();
      const soap = createIzibizSoapClient();

      const [restSettled, soapSettled] = await Promise.allSettled([
        client.queryTaxpayer(identifier, {
          includeActivities: body.includeActivities ?? true,
          enforceFromGib: body.enforceFromGib ?? true,
          documentDate: body.documentDate,
        }),
        soap.checkUser(identifier, body.documentType === "DESPATCHADVICE" ? "DESPATCHADVICE" : "INVOICE"),
      ]);

      const restData: any = restSettled.status === "fulfilled" ? restSettled.value : null;
      const soapData = soapSettled.status === "fulfilled" ? soapSettled.value : null;

      if (!restData && !soapData) {
        const firstErr = restSettled.status === "rejected" ? restSettled.reason : (soapSettled as PromiseRejectedResult).reason;
        throw firstErr;
      }

      return NextResponse.json({
        success: true,
        data: {
          ...(restData && typeof restData === "object" ? restData : {}),
          title: soapData?.title || restData?.title || restData?.name,
          isEInvoiceUser: Boolean(soapData?.isEInvoiceUser || restData?.isEInvoiceUser),
          pkAliases: soapData?.pkAliases || [],
          defaultPkAlias: soapData?.defaultPkAlias || null,
          soapUsers: soapData?.users || [],
        },
      });
    }

    if (action === "soap_check_user") {
      const soap = createIzibizSoapClient();
      const data = await soap.checkUser(
        body.identifier || body.vkn,
        body.documentType === "DESPATCHADVICE" ? "DESPATCHADVICE" : "INVOICE"
      );
      return NextResponse.json({ success: true, data });
    }

    if (action === "get_invoice_status_soap") {
      const soap = createIzibizSoapClient();
      const uuids: string[] = Array.isArray(body.uuids) ? body.uuids : body.uuid ? [body.uuid] : [];
      if (!uuids.length) {
        return NextResponse.json({ success: false, error: "En az bir UUID zorunludur." }, { status: 400 });
      }
      const items = await soap.getInvoiceStatusAll(uuids);
      const enriched = items.map((it) => ({
        ...it,
        statusLabel: describeIzibizStatus(it.status, it.direction === "IN" ? "inbox" : "outbox"),
        gibStatusLabel: describeIzibizStatus(it.gibStatusCode, "outbox"),
      }));
      return NextResponse.json({ success: true, data: enriched });
    }

    if (action === "earchive_reports") {
      const soap = createIzibizSoapClient();
      const data = await soap.getEArchiveReport({
        reportPeriod: body.reportPeriod,
        reportStatusFlag: body.reportStatusFlag,
      });
      return NextResponse.json({ success: true, data });
    }

    if (action === "read_earchive_report") {
      const soap = createIzibizSoapClient();
      if (!body.reportNo) {
        return NextResponse.json({ success: false, error: "reportNo zorunludur." }, { status: 400 });
      }
      const data = await soap.readEArchiveReport(String(body.reportNo));
      return NextResponse.json({ success: true, data });
    }

    if (action === "resend_earchive_email") {
      const soap = createIzibizSoapClient();
      const emails: string[] = Array.isArray(body.emails)
        ? body.emails
        : String(body.emails || body.email || "")
            .split(",")
            .map((e: string) => e.trim())
            .filter(Boolean);
      if (!body.uuid || emails.length === 0) {
        return NextResponse.json(
          { success: false, error: "uuid ve en az bir e-posta adresi zorunludur." },
          { status: 400 }
        );
      }
      const data = await soap.resendEArchiveEmail(String(body.uuid), emails);
      return NextResponse.json({ success: true, data });
    }

    if (action === "earchive_count") {
      const soap = createIzibizSoapClient();
      const data = await soap.getEArchiveInvoiceCount({
        issueDateStart: body.issueDateStart,
        issueDateEnd: body.issueDateEnd,
        cdateStart: body.cdateStart,
        cdateEnd: body.cdateEnd,
      });
      return NextResponse.json({ success: true, data });
    }

    if (action === "cancel_earchive_soap") {
      const soap = createIzibizSoapClient();
      if (!body.uuid) {
        return NextResponse.json({ success: false, error: "uuid zorunludur." }, { status: 400 });
      }
      const data = await soap.cancelEArchiveInvoiceSoap({
        uuid: String(body.uuid),
        invoiceId: body.invoiceId ? String(body.invoiceId) : undefined,
        deleteFlag: body.deleteFlag === "Y" ? "Y" : body.deleteFlag === "N" ? "N" : undefined,
        uploadFlag: body.uploadFlag === "Y" ? "Y" : body.uploadFlag === "N" ? "N" : undefined,
        cancelEmails: Array.isArray(body.cancelEmails) ? body.cancelEmails : undefined,
        cancelDate: body.cancelDate,
        totalAmount: body.totalAmount !== undefined ? Number(body.totalAmount) : undefined,
        cancelNote: body.cancelNote,
      });
      return NextResponse.json({ success: true, data });
    }

    if (action === "describe_status") {
      const kind = body.kind === "inbox" ? "inbox" : body.kind === "earchive" ? "earchive" : "outbox";
      return NextResponse.json({
        success: true,
        code: body.code,
        label: describeIzibizStatus(body.code, kind),
      });
    }

    if (action === "issue_order_invoice") {
      const res = await issueLegalInvoiceToIzibiz({
        orderId: body.orderId,
        invoiceId: body.invoiceId,
        forceDirectSend: body.forceDirectSend,
        forceDocumentKind:
          body.documentKind === "EFATURA" || body.documentKind === "EARSIV"
            ? body.documentKind
            : undefined,
        receiverVknOverride: body.receiverVknOverride ? String(body.receiverVknOverride) : undefined,
        source: "ADMIN_IZIBIZ_MANUAL",
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "issue_despatch") {
      const res = await issueLegalDespatchToIzibiz({
        despatchId: body.despatchId,
        forceDirectSend: body.forceDirectSend,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "issue_emm" || action === "issue_esmm") {
      const mod = action === "issue_emm" ? "emm" : "esmm";
      const data = await issueVoucherToIzibiz({
        moduleName: mod,
        recipientName: body.recipientName,
        recipientTckn: body.recipientTckn,
        recipientAddress: body.recipientAddress,
        description: body.description,
        grossAmount: Number(body.grossAmount || 0),
        stopajRate: body.stopajRate !== undefined ? Number(body.stopajRate) : undefined,
        kdvRate: body.kdvRate !== undefined ? Number(body.kdvRate) : undefined,
        forceDirectSend: body.forceDirectSend,
      });
      return NextResponse.json({ success: true, data });
    }

    const client = createIzibizClient();

    if (action === "list_einvoices") {
      const direction = body.direction === "outbox" ? "outbox" : "inbox";
      const data = await client.listEInvoices(direction, {
        page: body.page ?? 0,
        pageSize: body.pageSize ?? 25,
        startDate: body.startDate,
        endDate: body.endDate,
        status: body.status,
      });
      return NextResponse.json({ success: true, data });
    }

    if (action === "list_earchives") {
      const data =
        body.direction === "inbox"
          ? await client.listIncomingEArchives({
              page: body.page ?? 0,
              pageSize: body.pageSize ?? 25,
              startDate: body.startDate,
              endDate: body.endDate,
              documentNo: body.documentNo,
            })
          : await client.listEArchives({
              page: body.page ?? 0,
              pageSize: body.pageSize ?? 25,
              startDate: body.startDate,
              documentNo: body.documentNo,
            });
      return NextResponse.json({ success: true, data });
    }

    if (action === "list_edespatches") {
      const direction = body.direction === "inbox" ? "inbox" : "outbox";
      const data = await client.listEDespatches(direction, {
        page: body.page ?? 0,
        pageSize: body.pageSize ?? 25,
        startDate: body.startDate,
        endDate: body.endDate,
      });
      return NextResponse.json({ success: true, data });
    }

    if (action === "list_emm") {
      const data =
        body.direction === "inbox"
          ? await client.listIncomingEmm({ page: body.page ?? 0, pageSize: body.pageSize ?? 25 })
          : await client.listEmmVouchers({ page: body.page ?? 0, pageSize: body.pageSize ?? 25 });
      return NextResponse.json({ success: true, data });
    }

    if (action === "list_esmm") {
      const data =
        body.direction === "inbox"
          ? await client.listIncomingEsmm({ page: body.page ?? 0, pageSize: body.pageSize ?? 25 })
          : await client.listEsmm({ page: body.page ?? 0, pageSize: body.pageSize ?? 25 });
      return NextResponse.json({ success: true, data });
    }

    if (action === "check_status") {
      const mod = body.moduleName || "einvoice";
      const uuids: string[] = Array.isArray(body.uuids) ? body.uuids : body.uuid ? [body.uuid] : [];
      if (mod === "earchive" && body.documentNo) {
        const data = await client.queryEArchiveStatusByDocumentNo(body.documentNo);
        return NextResponse.json({ success: true, data });
      }
      if (mod === "edespatch") {
        const data = await client.checkEDespatchStatus(body.direction === "inbox" ? "inbox" : "outbox", uuids);
        return NextResponse.json({ success: true, data });
      }
      if (mod === "emm") {
        const data = await client.checkEmmStatus(uuids);
        return NextResponse.json({ success: true, data });
      }
      const data = await client.checkEInvoiceStatusBatch(body.direction === "inbox" ? "inbox" : "outbox", uuids);
      return NextResponse.json({ success: true, data });
    }

    if (action === "einvoice_answer") {
      const answer = body.answer === "REJECT" || body.answer === "RED" ? "REJECT" : "ACCEPT";
      const desc = String(body.description || body.note || "").trim();
      if (String(body.profileId || "").toUpperCase() === "TEMELFATURA") {
        return NextResponse.json(
          { success: false, error: "TEMELFATURA profilindeki faturalara uygulama yanıtı (ACCEPT/REJECT) gönderilemez; yalnızca TICARIFATURA yanıtlanabilir." },
          { status: 400 }
        );
      }
      if (answer === "REJECT" && !desc) {
        return NextResponse.json(
          { success: false, error: "Ticari e-Fatura reddi (REJECT) için ret açıklaması (description) zorunludur." },
          { status: 400 }
        );
      }
      if (body.issueDate) {
        const issuedMs = new Date(body.issueDate).getTime();
        if (!Number.isNaN(issuedMs)) {
          const diffDays = (Date.now() - issuedMs) / 86400000;
          if (diffDays > 8) {
            return NextResponse.json(
              { success: false, error: "Ticari fatura uygulama yanıtı belge düzenleme tarihinden itibaren en geç 8 gün içinde gönderilebilir." },
              { status: 400 }
            );
          }
        }
      }
      const data = await client.respondIncomingEInvoice(body.id, answer, desc || undefined);
      return NextResponse.json({ success: true, data });
    }

    if (action === "mark_read_flag") {
      const items = Array.isArray(body.items) ? body.items : [{ id: body.id, documentUuid: body.uuid }];
      const data =
        body.moduleName === "edespatch"
          ? await client.markEDespatchReadFlag(body.flagType || "erp", body.status || "READ", items)
          : await client.markEInvoiceInboxReadFlag(body.flagType || "erp", body.status || "READ", items);
      return NextResponse.json({ success: true, data });
    }

    if (action === "cancel_earchive") {
      const data = await client.cancelEArchiveViaV2(body.uuids || []);
      return NextResponse.json({ success: true, data });
    }

    if (action === "cancel_emm") {
      const data = await client.cancelEmm(body.items || (body.uuids || []).map((uuid: string) => ({ uuid, deleteDocument: false })));
      return NextResponse.json({ success: true, data });
    }

    if (action === "emm_send_sms") {
      const data = await client.sendEmmSmsCode({
        phoneNumber: body.phoneNumber,
        amount: body.amount,
        documentNo: body.documentNo,
      });
      return NextResponse.json({ success: true, data });
    }

    if (action === "emm_verify_sms") {
      const data = await client.verifyEmmSmsCode({
        phoneNumber: body.phoneNumber,
        code: body.code,
      });
      return NextResponse.json({ success: true, data });
    }

    if (action === "list_series") {
      const [einvoice, earchive, emm, esmm] = await Promise.all([
        client.getEInvoiceSeriesMe().catch(() => null),
        client.getEArchiveSeriesMe().catch(() => null),
        client.getEmmSeries().catch(() => null),
        client.getEsmmSeries().catch(() => null),
      ]);
      return NextResponse.json({ success: true, data: { einvoice, earchive, emm, esmm } });
    }

    if (action === "list_tariffs") {
      const [tariffs, systemProducts, productFees] = await Promise.all([
        client.listTariffs().catch(() => null),
        client.getBundleSystemProducts().catch(() => null),
        client.getBundleProductFees().catch(() => null),
      ]);
      return NextResponse.json({ success: true, data: { tariffs, systemProducts, productFees } });
    }

    return NextResponse.json({ error: `Bilinmeyen İzibiz işlemi: ${action}` }, { status: 400 });
  } catch (err: any) {
    const status = err instanceof IzibizApiError ? err.status || 500 : 500;
    console.error("[API /integrations/izibiz ERROR]:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "İzibiz REST/SOAP işlemi başarısız.",
        code:
          err instanceof IzibizApiError
            ? err.code
            : err instanceof IzibizSoapError
              ? err.code
              : undefined,
        details: err instanceof IzibizApiError ? err.details : undefined,
      },
      { status }
    );
  }
}
