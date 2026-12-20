import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getLiveEnv } from "@/lib/env-helper";
import { WhatsAppNotificationService } from "@/lib/whatsapp-service";
import { addWhatsAppOptOut, isWhatsAppOptOutCommand } from "@/lib/whatsapp-broadcast";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_SUPPORT_WHATSAPP = "905374408570";
const MAX_PROCESSED_IDS = 500;
const processedInboundIds = new Set<string>();

function markInboundSeen(id: string): boolean {
  if (!id) return false;
  if (processedInboundIds.has(id)) return true;
  if (processedInboundIds.size >= MAX_PROCESSED_IDS) {
    const oldest = processedInboundIds.values().next().value;
    if (oldest) processedInboundIds.delete(oldest);
  }
  processedInboundIds.add(id);
  return false;
}

function extractInboundMessageText(msg: Record<string, any>): string {
  const msgType = String(msg?.type || "").toLowerCase();
  if (msgType === "text" && msg?.text?.body) {
    return String(msg.text.body).trim();
  }
  if (msgType === "button" && msg?.button?.text) {
    return String(msg.button.text).trim();
  }
  if (msgType === "interactive") {
    const interactiveTitle =
      msg?.interactive?.button_reply?.title || msg?.interactive?.list_reply?.title;
    if (interactiveTitle) return String(interactiveTitle).trim();
  }
  const caption = msg?.[msgType]?.caption;
  if (caption) return `[${msgType}] ${String(caption).trim()}`;
  return `[${msgType || "mesaj"}]`;
}

function resolveContactName(contacts: any[], fromId: string): string {
  if (!Array.isArray(contacts)) return "";
  const match = contacts.find((c) => String(c?.wa_id || "") === String(fromId || ""));
  return String(match?.profile?.name || contacts[0]?.profile?.name || "").trim();
}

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
          const phoneNumId = String(
            val?.metadata?.phone_number_id || getLiveEnv("META_PHONE_NUMBER_ID", "")
          ).trim();
          const token = getLiveEnv("META_WHATSAPP_TOKEN", "");
          const supportDigits =
            WhatsAppNotificationService.normalizeWhatsAppDigits(
              getLiveEnv("SUPPORT_WHATSAPP_NUMBER", DEFAULT_SUPPORT_WHATSAPP)
            ) || DEFAULT_SUPPORT_WHATSAPP;
          const adminDigits =
            WhatsAppNotificationService.normalizeWhatsAppDigits(
              getLiveEnv("ADMIN_NOTIFICATION_WHATSAPP", supportDigits)
            ) || supportDigits;
          const botDisplayDigits = WhatsAppNotificationService.normalizeWhatsAppDigits(
            String(val?.metadata?.display_phone_number || "")
          );

          for (const msg of val.messages) {
            const msgId = String(msg?.id || "").trim();
            if (msgId && markInboundSeen(msgId)) continue;

            const fromDigits = WhatsAppNotificationService.normalizeWhatsAppDigits(
              String(msg?.from || "")
            );
            if (!fromDigits || (botDisplayDigits && fromDigits === botDisplayDigits)) {
              continue;
            }

            const preview = extractInboundMessageText(msg).slice(0, 500);
            const senderName = resolveContactName(val.contacts, msg?.from);

            console.log(
              `[MetaWhatsAppWebhook] Gelen mesaj (${fromDigits}, phone_number_id: ${phoneNumId || "-"}): ${preview.slice(0, 120)}`
            );

            if (fromDigits !== adminDigits && isWhatsAppOptOutCommand(preview)) {
              addWhatsAppOptOut(fromDigits, `Müşteri yanıtı: ${preview}`);
              if (token && phoneNumId) {
                await WhatsAppNotificationService.sendMetaPayload(token, phoneNumId, {
                  messaging_product: "whatsapp",
                  recipient_type: "individual",
                  to: fromDigits,
                  type: "text",
                  text: {
                    preview_url: false,
                    body: "Talebiniz kaydedilmiştir. Bundan böyle bu hattan kampanya/duyuru mesajı almayacaksınız. Sipariş desteği için +90 537 440 85 70 üzerinden bize ulaşabilirsiniz.",
                  },
                }).catch(() => {});
              }
              continue;
            }

            if (!token || !phoneNumId) continue;

            if (fromDigits === adminDigits) {
              await WhatsAppNotificationService.sendMetaPayload(token, phoneNumId, {
                messaging_product: "whatsapp",
                recipient_type: "individual",
                to: adminDigits,
                type: "text",
                text: {
                  preview_url: false,
                  body: "✅ PEKEFE Meta Cloud API bildirim hattı aktif. 24 saatlik yönetici yanıt pencereniz açık.",
                },
              }).catch(() => {});
              continue;
            }

            // 1. Müşteriyi ücretsiz 24 saatlik yanıt penceresinde gerçek destek hattına yönlendir
            const autoReplyText = [
              `Merhaba${senderName ? ` ${senderName}` : ""},`,
              `Bu hat *PEKEFE İspir Yöresel Ürünler* otomatik sipariş bildirim sistemidir.`,
              ``,
              `Canlı müşteri temsilcimizle doğrudan görüşmek için lütfen resmi destek hattımıza yazın:`,
              `👉 https://wa.me/${supportDigits} (+90 537 440 85 70)`,
            ].join("\n");

            await WhatsAppNotificationService.sendMetaPayload(token, phoneNumId, {
              messaging_product: "whatsapp",
              recipient_type: "individual",
              to: fromDigits,
              type: "text",
              text: { preview_url: false, body: autoReplyText },
            }).catch((err) => {
              console.error("[MetaWhatsAppWebhook] Otomatik yanıt hatası:", err?.message || err);
            });

            // 2. Yönetici telefonuna müşterinin mesajını ve tek tıkla yanıt linkini ilet
            if (adminDigits) {
              const forwardText = [
                `📩 *OTOMATİK HAT YANITI (Müşteri Mesajı)*`,
                `────────────────────────`,
                `👤 *Gönderen:* ${senderName || "Müşteri"} (+${fromDigits})`,
                `💬 *Mesaj:* ${preview}`,
                `────────────────────────`,
                `↩️ *Hızlı Yanıtla:* https://wa.me/${fromDigits}`,
              ].join("\n");

              await WhatsAppNotificationService.sendMetaPayload(token, phoneNumId, {
                messaging_product: "whatsapp",
                recipient_type: "individual",
                to: adminDigits,
                type: "text",
                text: { preview_url: false, body: forwardText },
              }).catch((err) => {
                console.error("[MetaWhatsAppWebhook] Yönetici yönlendirme hatası:", err?.message || err);
              });
            }
          }
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error("[MetaWhatsAppWebhook] İşleme hatası:", error?.message || error);
    return NextResponse.json({ ok: true });
  }
}
