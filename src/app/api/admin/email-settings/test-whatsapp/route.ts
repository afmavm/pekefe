import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { withRateLimit } from "@/lib/rate-limit";
import { getLiveEnv } from "@/lib/env-helper";
import { WhatsAppNotificationService } from "@/lib/whatsapp-service";

export const dynamic = "force-dynamic";

export const POST = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const body = await req.json();
      const {
        whatsappProvider,
        twilioAccountSid,
        twilioAuthToken,
        twilioWhatsappFrom,
        metaWhatsappToken,
        metaPhoneNumberId,
        metaMessageType,
        metaTemplateName,
        metaTemplateLang,
        recipient,
        message
      } = body;

      if (!whatsappProvider || !recipient) {
        return NextResponse.json(
          { error: "Eksik parametre. Sağlayıcı ve Alıcı numarası zorunludur." },
          { status: 400 }
        );
      }

      const activeProvider = whatsappProvider;
      const testMsg = message || "B2B WhatsApp Entegrasyon Test Mesajı";

      if (activeProvider === "twilio") {
        const sid = twilioAccountSid || getLiveEnv("TWILIO_ACCOUNT_SID");
        const token = twilioAuthToken || getLiveEnv("TWILIO_AUTH_TOKEN");
        const from = twilioWhatsappFrom || getLiveEnv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886");

        if (!sid || !token) {
          return NextResponse.json({
            success: false,
            stage: "CREDENTIALS",
            message: "Twilio SID veya Auth Token tanımlı değil."
          });
        }

        const credentials = Buffer.from(`${sid}:${token}`).toString("base64");
        const formattedTo = recipient.startsWith("whatsapp:") ? recipient : `whatsapp:${recipient}`;

        try {
          const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
            method: "POST",
            headers: {
              "Authorization": `Basic ${credentials}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
              From: from,
              To: formattedTo,
              Body: testMsg,
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            return NextResponse.json({
              success: false,
              stage: "SEND_API",
              message: data.message || "Twilio API hatası.",
              errorDetails: JSON.stringify(data)
            });
          }

          return NextResponse.json({
            success: true,
            message: `Twilio üzerinden mesaj gönderildi. SID: ${data.sid}`,
            provider: "twilio"
          });
        } catch (err: any) {
          return NextResponse.json({
            success: false,
            stage: "NETWORK",
            message: "Twilio bağlantı hatası.",
            errorDetails: err.message || String(err)
          });
        }
      } else if (activeProvider === "meta") {
        const token = metaWhatsappToken || getLiveEnv("META_WHATSAPP_TOKEN");
        const phoneNumId = metaPhoneNumberId || getLiveEnv("META_PHONE_NUMBER_ID");

        if (!token || !phoneNumId) {
          return NextResponse.json({
            success: false,
            stage: "CREDENTIALS",
            message: "Meta Access Token veya Phone Number ID tanımlı değil."
          });
        }

        const cleanTo = WhatsAppNotificationService.normalizeWhatsAppDigits(recipient);
        if (!cleanTo) {
          return NextResponse.json({
            success: false,
            stage: "VALIDATION",
            message: "Geçerli bir alıcı telefon numarası giriniz (ör: +905342709140)."
          });
        }

        const useTemplate = metaMessageType === "template";
        const payload = useTemplate
          ? {
              messaging_product: "whatsapp",
              to: cleanTo,
              type: "template",
              template: {
                name: (metaTemplateName || "hello_world").trim(),
                language: { code: (metaTemplateLang || "en_US").trim() }
              }
            }
          : {
              messaging_product: "whatsapp",
              recipient_type: "individual",
              to: cleanTo,
              type: "text",
              text: { preview_url: false, body: testMsg }
            };

        const result = await WhatsAppNotificationService.sendMetaPayload(token, phoneNumId, payload);
        if (!result.success) {
          return NextResponse.json({
            success: false,
            stage: "SEND_API",
            message: result.error || "Meta Cloud API hatası.",
            errorDetails: result.raw ? JSON.stringify(result.raw) : undefined
          });
        }

        return NextResponse.json({
          success: true,
          message: useTemplate
            ? `Meta onaylı şablon (${(metaTemplateName || "hello_world").trim()}) gönderildi. Mesaj ID: ${result.messageId}`
            : `Meta Cloud üzerinden metin mesajı gönderildi. Mesaj ID: ${result.messageId}`,
          provider: "meta",
          messageId: result.messageId
        });
      } else {
        // wame link generator
        const link = WhatsAppNotificationService.buildWaLink(recipient, testMsg);
        return NextResponse.json({
          success: true,
          message: "wame yönlendirme bağlantısı başarıyla oluşturuldu.",
          provider: "wame",
          link
        });
      }
    } catch (error: any) {
      console.error("[WHATSAPP_TEST] General error:", error);
      return NextResponse.json({ error: error.message || "Bağlantı testi başarısız oldu." }, { status: 500 });
    }
  },
  { role: "ADMIN", requireApproved: true }
);
