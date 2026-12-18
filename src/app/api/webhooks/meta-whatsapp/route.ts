import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getLiveEnv } from "@/lib/env-helper";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifyMetaWebhookSignature(rawBody: string, headerSig: string | null): boolean {
  const secret = getLiveEnv("META_APP_SECRET", "");
  if (!secret) return true;
  if (!headerSig || !headerSig.startsWith("sha256=")) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(headerSig));
  } catch {
    return false;
  }
}

/**
 * GET /api/webhooks/meta-whatsapp
 * Meta Cloud API Webhook Challenge (Callback URL doğrulaması)
 */
export async function GET(request: NextRequest) {
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");
  const expectedToken =
    getLiveEnv("META_WHATSAPP_WEBHOOK_VERIFY_TOKEN", "") || getLiveEnv("META_WEBHOOK_VERIFY_TOKEN", "");

  if (mode === "subscribe" && expectedToken && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }

  return NextResponse.json(
    { error: "Webhook doğrulaması başarısız (META_WHATSAPP_WEBHOOK_VERIFY_TOKEN kontrol edilmeli)." },
    { status: 403 }
  );
}

/**
 * POST /api/webhooks/meta-whatsapp
 * Meta WhatsApp Cloud API teslimat durumlarını (sent/delivered/read/failed) ve gelen mesaj olaylarını karşılar.
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const sig = request.headers.get("x-hub-signature-256");
    if (!verifyMetaWebhookSignature(rawBody, sig)) {
      return NextResponse.json({ error: "Geçersiz Meta webhook imzası." }, { status: 401 });
    }

    const payload = JSON.parse(rawBody || "{}");
    const entries = Array.isArray(payload?.entry) ? payload.entry : [];

    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const ch of changes) {
        if (ch?.field !== "messages") continue;
        const val = ch?.value || {};

        if (Array.isArray(val.statuses)) {
          for (const st of val.statuses) {
            if (st?.status === "failed") {
              console.error("[MetaWhatsAppWebhook] Teslimat hatası:", JSON.stringify({
                id: st.id,
                recipient: st.recipient_id,
                errors: st.errors,
              }));
            }
          }
        }

        if (Array.isArray(val.messages) && val.messages.length > 0) {
          console.log(
            `[MetaWhatsAppWebhook] ${val.messages.length} gelen mesaj olayı alındı (phone_number_id: ${val?.metadata?.phone_number_id || "-"}).`
          );
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error("[MetaWhatsAppWebhook] İşleme hatası:", error?.message || error);
    return NextResponse.json({ ok: true });
  }
}
