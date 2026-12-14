import dns from "node:dns";

const COMMON_DOMAIN_TYPOS: Record<string, string> = {
  "hatmail.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmil.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotmaill.com": "hotmail.com",
  "hotmeil.com": "hotmail.com",
  "homail.com": "hotmail.com",
  "htmail.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmail.cm": "hotmail.com",
  "gamil.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.co": "gmail.com",
  "gmil.com": "gmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outloook.com": "outlook.com",
  "otlook.com": "outlook.com",
  "outlook.con": "outlook.com",
  "yaho.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "icoud.com": "icloud.com",
  "iclod.com": "icloud.com",
  "iclould.com": "icloud.com",
  "yadex.com": "yandex.com",
  "yandx.com": "yandex.com",
};

const DEFINITIVE_DNS_MISSING_CODES = new Set([
  "ENOTFOUND",
  "ENODATA",
  "NXDOMAIN",
  "NOTFOUND",
]);

export interface EmailDomainValidationResult {
  valid: boolean;
  normalizedEmail: string;
  suggestedEmail?: string;
  error?: string;
}

function withDnsTimeout<T>(promise: Promise<T>, timeoutMs = 2000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("DNS_TIMEOUT")), timeoutMs)
    ),
  ]);
}

/**
 * Validates that an email address does not use a known misspelled domain
 * (e.g. hatmail.com -> hotmail.com) and verifies MX/A DNS records when possible.
 */
export async function validateEmailDomain(
  rawEmail: string
): Promise<EmailDomainValidationResult> {
  const normalizedEmail = String(rawEmail || "").trim().toLowerCase();
  const atIndex = normalizedEmail.lastIndexOf("@");
  if (atIndex <= 0 || atIndex === normalizedEmail.length - 1) {
    return {
      valid: false,
      normalizedEmail,
      error: "Geçerli bir e-posta adresi giriniz.",
    };
  }

  const localPart = normalizedEmail.slice(0, atIndex);
  const domain = normalizedEmail.slice(atIndex + 1);

  if (!domain.includes(".") || domain.startsWith(".") || domain.endsWith(".")) {
    return {
      valid: false,
      normalizedEmail,
      error: "E-posta alan adı geçersiz görünüyor. Lütfen kontrol ediniz.",
    };
  }

  const typoFix = COMMON_DOMAIN_TYPOS[domain];
  if (typoFix) {
    const suggestedEmail = `${localPart}@${typoFix}`;
    return {
      valid: false,
      normalizedEmail,
      suggestedEmail,
      error: `E-posta alan adında (${domain}) yazım hatası var. "${suggestedEmail}" yazmak istemiş olabilir misiniz?`,
    };
  }

  try {
    const mxRecords = await withDnsTimeout(dns.promises.resolveMx(domain), 2000);
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      return { valid: true, normalizedEmail };
    }
  } catch (mxErr: any) {
    const code = String(mxErr?.code || "").toUpperCase();
    if (!DEFINITIVE_DNS_MISSING_CODES.has(code)) {
      // Fail open on transient network/DNS timeouts so valid users aren't blocked
      return { valid: true, normalizedEmail };
    }
  }

  // Fallback to A record check in case domain accepts mail via bare A record without MX
  try {
    const aRecords = await withDnsTimeout(dns.promises.resolve4(domain), 1500);
    if (Array.isArray(aRecords) && aRecords.length > 0) {
      return { valid: true, normalizedEmail };
    }
  } catch (aErr: any) {
    const code = String(aErr?.code || "").toUpperCase();
    if (DEFINITIVE_DNS_MISSING_CODES.has(code)) {
      return {
        valid: false,
        normalizedEmail,
        error: `"${domain}" alan adı bulunamadı veya e-posta alamıyor. Lütfen adresinizi kontrol ediniz.`,
      };
    }
  }

  return { valid: true, normalizedEmail };
}
