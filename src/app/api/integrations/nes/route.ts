import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { createNesClient, NesApiError } from "@/lib/nes/nesClient";
import { getNesSettings, isNesConfigured, maskNesApiKey, saveNesSettings } from "@/lib/nes/nesConfig";
import { issueLegalDespatchToNes, issueLegalInvoiceForOrder, issueVoucherToNes } from "@/lib/nes/nesService";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) return auth.response;

  const settings = getNesSettings();
  const { searchParams } = new URL(request.url);
  const withCheck = searchParams.get("check") === "true";

  let connectionStatus: any = null;
  if (withCheck && isNesConfigured()) {
    try {
      const client = createNesClient();
      connectionStatus = await client.testConnection();
    } catch (err: any) {
      connectionStatus = {
        connected: false,
        error: err?.message || "Bağlantı doğrulanamadı.",
      };
    }
  }

  return NextResponse.json({
    configured: isNesConfigured(),
    settings: {
      apiKeyMasked: maskNesApiKey(settings.apiKey),
      hasApiKey: Boolean(settings.apiKey),
      environment: settings.environment,
      senderAlias: settings.senderAlias,
      despatchSenderAlias: settings.despatchSenderAlias,
      branchCode: settings.branchCode,
      sourceApp: settings.sourceApp,
      isDirectSend: settings.isDirectSend,
      autoIssueOnPaid: settings.autoIssueOnPaid,
      autoSendCustomerEmail: settings.autoSendCustomerEmail,
      efaturaTemplate: settings.efaturaTemplate,
      earsivTemplate: settings.earsivTemplate,
      edespatchTemplate: settings.edespatchTemplate,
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

    if (action === "save_settings") {
      const saved = saveNesSettings({
        ...(body.apiKey !== undefined ? { apiKey: String(body.apiKey) } : {}),
        ...(body.environment !== undefined ? { environment: body.environment } : {}),
        ...(body.senderAlias !== undefined ? { senderAlias: String(body.senderAlias) } : {}),
        ...(body.despatchSenderAlias !== undefined ? { despatchSenderAlias: String(body.despatchSenderAlias) } : {}),
        ...(body.branchCode !== undefined ? { branchCode: String(body.branchCode) } : {}),
        ...(body.sourceApp !== undefined ? { sourceApp: String(body.sourceApp) } : {}),
        ...(body.isDirectSend !== undefined ? { isDirectSend: Boolean(body.isDirectSend) } : {}),
        ...(body.autoIssueOnPaid !== undefined ? { autoIssueOnPaid: Boolean(body.autoIssueOnPaid) } : {}),
        ...(body.autoSendCustomerEmail !== undefined ? { autoSendCustomerEmail: Boolean(body.autoSendCustomerEmail) } : {}),
        ...(body.efaturaTemplate !== undefined ? { efaturaTemplate: String(body.efaturaTemplate) } : {}),
        ...(body.earsivTemplate !== undefined ? { earsivTemplate: String(body.earsivTemplate) } : {}),
        ...(body.edespatchTemplate !== undefined ? { edespatchTemplate: String(body.edespatchTemplate) } : {}),
      });

      return NextResponse.json({
        success: true,
        message: "NES Bilgi entegrasyon ayarları kaydedildi.",
        configured: isNesConfigured(),
        environment: saved.environment,
        apiKeyMasked: maskNesApiKey(saved.apiKey),
      });
    }

    if (action === "test_connection") {
      const tempKey = body.apiKey && !String(body.apiKey).includes("••••") ? String(body.apiKey) : undefined;
      const client = createNesClient({
        apiKey: tempKey,
        environment: body.environment,
      });
      const res = await client.testConnection();
      return NextResponse.json({ success: true, ...res });
    }

    if (action === "check_taxpayer") {
      const client = createNesClient();
      const [einvoice, edespatch] = await Promise.all([
        client.checkEInvoiceTaxpayer(body.identifier, body.aliasType || "Pk"),
        client.checkEDespatchTaxpayer(body.identifier, body.aliasType || "Pk").catch(() => null),
      ]);
      return NextResponse.json({ success: true, einvoice, edespatch });
    }

    if (action === "issue_order_invoice") {
      const res = await issueLegalInvoiceForOrder({
        orderId: body.orderId,
        invoiceId: body.invoiceId,
        forceDirectSend: body.forceDirectSend,
        source: "ADMIN_NES_MANUAL",
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "issue_despatch") {
      const res = await issueLegalDespatchToNes({
        despatchId: body.despatchId,
        forceDirectSend: body.forceDirectSend,
      });
      return NextResponse.json(res, { status: res.success ? 200 : 400 });
    }

    if (action === "send_draft") {
      const client = createNesClient();
      const res = await client.sendDrafts(body.moduleName || "einvoice", body.uuids || []);
      return NextResponse.json({ success: true, data: res });
    }

    if (action === "cancel_earchive") {
      const client = createNesClient();
      const res = await client.cancelEArchiveInvoices(body.uuids || []);
      return NextResponse.json({ success: true, data: res });
    }

    if (action === "list_incoming") {
      const client = createNesClient();
      const res = await client.listIncomingEInvoices(body.page || 1, body.pageSize || 20);
      return NextResponse.json({ success: true, data: res });
    }

    if (action === "incoming_answer") {
      const client = createNesClient();
      const res = await client.sendEInvoiceAnswer(body.uuid, body.answer || "KABUL", body.note);
      return NextResponse.json({ success: true, data: res });
    }

    if (action === "issue_esmm" || action === "issue_emm") {
      const mod = action === "issue_emm" ? "emm" : "esmm";
      const res = await issueVoucherToNes({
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
      return NextResponse.json({ success: true, data: res });
    }

    return NextResponse.json({ error: `Bilinmeyen işlem: ${action}` }, { status: 400 });
  } catch (err: any) {
    const status = err instanceof NesApiError ? err.status || 500 : 500;
    console.error("[API /integrations/nes ERROR]:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "NES API işlemi başarısız.",
        details: err instanceof NesApiError ? err.details : undefined,
      },
      { status }
    );
  }
}
