import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";

export interface FirmBankAccount {
  id: string;
  bankName: string;
  branch: string;
  accountNumber: string;
  accountHolder: string;
  iban: string;
  rawIban: string;
  currency: string;
  type: string;
}

export interface FirmBankContext {
  banks: FirmBankAccount[];
  legalHolder: string;
  contactPhone: string;
  whatsappUrl: string;
}

export function normalizeIbanKey(raw?: string | null): string {
  return String(raw || "")
    .replace(/\s+/g, "")
    .toUpperCase()
    .trim();
}

export function formatIbanDisplay(raw?: string | null): string {
  const clean = normalizeIbanKey(raw);
  if (!clean) return "";
  return clean.replace(/(.{4})/g, "$1 ").trim();
}

/**
 * Repairs common UTF-8 double-encoded Turkish mojibake strings (e.g. "Ä°SPÄ°R ÅžUBESÄ°").
 */
export function repairMojibake(value?: string | null): string {
  const text = String(value || "").trim();
  if (!text) return "";
  if (!/[ÃÄÅ]/.test(text)) return text;
  try {
    const decoded = Buffer.from(text, "latin1").toString("utf8");
    if (decoded && !decoded.includes("\uFFFD")) {
      return decoded.trim();
    }
  } catch {
    // Keep original if conversion fails
  }
  return text;
}

function normalizeWhatsappUrl(rawWhatsapp?: string | null, rawPhone?: string | null): string {
  const raw = String(rawWhatsapp || "").trim();
  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }
  const digits = String(raw || rawPhone || "905374408570").replace(/\D/g, "");
  const normalized = digits.startsWith("0")
    ? `9${digits}`
    : digits.length === 10
      ? `90${digits}`
      : digits || "905374408570";
  return `https://wa.me/${normalized}`;
}

function readJsonFileSafe<T>(filePath: string): T | null {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
    }
  } catch {
    // Ignore parse/IO errors on optional fallback files
  }
  return null;
}

function extractIbansFromInvoiceFooter(html: string | undefined | null, fallbackHolder: string): FirmBankAccount[] {
  const source = String(html || "");
  if (!source) return [];

  const matches = source.match(/TR\d{2}(?:\s?[0-9A-Z]){22}/gi) || [];
  const extracted: FirmBankAccount[] = [];
  const seen = new Set<string>();

  for (const m of matches) {
    const key = normalizeIbanKey(m);
    if (key.length !== 26 || seen.has(key)) continue;
    seen.add(key);

    let bankName = "Resmi Banka Hesabı";
    const rowIdx = source.indexOf(m);
    if (rowIdx > 0) {
      const slice = source.slice(Math.max(0, rowIdx - 220), rowIdx);
      const cellTexts = slice.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (/ziraat/i.test(cellTexts)) bankName = "ZİRAAT BANKASI";
      else if (/halkbank|halk bank/i.test(cellTexts)) bankName = "HALKBANK";
      else if (/vakıf|vakif/i.test(cellTexts)) bankName = "VAKIFBANK";
      else if (/iş bank|is bank/i.test(cellTexts)) bankName = "TÜRKİYE İŞ BANKASI";
      else if (/garanti/i.test(cellTexts)) bankName = "GARANTİ BBVA";
      else if (/akbank/i.test(cellTexts)) bankName = "AKBANK";
      else if (/yapı kredi|yapi kredi/i.test(cellTexts)) bankName = "YAPI KREDİ";
      else if (/kuveyt/i.test(cellTexts)) bankName = "KUVEYT TÜRK";
    }

    extracted.push({
      id: `footer-${key}`,
      bankName,
      branch: "",
      accountNumber: "",
      accountHolder: fallbackHolder,
      iban: formatIbanDisplay(key),
      rawIban: key,
      currency: "TRY",
      type: "VADESIZ",
    });
  }

  return extracted;
}

/**
 * Resolves all active firm bank accounts from live Prisma DB (`Bank` & `CMSData`),
 * falling back cleanly to `data/banks.json` and `public/data/cms_settings_fallback.json`.
 */
export async function resolveActiveFirmBanks(): Promise<FirmBankContext> {
  const cms = await prisma.cMSData.findUnique({ where: { id: "singleton" } }).catch(() => null);
  const fb = readJsonFileSafe<Record<string, any>>(
    path.join(process.cwd(), "public", "data", "cms_settings_fallback.json")
  );

  const ownerFullName = [cms?.companyOwnerName, cms?.companyOwnerSurname]
    .map((s) => repairMojibake(s))
    .filter(Boolean)
    .join(" ")
    .trim();

  const legalHolder =
    repairMojibake(cms?.companyName) ||
    ownerFullName ||
    repairMojibake(fb?.companyName) ||
    "İLHAN EFE";

  const contactPhone = repairMojibake(cms?.contactPhone) || repairMojibake(fb?.contactPhone) || "+90 537 440 85 70";
  const whatsappUrl = normalizeWhatsappUrl(cms?.socialWhatsapp || fb?.socialWhatsapp, contactPhone);

  const byIban = new Map<string, FirmBankAccount>();
  const addBank = (entry: Partial<FirmBankAccount> & { iban?: string | null; name?: string | null }) => {
    const key = normalizeIbanKey(entry.iban);
    if (!key) return;
    if (byIban.has(key)) return;

    byIban.set(key, {
      id: String(entry.id || `bank-${key}`),
      bankName: repairMojibake(entry.bankName || entry.name) || "Banka Hesabı",
      branch: repairMojibake(entry.branch),
      accountNumber: repairMojibake(entry.accountNumber),
      accountHolder: repairMojibake(entry.accountHolder) || legalHolder,
      iban: formatIbanDisplay(key),
      rawIban: key,
      currency: String(entry.currency || "TRY").toUpperCase(),
      type: String(entry.type || "VADESIZ").toUpperCase(),
    });
  };

  // 1. Live Prisma `Bank` table (Muhasebe > Banka Hesapları)
  const dbBanks = await prisma.bank.findMany({ orderBy: { name: "asc" } }).catch(() => []);
  if (Array.isArray(dbBanks)) {
    for (const b of dbBanks) {
      if (b?.iban && normalizeIbanKey(b.iban)) {
        addBank({
          id: b.id,
          bankName: b.name,
          branch: b.branch || "",
          accountNumber: b.accountNumber || "",
          accountHolder: legalHolder,
          iban: b.iban,
          currency: b.currency || "TRY",
          type: b.type || "VADESIZ",
        });
      }
    }
  }

  // 2. Primary CMS bank settings (`CMSData.bankName` / `CMSData.bankIban`)
  if (cms?.bankIban && normalizeIbanKey(cms.bankIban)) {
    addBank({
      id: "cms-primary",
      bankName: cms.bankName || "HALKBANK",
      accountHolder: legalHolder,
      iban: cms.bankIban,
    });
  }

  // 3. Local JSON banks fallback (`data/banks.json`) when DB has no banks
  if (byIban.size === 0) {
    const localBanks = readJsonFileSafe<any[]>(path.join(process.cwd(), "data", "banks.json"));
    if (Array.isArray(localBanks)) {
      for (const b of localBanks) {
        if (b?.iban && normalizeIbanKey(b.iban)) {
          addBank({
            id: b.id,
            bankName: b.bankName || b.name,
            branch: b.branch || "",
            accountNumber: b.accountNumber || "",
            accountHolder: b.accountHolder || legalHolder,
            iban: b.iban,
            currency: b.currency || "TRY",
            type: b.type || "VADESIZ",
          });
        }
      }
    }
  }

  // 4. Local CMS fallback (`public/data/cms_settings_fallback.json`)
  if (byIban.size === 0 && fb?.bankIban && normalizeIbanKey(fb.bankIban)) {
    addBank({
      id: "cms-fallback",
      bankName: fb.bankName || "HALKBANK",
      accountHolder: legalHolder,
      iban: fb.bankIban,
    });
  }

  // 5. Last-resort extraction from CMS `companyInvoiceFooter` HTML if all above sources are empty
  if (byIban.size === 0) {
    const footerBanks = extractIbansFromInvoiceFooter(cms?.companyInvoiceFooter || fb?.companyInvoiceFooter, legalHolder);
    for (const fbBank of footerBanks) {
      addBank(fbBank);
    }
  }

  return {
    banks: Array.from(byIban.values()),
    legalHolder,
    contactPhone,
    whatsappUrl,
  };
}
