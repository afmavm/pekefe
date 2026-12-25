import {
  getConfiguredEfaturaProvider,
  getIzibizSettings,
  isIzibizConfigured,
} from "@/lib/izibiz/izibizConfig";
import {
  issueLegalDespatchToIzibiz,
  issueLegalInvoiceToIzibiz,
} from "@/lib/izibiz/izibizService";
import { getNesSettings, isNesConfigured } from "@/lib/nes/nesConfig";
import {
  issueLegalDespatchToNes,
  issueLegalInvoiceForOrder,
} from "@/lib/nes/nesService";

export type ResolvedEfaturaProvider = "izibiz" | "nes" | "local";

/**
 * Yönetici tercihine ("izibiz" | "nes" | "auto") ve kimlik bilgisi doluluğuna göre
 * aktif e-Belge entegratörünü çözümler.
 */
export function resolveActiveEfaturaProvider(): ResolvedEfaturaProvider {
  const pref = getConfiguredEfaturaProvider();
  const izReady = isIzibizConfigured();
  const nesReady = isNesConfigured();

  if (pref === "izibiz") return izReady ? "izibiz" : nesReady ? "nes" : "local";
  if (pref === "nes") return nesReady ? "nes" : izReady ? "izibiz" : "local";

  // "auto": hangisi yapılandırılmışsa (öncelik İzibiz veya NES) onu kullan
  if (izReady) return "izibiz";
  if (nesReady) return "nes";
  return "local";
}

export function isAnyEfaturaAutoIssueEnabled(): boolean {
  const provider = resolveActiveEfaturaProvider();
  if (provider === "izibiz") return getIzibizSettings().autoIssueOnPaid;
  if (provider === "nes") return getNesSettings().autoIssueOnPaid;
  return false;
}

export async function issueActiveLegalInvoiceForOrder(params: {
  orderId?: string;
  invoiceId?: string;
  forceDirectSend?: boolean;
  invoiceTypeCode?: "SATIS" | "IADE";
  source?: string;
}) {
  const provider = resolveActiveEfaturaProvider();
  if (provider === "izibiz") {
    return issueLegalInvoiceToIzibiz(params);
  }
  return issueLegalInvoiceForOrder(params);
}

export async function issueActiveLegalDespatch(params: {
  despatchId: string;
  forceDirectSend?: boolean;
}) {
  const provider = resolveActiveEfaturaProvider();
  if (provider === "izibiz") {
    return issueLegalDespatchToIzibiz(params);
  }
  return issueLegalDespatchToNes(params);
}
