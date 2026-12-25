import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { createIzibizClient, IzibizApiError } from "@/lib/izibiz/izibizClient";
import {
  getConfiguredEfaturaProvider,
  getIzibizSettings,
  isIzibizConfigured,
  maskIzibizSecret,
  saveConfiguredEfaturaProvider,
  saveIzibizSettings,
} from "@/lib/izibiz/izibizConfig";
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
      baseUrl: settings.baseUrl,
      username: settings.username,
      hasPassword: Boolean(settings.password),
      passwordMasked: maskIzibizSecret(settings.password),
      hasAccessToken: Boolean(settings.accessToken),
      accessTokenMasked: maskIzibizSecret(settings.accessToken),
      efaturaPrefix: settings.efaturaPrefix,
      earsivPrefix: settings.earsivPrefix,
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

    if (action === "save_settings") {
      const saved = saveIzibizSettings({
        ...(body.environment !== undefined ? { environment: body.environment } : {}),
        ...(body.baseUrl !== undefined ? { baseUrl: String(body.baseUrl) } : {}),
        ...(body.username !== undefined ? { username: String(body.username) } : {}),
        ...(body.password !== undefined ? { password: String(body.password) } : {}),
        ...(body.accessToken !== undefined ? { accessToken: String(body.accessToken) } : {}),
        ...(body.efaturaPrefix !== undefined ? { efaturaPrefix: String(body.efaturaPrefix) } : {}),
        ...(body.earsivPrefix !== undefined ? { earsivPrefix: String(body.earsivPrefix) } : {}),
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
      });

      if (body.activeProvider !== undefined) {
        saveConfiguredEfaturaProvider(body.activeProvider);
      }

      return NextResponse.json({
        success: true,
        message: "İzibiz REST API entegrasyon ayarları kaydedildi.",
        configured: isIzibizConfigured(),
        activeProviderPreference: getConfiguredEfaturaProvider(),
        resolvedProvider: resolveActiveEfaturaProvider(),
        environment: saved.environment,
        baseUrl: saved.baseUrl,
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
      return NextResponse.json({ success: true, ...res });
    }

    if (action === "refresh_token") {
      const client = createIzibizClient();
      const res = await client.refreshToken();
      return NextResponse.json({ success: true, data: res });
    }

    if (action === "check_taxpayer") {
      const client = createIzibizClient();
      const data = await client.queryTaxpayer(body.identifier || body.vkn, {
        includeActivities: body.includeActivities ?? true,
        enforceFromGib: body.enforceFromGib ?? true,
        documentDate: body.documentDate,
      });
      return NextResponse.json({ success: true, data });
    }

    if (action === "issue_order_invoice") {
      const res = await issueLegalInvoiceToIzibiz({
        orderId: body.orderId,
        invoiceId: body.invoiceId,
        forceDirectSend: body.forceDirectSend,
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
      const data = await client.respondIncomingEInvoice(body.id, answer, body.description || body.note);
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
        error: err?.message || "İzibiz REST API işlemi başarısız.",
        code: err instanceof IzibizApiError ? err.code : undefined,
        details: err instanceof IzibizApiError ? err.details : undefined,
      },
      { status }
    );
  }
}
