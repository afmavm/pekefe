import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/auth-helpers";
import { withRateLimit } from "@/lib/rate-limit";
import { getLiveEnv } from "@/lib/env-helper";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const envFilePath = path.join(process.cwd(), ".env");

// Helper function to update variables in the .env file on disk
function updateEnvFile(updates: Record<string, string>) {
  let content = "";
  if (fs.existsSync(envFilePath)) {
    content = fs.readFileSync(envFilePath, "utf-8");
  }

  const lines = content.split("\n");
  const updatedLines = [...lines];

  for (const [key, value] of Object.entries(updates)) {
    const regex = new RegExp(`^${key}=.*$`);
    const lineIndex = updatedLines.findIndex(line => regex.test(line.trim()));

    // Make sure the value is properly escaped or enclosed if it has special characters
    const newLine = `${key}="${value.replace(/"/g, '\\"')}"`;

    if (lineIndex !== -1) {
      updatedLines[lineIndex] = newLine;
    } else {
      updatedLines.push(newLine);
    }
  }

  fs.writeFileSync(envFilePath, updatedLines.join("\n"), "utf-8");
}

// GET current email and whatsapp settings (Admin Only)
export const GET = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const smtpPort = getLiveEnv("SMTP_PORT", "465");
      const smtpSecureVal = getLiveEnv("SMTP_SECURE", "");
      const smtpSecure = smtpSecureVal ? smtpSecureVal === "true" : (smtpPort === "465");
      
      return NextResponse.json({
        smtpHost: getLiveEnv("SMTP_HOST", "smtp.turkticaret.net"),
        smtpPort,
        smtpUser: getLiveEnv("SMTP_USER", ""),
        smtpPass: "",
        hasSmtpPass: Boolean(getLiveEnv("SMTP_PASS", "")),
        smtpFromName: getLiveEnv("SMTP_FROM_NAME", "PEKEFE Geleneksel & Doğal Lezzetler B2B"),
        smtpSecure,
        smtpMaxRetries: Number(getLiveEnv("SMTP_MAX_RETRIES", "3")) || 3,
        smtpRetryDelay: Number(getLiveEnv("SMTP_RETRY_DELAY", "5")) || 5,
        adminNotificationEmail: getLiveEnv("ADMIN_NOTIFICATION_EMAIL", ""),
        // WhatsApp settings (gizli anahtarlar plaintext olarak istemciye dönülmez)
        whatsappProvider: getLiveEnv("WHATSAPP_PROVIDER", "wame"),
        twilioAccountSid: getLiveEnv("TWILIO_ACCOUNT_SID", ""),
        twilioAuthToken: "",
        hasTwilioAuthToken: Boolean(getLiveEnv("TWILIO_AUTH_TOKEN", "")),
        twilioWhatsappFrom: getLiveEnv("TWILIO_WHATSAPP_FROM", ""),
        metaWhatsappToken: "",
        hasMetaWhatsappToken: Boolean(getLiveEnv("META_WHATSAPP_TOKEN", "")),
        metaPhoneNumberId: getLiveEnv("META_PHONE_NUMBER_ID", ""),
        metaWebhookVerifyToken: "",
        hasMetaWebhookVerifyToken: Boolean(
          getLiveEnv("META_WHATSAPP_WEBHOOK_VERIFY_TOKEN", "") || getLiveEnv("META_WEBHOOK_VERIFY_TOKEN", "")
        ),
        hasMetaAppSecret: Boolean(getLiveEnv("META_APP_SECRET", "")),
        adminNotificationWhatsapp: getLiveEnv("ADMIN_NOTIFICATION_WHATSAPP", "")
      });
    } catch (error) {
      console.error("Error reading integration settings:", error);
      return NextResponse.json({ error: "Ayarlar okunamadı." }, { status: 500 });
    }
  },
  { role: "ADMIN", requireApproved: true }
);

// POST update email and whatsapp settings (Admin Only)
export const POST = withAuth<any>(
  async (req: NextRequest) => {
    const rateLimitResponse = await withRateLimit(req, "apiLimit");
    if (rateLimitResponse) return rateLimitResponse;

    try {
      const body = await req.json();
      const { 
        smtpHost, 
        smtpPort, 
        smtpUser, 
        smtpPass, 
        smtpFromName, 
        smtpSecure,
        smtpMaxRetries,
        smtpRetryDelay,
        adminNotificationEmail,
        whatsappProvider,
        twilioAccountSid,
        twilioAuthToken,
        twilioWhatsappFrom,
        metaWhatsappToken,
        metaPhoneNumberId,
        metaWebhookVerifyToken,
        metaAppSecret,
        adminNotificationWhatsapp
      } = body;

      if (!smtpHost || !smtpPort || !smtpUser) {
        return NextResponse.json({ error: "Eksik parametre girdiniz. E-posta Sunucu, Port ve Gönderici adresi zorunludur." }, { status: 400 });
      }

      const secureStr = smtpSecure ? "true" : "false";
      const maxRetriesStr = String(smtpMaxRetries !== undefined ? smtpMaxRetries : 3);
      const retryDelayStr = String(smtpRetryDelay !== undefined ? smtpRetryDelay : 5);
      const adminEmailStr = adminNotificationEmail || "";

      // Update in Node process environment
      process.env.SMTP_HOST = smtpHost;
      process.env.SMTP_PORT = smtpPort;
      process.env.SMTP_USER = smtpUser;
      if (smtpPass !== undefined) {
        process.env.SMTP_PASS = smtpPass;
      }
      process.env.SMTP_FROM_NAME = smtpFromName || "PEKEFE Geleneksel & Doğal Lezzetler B2B";
      process.env.SMTP_SECURE = secureStr;
      process.env.SMTP_MAX_RETRIES = maxRetriesStr;
      process.env.SMTP_RETRY_DELAY = retryDelayStr;
      process.env.ADMIN_NOTIFICATION_EMAIL = adminEmailStr;

      if (whatsappProvider !== undefined) process.env.WHATSAPP_PROVIDER = whatsappProvider;
      if (twilioAccountSid !== undefined) process.env.TWILIO_ACCOUNT_SID = twilioAccountSid;
      if (twilioAuthToken !== undefined) process.env.TWILIO_AUTH_TOKEN = twilioAuthToken;
      if (twilioWhatsappFrom !== undefined) process.env.TWILIO_WHATSAPP_FROM = twilioWhatsappFrom;
      if (metaWhatsappToken !== undefined) process.env.META_WHATSAPP_TOKEN = metaWhatsappToken;
      if (metaPhoneNumberId !== undefined) process.env.META_PHONE_NUMBER_ID = metaPhoneNumberId;
      if (metaWebhookVerifyToken !== undefined) process.env.META_WHATSAPP_WEBHOOK_VERIFY_TOKEN = metaWebhookVerifyToken;
      if (metaAppSecret !== undefined) process.env.META_APP_SECRET = metaAppSecret;
      if (adminNotificationWhatsapp !== undefined) process.env.ADMIN_NOTIFICATION_WHATSAPP = adminNotificationWhatsapp;

      // Write to physical .env file
      const updates: Record<string, string> = {
        SMTP_HOST: smtpHost,
        SMTP_PORT: smtpPort,
        SMTP_USER: smtpUser,
        SMTP_FROM_NAME: smtpFromName || "PEKEFE Geleneksel & Doğal Lezzetler B2B",
        SMTP_SECURE: secureStr,
        SMTP_MAX_RETRIES: maxRetriesStr,
        SMTP_RETRY_DELAY: retryDelayStr,
        ADMIN_NOTIFICATION_EMAIL: adminEmailStr
      };

      if (smtpPass !== undefined) {
        updates.SMTP_PASS = smtpPass;
      }

      if (whatsappProvider !== undefined) updates.WHATSAPP_PROVIDER = whatsappProvider;
      if (twilioAccountSid !== undefined) updates.TWILIO_ACCOUNT_SID = twilioAccountSid;
      if (twilioAuthToken !== undefined) updates.TWILIO_AUTH_TOKEN = twilioAuthToken;
      if (twilioWhatsappFrom !== undefined) updates.TWILIO_WHATSAPP_FROM = twilioWhatsappFrom;
      if (metaWhatsappToken !== undefined) updates.META_WHATSAPP_TOKEN = metaWhatsappToken;
      if (metaPhoneNumberId !== undefined) updates.META_PHONE_NUMBER_ID = metaPhoneNumberId;
      if (metaWebhookVerifyToken !== undefined) updates.META_WHATSAPP_WEBHOOK_VERIFY_TOKEN = metaWebhookVerifyToken;
      if (metaAppSecret !== undefined) updates.META_APP_SECRET = metaAppSecret;
      if (adminNotificationWhatsapp !== undefined) updates.ADMIN_NOTIFICATION_WHATSAPP = adminNotificationWhatsapp;

      updateEnvFile(updates);

      return NextResponse.json({ success: true, message: "Entegrasyon Ayarları başarıyla güncellendi." });
    } catch (error) {
      console.error("Error writing settings:", error);
      return NextResponse.json({ error: "Ayarlar kaydedilirken bir hata oluştu." }, { status: 500 });
    }
  },
  { role: "ADMIN", requireApproved: true }
);
