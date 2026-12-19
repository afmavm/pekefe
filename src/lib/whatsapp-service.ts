import { prisma } from "./prisma";
import { getLiveEnv } from "./env-helper";

interface WhatsAppPayload {
  to: string;        // Alıcı telefon numarası (ör: +905XXXXXXXXX)
  message: string;   // Gönderilecek mesaj metni
}

export const META_GRAPH_API_VERSION = "v21.0";

export interface MetaSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
  raw?: unknown;
}

export class WhatsAppNotificationService {
  /**
   * Telefon numarasını Meta Cloud API ve wa.me uyumlu rakam biçimine (ülke kodu dâhil, '+' olmadan) normalize eder.
   * Örn: "0534 270 91 40" -> "905342709140", "+905342709140" -> "905342709140", "5342709140" -> "905342709140".
   */
  public static normalizeWhatsAppDigits(to: string): string {
    let digits = String(to || "").replace(/[^0-9]/g, "");
    if (!digits) return "";
    if (digits.startsWith("00") && digits.length > 4) {
      digits = digits.slice(2);
    }
    if (digits.startsWith("0") && digits.length === 11) {
      return `90${digits.slice(1)}`;
    }
    if (digits.length === 10 && digits.startsWith("5")) {
      return `90${digits}`;
    }
    return digits;
  }

  /**
   * Meta Cloud API'ye ham JSON payload gönderir (hem servis hem admin test ucu tarafından paylaşılır).
   */
  public static async sendMetaPayload(
    token: string,
    phoneNumId: string,
    payload: Record<string, unknown>
  ): Promise<MetaSendResult> {
    if (!token || !phoneNumId) {
      return { success: false, error: "Meta Cloud API kimlik bilgileri eksik." };
    }

    try {
      const res = await fetch(`https://graph.facebook.com/${META_GRAPH_API_VERSION}/${encodeURIComponent(phoneNumId)}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });

      const data = await res.json();
      if (!res.ok) {
        return {
          success: false,
          error: data?.error?.message || "Meta Cloud API hatası.",
          raw: data,
        };
      }
      return { success: true, messageId: data?.messages?.[0]?.id, raw: data };
    } catch (err: any) {
      return { success: false, error: err?.message || "Meta Cloud API bağlantı hatası." };
    }
  }
  /**
   * Twilio API entegrasyonu ile WhatsApp mesajı gönderir.
   */
  private static async sendViaTwilio(to: string, message: string): Promise<{ success: boolean; sid?: string; error?: string }> {
    const accountSid = getLiveEnv("TWILIO_ACCOUNT_SID");
    const authToken  = getLiveEnv("TWILIO_AUTH_TOKEN");
    const from       = getLiveEnv("TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886");

    if (!accountSid || !authToken) {
      return { success: false, error: "Twilio kimlik bilgileri eksik." };
    }

    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString("base64");

    try {
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
        method: "POST",
        headers: {
          "Authorization": `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          From: from,
          To: to.startsWith("whatsapp:") ? to : `whatsapp:${to}`,
          Body: message,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.message || "Twilio API hatası." };
      }
      return { success: true, sid: data.sid };
    } catch (err: any) {
      return { success: false, error: err.message || "Twilio bağlantı hatası." };
    }
  }

  /**
   * Meta Cloud API entegrasyonu ile WhatsApp metin mesajı gönderir.
   */
  private static async sendViaMeta(to: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
    const token = getLiveEnv("META_WHATSAPP_TOKEN");
    const phoneNumId = getLiveEnv("META_PHONE_NUMBER_ID");
    const cleanTo = this.normalizeWhatsAppDigits(to);
    if (!cleanTo) {
      return { success: false, error: "Geçersiz alıcı telefon numarası." };
    }

    const res = await this.sendMetaPayload(token, phoneNumId, {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: cleanTo,
      type: "text",
      text: { preview_url: false, body: message },
    });
    return { success: res.success, messageId: res.messageId, error: res.error };
  }

  /**
   * Meta template gövde parametrelerini Meta kurallarına göre temizler (yeni satır/tab yasak, ardışık boşluk teklenir).
   */
  public static sanitizeTemplateParam(val: unknown, fallback = "-", maxLen = 180): string {
    const cleaned = String(val ?? "")
      .replace(/[\r\n\t]+/g, ", ")
      .replace(/\s{2,}/g, " ")
      .trim();
    if (!cleaned) return fallback;
    return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 3)}...` : cleaned;
  }

  private static formatOrderNoParam(orderId: string): string {
    return this.sanitizeTemplateParam(String(orderId || "").replace(/^#+/, ""), "PKF");
  }

  private static formatAmountParam(amount: number): string {
    return Number(amount || 0).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  /**
   * Meta Cloud API üzerinden onaylı şablon (template) mesajı gönderir (24 saat penceresi dışı bildirimler ve ilk testler için).
   */
  public static async sendWhatsAppTemplate(
    to: string,
    templateName: string,
    languageCode = "tr",
    bodyParams: string[] = []
  ): Promise<MetaSendResult> {
    const token = getLiveEnv("META_WHATSAPP_TOKEN");
    const phoneNumId = getLiveEnv("META_PHONE_NUMBER_ID");
    const cleanTo = this.normalizeWhatsAppDigits(to);
    if (!cleanTo) {
      return { success: false, error: "Geçersiz alıcı telefon numarası." };
    }

    const template: Record<string, unknown> = {
      name: templateName,
      language: { code: languageCode },
    };

    if (bodyParams.length > 0) {
      template.components = [
        {
          type: "body",
          parameters: bodyParams.map((text) => ({
            type: "text",
            text: this.sanitizeTemplateParam(text),
          })),
        },
      ];
    }

    return this.sendMetaPayload(token, phoneNumId, {
      messaging_product: "whatsapp",
      to: cleanTo,
      type: "template",
      template,
    });
  }

  /**
   * Meta Cloud aktifse önce onaylı şablonu dener; şablon henüz değerlendirmedeyse/başarısız olursa standart metne düşer.
   */
  public static async sendWhatsAppSmart(opts: {
    to: string;
    templateName: string;
    templateLang?: string;
    bodyParams: string[];
    fallbackText: string;
  }): Promise<{ success: boolean; provider: string; usedTemplate?: boolean; messageId?: string; link?: string; fallbackLink?: string; error?: string }> {
    const provider = getLiveEnv("WHATSAPP_PROVIDER", "wame");
    if (!opts.to) {
      return { success: false, provider, error: "Telefon numarası belirtilmemiş." };
    }

    if (provider === "meta") {
      const tplRes = await this.sendWhatsAppTemplate(
        opts.to,
        opts.templateName,
        opts.templateLang || "tr",
        opts.bodyParams
      );
      if (tplRes.success) {
        return {
          success: true,
          provider: "meta",
          usedTemplate: true,
          messageId: tplRes.messageId,
        };
      }
      console.warn(
        `[WhatsAppService] Şablon (${opts.templateName}) gönderilemedi (${tplRes.error || "bilinmeyen hata"}); 24s serbest metin yedeği deneniyor.`
      );
    }

    return this.sendWhatsApp(opts.to, opts.fallbackText);
  }

  /**
   * WhatsApp wa.me deep-link oluşturur.
   */
  public static buildWaLink(to: string, message: string): string {
    const phone = this.normalizeWhatsAppDigits(to);
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  /**
   * Belirtilen numaraya genel WhatsApp mesajı gönderir (Sağlayıcı ayarlarına göre).
   */
  public static async sendWhatsApp(to: string, message: string): Promise<{ success: boolean; provider: string; link?: string; fallbackLink?: string; sid?: string; messageId?: string; error?: string }> {
    const provider = getLiveEnv("WHATSAPP_PROVIDER", "wame");

    if (!to) {
      return { success: false, provider, error: "Telefon numarası belirtilmemiş." };
    }

    const fallbackLink = this.buildWaLink(to, message);

    if (provider === "twilio") {
      const result = await this.sendViaTwilio(to, message);
      return { ...result, provider, fallbackLink: result.success ? undefined : fallbackLink };
    } else if (provider === "meta") {
      const result = await this.sendViaMeta(to, message);
      return { ...result, provider, fallbackLink: result.success ? undefined : fallbackLink };
    } else {
      return {
        success: true,
        provider: "wame",
        link: fallbackLink,
      };
    }
  }

  /**
   * Müşteriye sipariş onay bildirimi gönderir (Meta `pekefe_siparis_onayi` şablonu + serbest metin yedeği).
   */
  public static async sendCustomerOrderConfirmation(opts: {
    to: string;
    customerName: string;
    orderId: string;
    amount: number;
    paymentMethod: string;
    siteUrl?: string;
  }) {
    const orderNo = this.formatOrderNoParam(opts.orderId);
    const amountStr = this.formatAmountParam(opts.amount);
    const customerName = this.sanitizeTemplateParam(opts.customerName, "Değerli Müşterimiz", 80);
    const paymentMethod = this.sanitizeTemplateParam(opts.paymentMethod, "Online Ödeme", 60);
    const site = (opts.siteUrl || "https://www.pekefe.com").replace(/\/$/, "");

    const fallbackText = [
      `Değerli Müşterimiz ${customerName},`,
      `#` + `${orderNo} numaralı PEKEFE siparişiniz alınmıştır.`,
      `▪ *Toplam Tutar:* ${amountStr} TL`,
      `▪ *Ödeme Yöntemi:* ${paymentMethod}`,
      `Sipariş takibi: ${site}/hesap | Destek: +90 537 440 85 70`,
    ].join("\n\n");

    return this.sendWhatsAppSmart({
      to: opts.to,
      templateName: getLiveEnv("META_WA_TPL_ORDER", "pekefe_siparis_onayi"),
      templateLang: "tr",
      bodyParams: [customerName, orderNo, amountStr, paymentMethod],
      fallbackText,
    });
  }

  /**
   * Müşteriye Banka Havalesi / EFT ödeme bilgilerini gönderir (`pekefe_havale_bilgisi` şablonu + yedek).
   */
  public static async sendCustomerBankTransferInstructions(opts: {
    to: string;
    customerName: string;
    orderId: string;
    amount: number;
    accountInfo: string;
    siteUrl?: string;
  }) {
    const orderNo = this.formatOrderNoParam(opts.orderId);
    const amountStr = this.formatAmountParam(opts.amount);
    const customerName = this.sanitizeTemplateParam(opts.customerName, "Değerli Müşterimiz", 80);
    const accountInfo = this.sanitizeTemplateParam(
      opts.accountInfo,
      "İLHAN EFE — TR02 0001 2001 3350 0009 1000 39",
      180
    );
    const site = (opts.siteUrl || "https://www.pekefe.com").replace(/\/$/, "");

    const fallbackText = [
      `Sayın ${customerName},`,
      `#${orderNo} numaralı siparişiniz oluşturuldu. Banka Havalesi / EFT ödemeniz için:`,
      `▪ *Ödeme Tutarı:* ${amountStr} TL`,
      `▪ *Hesap / IBAN:* ${accountInfo}`,
      `▪ *Açıklama:* #${orderNo}`,
      `Detaylar: ${site}/hesap | Destek: +90 537 440 85 70`,
    ].join("\n\n");

    return this.sendWhatsAppSmart({
      to: opts.to,
      templateName: getLiveEnv("META_WA_TPL_BANK", "pekefe_havale_bilgisi"),
      templateLang: "tr",
      bodyParams: [customerName, orderNo, amountStr, accountInfo],
      fallbackText,
    });
  }

  /**
   * Müşteriye siparişin kargoya verildiğini bildirir (`pekefe_kargo_bilgisi` şablonu + yedek).
   */
  public static async sendCustomerCargoShipped(opts: {
    to: string;
    customerName: string;
    orderId: string;
    carrierName: string;
    trackingNo?: string;
    trackingUrl?: string;
  }) {
    const orderNo = this.formatOrderNoParam(opts.orderId);
    const customerName = this.sanitizeTemplateParam(opts.customerName, "Değerli Müşterimiz", 80);
    const carrierName = this.sanitizeTemplateParam(opts.carrierName, "Anlaşmalı Kargo", 60);
    const trackingNo = this.sanitizeTemplateParam(
      opts.trackingNo,
      "Şube çıkışı sonrası güncellenecektir",
      80
    );
    const link = opts.trackingUrl || "https://www.pekefe.com/hesap";

    const fallbackText = [
      `Sayın ${customerName},`,
      `#${orderNo} numaralı siparişiniz kargo firmasına teslim edilmiştir.`,
      `▪ *Kargo Firması:* ${carrierName}`,
      `▪ *Takip Numarası:* ${trackingNo}`,
      `Takip & Detay: ${link} | Destek: +90 537 440 85 70`,
    ].join("\n\n");

    return this.sendWhatsAppSmart({
      to: opts.to,
      templateName: getLiveEnv("META_WA_TPL_CARGO", "pekefe_kargo_bilgisi"),
      templateLang: "tr",
      bodyParams: [customerName, orderNo, carrierName, trackingNo],
      fallbackText,
    });
  }

  /**
   * Sipariş teslim edildiğinde müşteriye teşekkür ve değerlendirme daveti gönderir (`pekefe_teslim_onayi`).
   */
  public static async sendCustomerOrderDelivered(opts: {
    to: string;
    customerName: string;
    orderId: string;
    siteUrl?: string;
  }) {
    const orderNo = this.formatOrderNoParam(opts.orderId);
    const customerName = this.sanitizeTemplateParam(opts.customerName, "Değerli Müşterimiz", 80);
    const site = (opts.siteUrl || "https://www.pekefe.com").replace(/\/$/, "");

    const fallbackText = [
      `Sayın ${customerName},`,
      `#${orderNo} numaralı PEKEFE siparişinizin teslimatı tamamlanmıştır. İspir yaylalarından sofranıza ulaşan doğal lezzetlerimizi afiyetle tüketmenizi dileriz.`,
      `Siparişinizi değerlendirmek için: ${site}/hesap | Destek: +90 537 440 85 70`,
    ].join("\n\n");

    return this.sendWhatsAppSmart({
      to: opts.to,
      templateName: getLiveEnv("META_WA_TPL_DELIVERED", "pekefe_teslim_onayi"),
      templateLang: "tr",
      bodyParams: [customerName, orderNo],
      fallbackText,
    });
  }

  /**
   * Terk edilen sepetler için Meta Pazarlama şablonu (`pekefe_sepet_hatirlatma`) + serbest metin yedeği gönderir.
   */
  public static async sendCustomerAbandonedCart(opts: {
    to: string;
    customerName: string;
    itemsSummary: string;
    amount: number;
    specialNote?: string;
    fallbackText: string;
  }) {
    const customerName = this.sanitizeTemplateParam(opts.customerName, "Değerli Müşterimiz", 60);
    const itemsSummary = this.sanitizeTemplateParam(opts.itemsSummary, "Seçtiğiniz İspir ürünleri", 180);
    const amountStr = this.formatAmountParam(opts.amount);
    const specialNote = this.sanitizeTemplateParam(
      opts.specialNote,
      "Aynı gün kırılma korumalı özenli sevkiyat",
      120
    );

    return this.sendWhatsAppSmart({
      to: opts.to,
      templateName: getLiveEnv("META_WA_TPL_ABANDONED_CART", "pekefe_sepet_hatirlatma"),
      templateLang: "tr",
      bodyParams: [customerName, itemsSummary, amountStr, specialNote],
      fallbackText: opts.fallbackText,
    });
  }

  /**
   * Yeni sipariş alındığında yöneticiye WhatsApp bildirimi gönderir (`pekefe_yonetici_siparis` şablonu + yedek).
   */
  public static async sendAdminNewOrderNotification(order: {
    siparisNo: string;
    kullaniciAdi: string;
    siparisTutari: number;
    odemeYontemi: string;
    orderId: string;
    siparisIcerik: string;
    adminPhone?: string;
    hostUrl?: string;
  }): Promise<any> {
    const rawPhone = order.adminPhone || getLiveEnv("ADMIN_NOTIFICATION_WHATSAPP");
    if (!rawPhone) {
      console.log("[WhatsAppService] ADMIN_NOTIFICATION_WHATSAPP ayarlanmadığı ve panelde girilmediği için yönetici sipariş bildirimi gönderilmedi.");
      return { success: false, error: "Yönetici telefon numarası girilmemiş." };
    }

    // Telefon numarasını temizle ve formatla (boşlukları sil, gerekirse +90 ekle)
    const cleanPhone = rawPhone.replace(/[^0-9+]/g, "");
    const adminPhone = cleanPhone.startsWith("+") ? cleanPhone : (cleanPhone.startsWith("0") ? `+90${cleanPhone.substring(1)}` : `+90${cleanPhone}`);

    const rawHost = order.hostUrl || getLiveEnv("NEXTAUTH_URL", "https://www.pekefe.com");
    const host = /localhost|127\.0\.0\.1|b2b\.pekefe\.com/i.test(rawHost)
      ? "https://www.pekefe.com"
      : rawHost.replace(/\/$/, "");
    const detayLink = `${host}/admin/orders/${order.orderId}`;
    const orderNo = this.formatOrderNoParam(order.siparisNo);
    const formattedAmount = this.formatAmountParam(order.siparisTutari);
    const customerLabel = this.sanitizeTemplateParam(order.kullaniciAdi, "Müşteri", 80);
    const paymentLabel = this.sanitizeTemplateParam(order.odemeYontemi, "Belirtilmedi", 60);
    const itemsSummary = this.sanitizeTemplateParam(order.siparisIcerik, "Sipariş detayları panelde", 180);
    const localDateStr = new Date().toLocaleDateString("tr-TR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    const message = [
      `🚨 *YENİ SİPARİŞ BİLDİRİMİ* 🚨`,
      `────────────────────────`,
      `👤 *Müşteri / Cari:* ${order.kullaniciAdi}`,
      `📋 *Sipariş No:* #${orderNo}`,
      `📦 *Sipariş İçeriği:*`,
      `${order.siparisIcerik}`,
      `💰 *Tutar:* ₺${formattedAmount}`,
      `💳 *Ödeme Yöntemi:* ${order.odemeYontemi}`,
      `📅 *Tarih:* ${localDateStr}`,
      `────────────────────────`,
      `🔗 *Sipariş Detayı:* ${detayLink}`,
      `\n_PEKEFE Geleneksel & Doğal Lezzetler B2B Otomatik Bildirim Sistemi_`
    ].join("\n");

    console.log(`[WhatsAppService] Yönetici sipariş bildirimi gönderiliyor. Alıcı: ${adminPhone}`);
    const res = await this.sendWhatsAppSmart({
      to: adminPhone,
      templateName: getLiveEnv("META_WA_TPL_ADMIN_ORDER", "pekefe_yonetici_siparis"),
      templateLang: "tr",
      bodyParams: [orderNo, customerLabel, formattedAmount, paymentLabel, itemsSummary],
      fallbackText: message,
    });
    if (!res.success) {
      console.error(`[WhatsAppService] WhatsApp notification failed! Provider: ${res.provider}, Error: ${res.error}`);
    } else {
      console.log(`[WhatsAppService] WhatsApp notification successfully dispatched. Provider: ${res.provider}, Template: ${Boolean(res.usedTemplate)}`);
    }
    return res;
  }
}
