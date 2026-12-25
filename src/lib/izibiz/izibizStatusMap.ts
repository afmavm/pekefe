export interface IzibizStatusMeta {
  code: string;
  label: string;
  subStatus?: string;
  description: string;
  isFinal?: boolean;
  shouldRetry?: boolean;
}

export const IZIBIZ_EINVOICE_OUTBOX_STATUS: Record<string, IzibizStatusMeta> = {
  "100": { code: "100", label: "DURUM HENÜZ GÜNCELLENMEDİ", subStatus: "LOAD_SUCCEED", description: "Durum sorgulaması yapmaya devam edilecek" },
  "101": { code: "101", label: "KUYRUĞA EKLENDİ", subStatus: "LOAD_SUCCEED", description: "Fatura yükleme başarılı" },
  "102": { code: "102", label: "TASLAK İŞLENİYOR", subStatus: "LOAD_PROCESSING", description: "Belge işleniyor" },
  "103": { code: "103", label: "PAKETLENİYOR", subStatus: "PACKAGE_PROCESSING", description: "Belge GİB'e göndermek için zarflanıyor" },
  "104": { code: "104", label: "PAKETLENDİ", subStatus: "PACKAGE_SUCCEED", description: "Belge zarflandı, GİB'e gönderilecek" },
  "105": { code: "105", label: "PAKETLEME HATASI", subStatus: "PACKAGE_FAILED", description: "Belge zarflanırken hata oluştu, tekrar denenecektir", shouldRetry: true },
  "106": { code: "106", label: "İMZALANIYOR", subStatus: "SIGN_PROCESSING", description: "Belge imzalanıyor" },
  "107": { code: "107", label: "İMZALANDI", subStatus: "SIGN_SUCCEED", description: "Belge imzalandı" },
  "109": { code: "109", label: "GİB'DEN YANIT BEKLİYOR", subStatus: "SEND_WAIT_GIB_RESPONSE", description: "Belge GİB'e gönderildi" },
  "110": { code: "110", label: "ALICIDAN YANIT BEKLİYOR", subStatus: "SEND_WAIT_SYSTEM_RESPONSE", description: "Belge alıcıya ulaştırıldı, sistem yanıtı bekleniyor" },
  "111": { code: "111", label: "ALICIDAN ONAY BEKLİYOR", subStatus: "SEND_WAIT_APPLICATION_RESPONSE", description: "Ticari belge alıcıdan onay bekliyor" },
  "112": { code: "112", label: "KABUL EDİLDİ", subStatus: "ACCEPTED_SUCCEED", description: "Belge kabul edildi", isFinal: true },
  "117": { code: "117", label: "RET EDİLDİ", subStatus: "REJECTED_WAIT_SYSTEM_RESPONSE", description: "Red alıcıdan yanıt bekliyor" },
  "120": { code: "120", label: "RET EDİLDİ", subStatus: "REJECTED_SUCCEED", description: "Belge ret edildi", isFinal: true },
  "134": { code: "134", label: "ZAMAN AŞIMI OLUŞTU", subStatus: "SEND_TIMEOUT", description: "Belge GİB'e gönderilirken zaman aşımına uğradı", shouldRetry: true },
  "135": { code: "135", label: "GÖNDERİLİYOR", subStatus: "SEND_PROCESSING", description: "Belge GİB'e gönderiliyor" },
  "136": { code: "136", label: "GÖNDERME İŞLEMİ BAŞARISIZ", subStatus: "SEND_FAILED", description: "Belge GİB'e gönderilirken hata oluştu", shouldRetry: true },
  "137": { code: "137", label: "GÖNDERİLDİ", subStatus: "SEND_SUCCEED", description: "Belge GİB'e gönderildi", isFinal: true },
  "139": { code: "139", label: "OTOMATİK GÖNDERİM HATASI", subStatus: "AUTO_FAILED", description: "Otomatik gönderim hatası", shouldRetry: true },
  "140": { code: "140", label: "FATURA NUMARASI ATANDI", subStatus: "LOAD_ID_ASSIGNED", description: "Belge numarası atandı" },
  "141": { code: "141", label: "FATURA NUMARASI ATANMA BEKLENİYOR", subStatus: "LOAD_WAIT_ID_ASSIGNED", description: "Belge numarası atanması bekleniyor" },
};

export const IZIBIZ_EINVOICE_INBOX_STATUS: Record<string, IzibizStatusMeta> = {
  "122": { code: "122", label: "KABUL EDİLDİ", subStatus: "ACCEPTED_SUCCEED", description: "Belge kabul edildi", isFinal: true },
  "123": { code: "123", label: "KABUL İŞLENİYOR", subStatus: "ACCEPTED_PROCESSING", description: "Kabul işleniyor" },
  "124": { code: "124", label: "KABUL GİB'DEN YANIT BEKLİYOR", subStatus: "ACCEPT_GIB_RESPONSE", description: "GİB yanıtı bekleniyor" },
  "125": { code: "125", label: "KABUL ALICIDAN YANIT BEKLİYOR", subStatus: "ACCEPT_WAIT_SYSTEM_RESPONSE", description: "Sistem yanıtı bekleniyor" },
  "126": { code: "126", label: "KABUL İŞLEMİ BAŞARISIZ", subStatus: "ACCEPT_FAILED", description: "Kabul işlemi başarısız", shouldRetry: true },
  "127": { code: "127", label: "RED ALICIDAN YANIT BEKLİYOR", subStatus: "REJECT_WAIT_SYSTEM_RESPONSE", description: "Red sistem yanıtı bekleniyor" },
  "128": { code: "128", label: "RED GİB'DE YANIT BEKLİYOR", subStatus: "REJECT_WAIT_GIB_RESPONSE", description: "Red GİB yanıtı bekleniyor" },
  "129": { code: "129", label: "RED İŞLENİYOR", subStatus: "REJECT_PROCESSING", description: "Red işleniyor" },
  "130": { code: "130", label: "REDDEDİLDİ", subStatus: "REJECT_SUCCEED", description: "Belge reddedildi", isFinal: true },
  "131": { code: "131", label: "RED İŞLEMİ BAŞARISIZ", subStatus: "FAILED", description: "Red işlemi başarısız", shouldRetry: true },
  "132": { code: "132", label: "ALINDI", subStatus: "RECEIVE_WAIT_APPLICATION_RESPONSE", description: "Ticari fatura yanıt bekliyor" },
  "133": { code: "133", label: "ALINDI", subStatus: "RECEIVE_SUCCEED", description: "Temel fatura alındı", isFinal: true },
  "134": { code: "134", label: "ZAMAN AŞIMI OLUŞTU", subStatus: "ACCEPT/REJECT_TIMEOUT", description: "Sistem tarafından otomatik tekrarlanacaktır" },
};

export const IZIBIZ_EARCHIVE_STATUS: Record<string, string> = {
  "100": "KUYRUĞA EKLENDİ",
  "105": "TASLAK OLARAK EKLENDİ",
  "110": "İŞLENİYOR",
  "120": "RAPORLANACAK",
  "130": "RAPORLANDI",
  "150": "RAPORLANMADAN İPTAL EDİLDİ (RAPORLANMAYACAK)",
  "200": "FATURA ID BULUNAMADI",
};

export const IZIBIZ_EMAIL_STATUS: Record<string, string> = {
  "100": "HENÜZ İŞLENMEDİ",
  "110": "İŞLENİYOR",
  "120": "İŞLENDİ",
  "130": "E-MAIL GÖNDERİM SONLANDI",
};

export const IZIBIZ_GIB_STATUS_CODES: Record<string, { label: string; action: "WAIT" | "RESEND" | "FINAL" }> = {
  "1000": { label: "ZARF KUYRUĞA EKLENDİ", action: "WAIT" },
  "1100": { label: "ZARF İŞLENİYOR", action: "WAIT" },
  "1110": { label: "ZIP DOSYASI DEĞİL", action: "RESEND" },
  "1111": { label: "ZARF ID UZUNLUĞU GEÇERSİZ", action: "RESEND" },
  "1120": { label: "ZARF ARŞİVDEN KOPYALANAMADI", action: "RESEND" },
  "1130": { label: "ZIP AÇILAMADI", action: "RESEND" },
  "1131": { label: "ZIP BİR DOSYA İÇERMELİ", action: "RESEND" },
  "1132": { label: "XML DOSYASI DEĞİL", action: "RESEND" },
  "1133": { label: "ZARF ID VE XML DOSYASININ ADI AYNI OLMALI", action: "RESEND" },
  "1140": { label: "DOKÜMAN AYRIŞTIRILAMADI", action: "RESEND" },
  "1141": { label: "ZARF ID YOK", action: "RESEND" },
  "1142": { label: "ZARF ID VE ZIP DOSYASI ADI AYNI OLMALI", action: "RESEND" },
  "1143": { label: "GEÇERSİZ VERSİYON", action: "RESEND" },
  "1150": { label: "SCHEMATRON KONTROL SONUCU HATALI", action: "RESEND" },
  "1160": { label: "XML ŞEMA KONTROLÜNDEN GEÇEMEDİ", action: "RESEND" },
  "1161": { label: "İMZA SAHİBİ TCKN VKN ALINAMADI", action: "RESEND" },
  "1162": { label: "İMZA KAYDEDİLEMEDİ", action: "RESEND" },
  "1163": { label: "GÖNDERİLEN ZARF DAHA ÖNCE KAYITLI BELGE İÇERİYOR", action: "RESEND" },
  "1170": { label: "YETKİ KONTROL EDİLEMEDİ", action: "RESEND" },
  "1171": { label: "GÖNDERİCİ BİRİM YETKİSİ YOK", action: "RESEND" },
  "1172": { label: "POSTA KUTUSU YETKİSİ YOK", action: "RESEND" },
  "1175": { label: "İMZA YETKİSİ KONTROL EDİLEMEDİ", action: "RESEND" },
  "1176": { label: "İMZA SAHİBİ YETKİSİZ", action: "RESEND" },
  "1177": { label: "GEÇERSİZ İMZA", action: "RESEND" },
  "1180": { label: "ADRES KONTROL EDİLEMEDİ", action: "RESEND" },
  "1181": { label: "ADRES BULUNAMADI", action: "RESEND" },
  "1182": { label: "KULLANICI EKLENEMEDİ", action: "RESEND" },
  "1183": { label: "KULLANICI SİLİNEMEDİ", action: "RESEND" },
  "1190": { label: "SİSTEM YANITI HAZIRLANAMADI", action: "RESEND" },
  "1195": { label: "SİSTEM HATASI", action: "RESEND" },
  "1200": { label: "ZARF BAŞARIYLA İŞLENDİ", action: "WAIT" },
  "1210": { label: "DOKÜMAN BULUNAN ADRESE GÖNDERİLEMEDİ", action: "WAIT" },
  "1215": { label: "DOKÜMAN GÖNDERİMİ BAŞARISIZ, TEKRAR SONLANDI", action: "RESEND" },
  "1220": { label: "HEDEFTEN SİSTEM YANITI GELMEDİ", action: "WAIT" },
  "1230": { label: "HEDEFTEN SİSTEM YANITI BAŞARISIZ GELDİ", action: "RESEND" },
  "1300": { label: "BAŞARIYLA TAMAMLANDI", action: "FINAL" },
};

export function describeIzibizStatus(code?: string | number | null, kind: "outbox" | "inbox" | "earchive" = "outbox"): string {
  const k = String(code ?? "").trim();
  if (!k) return "Bilinmiyor";
  if (kind === "earchive") return IZIBIZ_EARCHIVE_STATUS[k] || k;
  if (kind === "inbox") return IZIBIZ_EINVOICE_INBOX_STATUS[k]?.label || IZIBIZ_GIB_STATUS_CODES[k]?.label || k;
  return IZIBIZ_EINVOICE_OUTBOX_STATUS[k]?.label || IZIBIZ_GIB_STATUS_CODES[k]?.label || k;
}
