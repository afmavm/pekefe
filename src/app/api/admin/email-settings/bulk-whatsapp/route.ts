import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { withRateLimit } from "@/lib/rate-limit";
import { prisma, withTimeout } from "@/lib/prisma";
import { getLiveEnv } from "@/lib/env-helper";
import { WhatsAppNotificationService } from "@/lib/whatsapp-service";
import {
  addWhatsAppOptOut,
  appendWhatsAppBroadcastLog,
  getWhatsAppBroadcastLogs,
  getWhatsAppOptOuts,
  getWhatsAppOptOutSet,
  removeWhatsAppOptOut,
} from "@/lib/whatsapp-broadcast";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_RECIPIENTS_PER_BATCH = 50;

interface RecipientInput {
  phone: string;
  name?: string;
}

function resolveBodyParamsForRecipient(rawParams: string[], recipientName: string): string[] {
  const cleanName = WhatsAppNotificationService.sanitizeTemplateParam(
    recipientName,
    "Değerli Müşterimiz",
    60
  );
  return rawParams.map((p) =>
    String(p ?? "")
      .replace(/\{MUSTERI_ADI\}|\{\{NAME\}\}/gi, cleanName)
      .trim()
  );
}

/**
 * GET /api/admin/email-settings/bulk-whatsapp
 * Alıcı rehberini (CurrentAccount carileri + opt-out durumu) ve geçmiş kampanya kayıtlarını döner.
 */
export const GET = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const accounts = await withTimeout(
        prisma.currentAccount.findMany({
          where: { phone: { not: null } },
          select: {
            id: true,
            name: true,
            phone: true,
            type: true,
            cariTipi: true,
            updatedAt: true,
          },
          orderBy: { updatedAt: "desc" },
          take: 500,
        }),
        4000,
        []
      );

      const optOutSet = getWhatsAppOptOutSet();
      const seenPhones = new Set<string>();
      const recipients: Array<{
        id: string;
        name: string;
        phone: string;
        type: string;
        cariTipi: string;
        optedOut: boolean;
      }> = [];

      for (const acc of accounts) {
        const digits = WhatsAppNotificationService.normalizeWhatsAppDigits(acc.phone || "");
        if (!digits || digits.length < 11 || seenPhones.has(digits)) continue;
        // Dahili test/placeholder numaralarını ele
        if (digits === "905051234567" || digits === "905319675473") continue;
        seenPhones.add(digits);
        recipients.push({
          id: acc.id,
          name: String(acc.name || "Müşteri").trim(),
          phone: `+${digits}`,
          type: String(acc.type || "MUSTERI"),
          cariTipi: String(acc.cariTipi || "INDIVIDUAL"),
          optedOut: optOutSet.has(digits),
        });
      }

      return NextResponse.json({
        provider: getLiveEnv("WHATSAPP_PROVIDER", "wame"),
        metaConfigured: Boolean(getLiveEnv("META_WHATSAPP_TOKEN") && getLiveEnv("META_PHONE_NUMBER_ID")),
        recipients,
        optOuts: getWhatsAppOptOuts(),
        logs: getWhatsAppBroadcastLogs(),
      });
    } catch (error: any) {
      console.error("[BulkWhatsApp GET] Hata:", error);
      return NextResponse.json({ error: "Alıcı listesi yüklenemedi." }, { status: 500 });
    }
  },
  { role: "ADMIN", requireApproved: true }
);

/**
 * POST /api/admin/email-settings/bulk-whatsapp
 * Onaylı Meta şablonuyla izinli alıcılara kademeli toplu mesaj gönderir veya opt-out listesini yönetir.
 */
export const POST = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const body = await req.json();
      const action = String(body?.action || "send");

      if (action === "add_optout") {
        const ok = addWhatsAppOptOut(String(body?.phone || ""), "Admin manuel engelleme");
        return NextResponse.json({ success: ok, optOuts: getWhatsAppOptOuts() });
      }

      if (action === "remove_optout") {
        const ok = removeWhatsAppOptOut(String(body?.phone || ""));
        return NextResponse.json({ success: ok, optOuts: getWhatsAppOptOuts() });
      }

      const provider = getLiveEnv("WHATSAPP_PROVIDER", "wame");
      if (provider !== "meta") {
        return NextResponse.json(
          { error: "Toplu şablon gönderimi için WhatsApp sağlayıcısı 'Meta Cloud API' olarak ayarlı olmalıdır." },
          { status: 400 }
        );
      }

      const templateName = String(body?.templateName || "").trim();
      const languageCode = String(body?.languageCode || "tr").trim() || "tr";
      const rawParams: string[] = Array.isArray(body?.bodyParams) ? body.bodyParams : [];
      const rawRecipients: RecipientInput[] = Array.isArray(body?.recipients) ? body.recipients : [];

      if (!templateName) {
        return NextResponse.json({ error: "Meta onaylı şablon adı zorunludur." }, { status: 400 });
      }
      if (rawRecipients.length === 0) {
        return NextResponse.json({ error: "En az bir alıcı seçmelisiniz." }, { status: 400 });
      }
      if (rawRecipients.length > MAX_RECIPIENTS_PER_BATCH) {
        return NextResponse.json(
          { error: `Tek seferde en fazla ${MAX_RECIPIENTS_PER_BATCH} alıcıya gönderim yapılabilir (Meta hız koruması).` },
          { status: 400 }
        );
      }

      const optOutSet = getWhatsAppOptOutSet();
      const seen = new Set<string>();
      const results: Array<{ phone: string; name: string; status: "sent" | "skipped" | "failed"; detail?: string }> = [];
      let sentCount = 0;
      let skippedOptOutCount = 0;
      let failedCount = 0;

      for (const rec of rawRecipients) {
        const digits = WhatsAppNotificationService.normalizeWhatsAppDigits(rec?.phone || "");
        const recName = String(rec?.name || "Değerli Müşterimiz").trim();
        if (!digits || digits.length < 11 || seen.has(digits)) continue;
        seen.add(digits);

        if (optOutSet.has(digits)) {
          skippedOptOutCount += 1;
          results.push({
            phone: `+${digits}`,
            name: recName,
            status: "skipped",
            detail: "İzin listesi dışında (Opt-out)",
          });
          continue;
        }

        const resolvedParams = resolveBodyParamsForRecipient(rawParams, recName);
        const res = await WhatsAppNotificationService.sendWhatsAppTemplate(
          digits,
          templateName,
          languageCode,
          resolvedParams
        );

        if (res.success) {
          sentCount += 1;
          results.push({ phone: `+${digits}`, name: recName, status: "sent", detail: res.messageId });
        } else {
          failedCount += 1;
          results.push({
            phone: `+${digits}`,
            name: recName,
            status: "failed",
            detail: res.error || "Meta API reddetti",
          });
        }

        // Meta Graph API hız limitini korumak için kısa bekleme
        await new Promise((r) => setTimeout(r, 120));
      }

      const logEntry = appendWhatsAppBroadcastLog({
        templateName,
        languageCode,
        requestedCount: seen.size,
        sentCount,
        skippedOptOutCount,
        failedCount,
      });

      return NextResponse.json({
        success: true,
        requestedCount: seen.size,
        sentCount,
        skippedOptOutCount,
        failedCount,
        results,
        logEntry,
        logs: getWhatsAppBroadcastLogs(),
      });
    } catch (error: any) {
      console.error("[BulkWhatsApp POST] Hata:", error);
      return NextResponse.json({ error: error?.message || "Toplu gönderim sırasında hata oluştu." }, { status: 500 });
    }
  },
  { role: "ADMIN", requireApproved: true }
);
