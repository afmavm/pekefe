const PLACEHOLDER_ADDRESS_SET = new Set([
  "",
  "türkiye",
  "turkiye",
  "açık adres bulunmamaktadır",
  "acik adres bulunmamaktadir",
  "adres bilgisi girilmemiştir",
  "adres bilgisi girilmemiştir.",
  "açık adres belirtilmemiştir",
  "açık adres belirtilmemiştir.",
  "müşteri adres bilgisi kayıtlı değil",
  "adres kayıtlı değil",
  "adres bulunamadı",
  "belirtilmedi",
  "-",
  "—",
  "null",
  "undefined",
]);

const PLACEHOLDER_NAME_SET = new Set([
  "",
  "bilinmeyen",
  "müşteri",
  "paytr müşterisi",
  "pekefe müşterisi",
  "değerli müşterimiz",
  "null",
  "undefined",
]);

const PLACEHOLDER_PHONE_SET = new Set([
  "",
  "belirtilmedi",
  "05000000000",
  "5000000000",
  "-",
  "—",
  "null",
  "undefined",
]);

export function isMeaningfulAddress(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLocaleLowerCase("tr-TR");
  return !PLACEHOLDER_ADDRESS_SET.has(lower);
}

export function pickBestAddress(...candidates: Array<unknown>): string {
  for (const candidate of candidates) {
    if (isMeaningfulAddress(candidate)) {
      return String(candidate).trim();
    }
  }
  return "";
}

export function isMeaningfulPhone(value: unknown): boolean {
  if (typeof value !== "string" && typeof value !== "number") return false;
  const trimmed = String(value).trim();
  if (!trimmed) return false;
  const lower = trimmed.toLocaleLowerCase("tr-TR");
  if (PLACEHOLDER_PHONE_SET.has(lower)) return false;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 7 && digits !== "05000000000" && digits !== "5000000000";
}

export function pickBestPhone(...candidates: Array<unknown>): string {
  for (const candidate of candidates) {
    if (isMeaningfulPhone(candidate)) {
      return String(candidate).trim();
    }
  }
  return "";
}

export function pickBestName(...candidates: Array<unknown>): string {
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;
    if (!PLACEHOLDER_NAME_SET.has(trimmed.toLocaleLowerCase("tr-TR"))) {
      return trimmed;
    }
  }
  return "";
}

export function extractCityFromAddress(address: unknown, fallback = "Erzurum"): string {
  if (!isMeaningfulAddress(address)) return fallback;
  const text = String(address).trim();
  if (text.includes("/")) {
    const parts = text.split("/").map((p) => p.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && last.length >= 2 && last.length <= 32) {
      return last;
    }
  }
  return fallback;
}
