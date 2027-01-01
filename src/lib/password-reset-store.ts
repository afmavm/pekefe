import crypto from "crypto";
import fs from "fs";
import path from "path";

const STORE_PATH = path.join(process.cwd(), "data", "password_reset_tokens.json");
const CODE_TTL_MS = 15 * 60 * 1000; // 15 dakika
const MAX_ATTEMPTS = 5;

interface ResetRecord {
  email: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

let ephemeralResetSecret: string | null = null;
let warnedMissingSecret = false;

function getResetHmacSecret(): string {
  const envSecret = process.env.NEXTAUTH_SECRET?.trim();
  if (envSecret) return envSecret;
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn("[PASSWORD_RESET_STORE] NEXTAUTH_SECRET is unset; using ephemeral runtime HMAC secret.");
  }
  if (!ephemeralResetSecret) {
    ephemeralResetSecret = crypto.randomBytes(32).toString("hex");
  }
  return ephemeralResetSecret;
}

function hashCode(email: string, code: string): string {
  const secret = getResetHmacSecret();
  return crypto
    .createHmac("sha256", secret)
    .update(`${email.toLowerCase().trim()}:${code.trim()}`)
    .digest("hex");
}

function readRecords(): ResetRecord[] {
  try {
    if (!fs.existsSync(STORE_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf-8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRecords(records: ResetRecord[]) {
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const now = Date.now();
    const active = records.filter((r) => r.expiresAt > now).slice(0, 500);
    fs.writeFileSync(STORE_PATH, JSON.stringify(active, null, 2), "utf-8");
  } catch (err) {
    console.error("[PASSWORD_RESET_STORE] Write failed:", err);
  }
}

export function issuePasswordResetCode(email: string): string {
  const cleanEmail = email.toLowerCase().trim();
  const code = String(crypto.randomInt(100000, 1000000));
  const now = Date.now();
  const records = readRecords().filter((r) => r.email !== cleanEmail);
  records.unshift({
    email: cleanEmail,
    codeHash: hashCode(cleanEmail, code),
    expiresAt: now + CODE_TTL_MS,
    attempts: 0,
    createdAt: now,
  });
  writeRecords(records);
  return code;
}

export function verifyAndConsumeResetCode(
  email: string,
  code: string
): { ok: boolean; error?: string } {
  const cleanEmail = email.toLowerCase().trim();
  const cleanCode = String(code || "").trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, error: "Geçersiz doğrulama kodu formatı (6 haneli kod gerekli)." };
  }

  const records = readRecords();
  const idx = records.findIndex((r) => r.email === cleanEmail);
  if (idx === -1) {
    return { ok: false, error: "Geçerli bir şifre sıfırlama kodu bulunamadı. Lütfen yeni kod talep edin." };
  }

  const rec = records[idx];
  if (Date.now() > rec.expiresAt) {
    records.splice(idx, 1);
    writeRecords(records);
    return { ok: false, error: "Doğrulama kodunun süresi dolmuş. Lütfen yeni kod talep edin." };
  }

  if (rec.attempts >= MAX_ATTEMPTS) {
    records.splice(idx, 1);
    writeRecords(records);
    return { ok: false, error: "Çok fazla hatalı deneme yapıldı. Lütfen yeni bir doğrulama kodu talep edin." };
  }

  const expected = Buffer.from(rec.codeHash, "hex");
  const actual = Buffer.from(hashCode(cleanEmail, cleanCode), "hex");
  const isMatch = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!isMatch) {
    rec.attempts += 1;
    if (rec.attempts >= MAX_ATTEMPTS) {
      records.splice(idx, 1);
    }
    writeRecords(records);
    return { ok: false, error: "Doğrulama kodu hatalı." };
  }

  // Tek kullanımlık: doğrulanan kodu tüket
  records.splice(idx, 1);
  writeRecords(records);
  return { ok: true };
}
