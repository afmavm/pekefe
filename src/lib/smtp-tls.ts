import { getLiveEnv } from "./env-helper";

/**
 * Returns Nodemailer TLS options with strict certificate verification enabled by default.
 * Set `SMTP_TLS_REJECT_UNAUTHORIZED="false"` in `.env` only when connecting to a trusted
 * internal relay that uses a self-signed certificate.
 */
export function getSmtpTlsOptions(allowInsecureOverride = false): { rejectUnauthorized: boolean } {
  if (allowInsecureOverride) {
    return { rejectUnauthorized: false };
  }
  const raw = getLiveEnv("SMTP_TLS_REJECT_UNAUTHORIZED", "true").trim().toLowerCase();
  return {
    rejectUnauthorized: raw !== "false",
  };
}
