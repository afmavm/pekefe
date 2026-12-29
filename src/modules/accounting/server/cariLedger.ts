function toAsciiUpper(val: string | null | undefined): string {
  return String(val || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ıİ]/g, "I")
    .replace(/[şŞ]/g, "S")
    .replace(/[ğĞ]/g, "G")
    .replace(/[üÜ]/g, "U")
    .replace(/[öÖ]/g, "O")
    .replace(/[çÇ]/g, "C")
    .toUpperCase();
}

export const CREDIT_TRANSACTION_KEYWORDS = [
  "TAHSILAT",
  "ALIS",
  "IADE",
  "IPTAL",
  "ALACAK_DEVIR",
  "ALACAK",
];

const ORDER_REF_REGEX = /(PKF-?[A-Z0-9-]+|B2B-?[A-Z0-9-]+|ORD-?[A-Z0-9-]+)/i;

export function normalizeOrderLedgerKey(val: string | null | undefined): string {
  return toAsciiUpper(val).replace(/[^A-Z0-9]/g, "");
}

export function extractOrderRefFromText(text: string | null | undefined): string | null {
  const match = String(text || "").match(ORDER_REF_REGEX);
  return match ? match[1] : null;
}

export function isCreditTransactionType(rawType: string | null | undefined): boolean {
  const upper = toAsciiUpper(rawType);
  return CREDIT_TRANSACTION_KEYWORDS.some((k) => upper.includes(k));
}

export function isSaleOrderDebitType(rawType: string | null | undefined): boolean {
  const upper = toAsciiUpper(rawType).trim();
  if (!upper || isCreditTransactionType(rawType)) return false;
  if (upper.includes("ODEME") || upper.includes("DEVIR") || upper.includes("FAIZ")) {
    return false;
  }
  return (
    upper === "SATIS" ||
    upper.includes("SATIS") ||
    upper.includes("FATURA") ||
    upper === "IS_ALMA" ||
    upper === "SIPARIS"
  );
}

export function isCreditLedgerInvoice(inv: any): boolean {
  const typeUpper = toAsciiUpper(inv?.type);
  if (typeUpper.includes("ALIS_IADEMIZ")) return false; // Tedarikçiye kesilen iade faturası borcumuzu düşürür (+balance)
  return typeUpper.includes("ALIS") || typeUpper.includes("IADE") || typeUpper.includes("ALACAK");
}

export function isNonFinancialLedgerInvoice(inv: any): boolean {
  const statusUpper = toAsciiUpper(inv?.status).trim();
  if (
    statusUpper === "IPTAL" ||
    statusUpper === "TASLAK" ||
    statusUpper === "DRAFT" ||
    statusUpper === "VOID"
  ) {
    return true;
  }

  const typeUpper = toAsciiUpper(inv?.type).trim();
  if (
    typeUpper.includes("IRSALIYE") ||
    typeUpper === "TEKLIF" ||
    typeUpper === "SIPARIS" ||
    typeUpper === "KONSINYE"
  ) {
    return true;
  }

  const meta = inv?.items && typeof inv.items === "object" && !Array.isArray(inv.items)
    ? (inv.items as any).meta
    : null;

  if (meta) {
    if (meta.etkisiz === true) return true;
    const muhasebeStatus = toAsciiUpper(meta.muhasebeDurumu).trim();
    if (muhasebeStatus === "TASLAK" || muhasebeStatus === "IPTAL") {
      return true;
    }
    const metaBelgeTipi = toAsciiUpper(meta.belgeTipi).trim();
    if (
      metaBelgeTipi === "TEKLIF" ||
      metaBelgeTipi === "SIPARIS" ||
      metaBelgeTipi === "KONSINYE" ||
      metaBelgeTipi === "IRSALIYE" ||
      metaBelgeTipi === "E-IRSALIYE" ||
      metaBelgeTipi === "PROFORMA"
    ) {
      return true;
    }
  }

  const notes = String(inv?.notes || "").trim();
  const leadingBracketMatch = notes.match(/^\[([^\]]+)\]/);
  if (leadingBracketMatch) {
    const tagUpper = toAsciiUpper(leadingBracketMatch[1]).trim();
    if (
      tagUpper === "TEKLIF" ||
      tagUpper === "SIPARIS" ||
      tagUpper === "KONSINYE" ||
      tagUpper === "IRSALIYE" ||
      tagUpper === "E-IRSALIYE" ||
      tagUpper === "PROFORMA"
    ) {
      return true;
    }
  }

  return false;
}

export interface LedgerRow {
  id: string;
  date: string | Date;
  type: string;
  source: "TX" | "INVOICE" | "ORDER";
  paymentMethod?: string;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface ComputeLedgerResult {
  rows: LedgerRow[];
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
}

/**
 * Computes deduplicated current account ledger rows and totals across
 * Transactions, Invoices, and Orders.
 *
 * Rules:
 * 1. Draft / cancelled / waybill / non-financial (Teklif, Sipariş, Konsinye) invoices
 *    do not enter the financial balance.
 * 2. When an order already has an active financial Invoice (e.g. e-Arşiv / e-Fatura),
 *    the provisional sale-side order Transaction (`Satış Faturası` / `SATIS` created at
 *    checkout or order creation) is superseded by the Invoice so the customer is never
 *    double-debited. Credit transactions (`TAHSILAT`, `IADE`, `IPTAL`, `ALIS`, etc.)
 *    are always preserved.
 * 3. Manual ERP multi-line invoices (`actions/route.ts`) that wrote both an Invoice
 *    and a matching non-order Transaction are paired 1-to-1 and counted once.
 * 4. Orders not yet covered by any active financial Invoice or sale Transaction enter
 *    as ORDER rows (unless cancelled or returned).
 */
export function computeAccountLedger(params: {
  openingBalance?: number | string | { toNumber?: () => number } | null;
  transactions?: any[];
  invoices?: any[];
  orders?: any[];
  deduplicateCrossSources?: boolean;
}): ComputeLedgerResult {
  const rawOpening = params.openingBalance;
  const openingBalance =
    typeof rawOpening === "object" && rawOpening !== null && typeof rawOpening.toNumber === "function"
      ? rawOpening.toNumber()
      : Number(rawOpening || 0);
  const txs = Array.isArray(params.transactions) ? params.transactions : [];
  const invoices = Array.isArray(params.invoices) ? params.invoices : [];
  const orders = Array.isArray(params.orders) ? params.orders : [];
  const deduplicateCrossSources = params.deduplicateCrossSources !== false;

  const activeInvoices = invoices.filter((inv) => !isNonFinancialLedgerInvoice(inv));

  // Track orders covered by an active financial SALE Invoice
  // (Return / IADE or ALIS invoices must NEVER supersede the original sale debit transaction)
  const invoicedOrderKeys = new Set<string>();
  const processedOrderKeys = new Set<string>();

  for (const inv of activeInvoices) {
    if (isCreditLedgerInvoice(inv)) continue;
    if (inv.orderId) {
      const k = normalizeOrderLedgerKey(inv.orderId);
      if (k) invoicedOrderKeys.add(k);
    }
    const noteOrdRef = extractOrderRefFromText(inv.notes);
    if (noteOrdRef) {
      const k = normalizeOrderLedgerKey(noteOrdRef);
      if (k) invoicedOrderKeys.add(k);
    }
  }

  for (const k of invoicedOrderKeys) {
    processedOrderKeys.add(k);
  }

  // Pair mirrored Invoice <-> Transaction entries:
  // 1) RMA IADE credit-note Invoice + IADE Transaction for the same order & amount
  // 2) Non-order manual ERP multi-line Invoice + Transaction (`actions/route.ts`)
  const supersededTxIds = new Set<string>();
  if (deduplicateCrossSources) {
    const usedTxIds = new Set<string>();

    for (const inv of activeInvoices) {
      const invTypeUpper = toAsciiUpper(inv.type);
      const invOrderRef = inv.orderId || extractOrderRefFromText(inv.notes);
      const invOrderKey = normalizeOrderLedgerKey(invOrderRef);
      const invAmt = Math.abs(Number(inv.totalAmount || 0));

      // Pair RMA return Invoice (`type: IADE`) with its paired `IADE` Transaction
      if (invOrderKey && invTypeUpper.includes("IADE")) {
        const pairedRmaTx = txs.find((tx) => {
          if (!tx?.id || usedTxIds.has(tx.id)) return false;
          if (!toAsciiUpper(tx.type).includes("IADE")) return false;
          const txOrdKey = normalizeOrderLedgerKey(extractOrderRefFromText(tx.description));
          if (txOrdKey !== invOrderKey) return false;
          const txAmt = Math.abs(Number(tx.amount || 0));
          return Math.abs(txAmt - invAmt) <= 0.01;
        });
        if (pairedRmaTx?.id) {
          usedTxIds.add(pairedRmaTx.id);
          supersededTxIds.add(pairedRmaTx.id);
        }
        continue;
      }

      if (invOrderRef) continue; // Sale-side order invoices are handled via invoicedOrderKeys

      const invIsCredit = isCreditLedgerInvoice(inv);
      const invTime = inv.date ? new Date(inv.date).getTime() : NaN;
      const meta = inv?.items && typeof inv.items === "object" && !Array.isArray(inv.items)
        ? (inv.items as any).meta
        : null;
      const rawBelgeNo = String(
        meta?.belgeNo ||
          (inv.externalLink && !String(inv.externalLink).startsWith("/") ? inv.externalLink : "") ||
          ""
      ).trim();

      const matchedTx = txs.find((tx) => {
        if (!tx?.id || usedTxIds.has(tx.id)) return false;
        const txIsCredit = isCreditTransactionType(tx.type);
        const txTypeUpper = toAsciiUpper(tx.type);
        // TAHSILAT / ODEME / IADE / IPTAL / DEVIR are never mirrors of an Invoice
        if (
          txTypeUpper.includes("TAHSILAT") ||
          txTypeUpper.includes("ODEME") ||
          txTypeUpper.includes("IADE") ||
          txTypeUpper.includes("IPTAL") ||
          txTypeUpper.includes("DEVIR")
        ) {
          return false;
        }
        if (txIsCredit !== invIsCredit) return false;

        const txAmt = Math.abs(Number(tx.amount || 0));
        if (Math.abs(txAmt - invAmt) > 0.01) return false;

        const txOrdRef = extractOrderRefFromText(tx.description);
        if (txOrdRef) return false;

        if (rawBelgeNo && String(tx.description || "").includes(`(#${rawBelgeNo})`)) {
          return true;
        }

        if (meta?.createdBy && !isNaN(invTime) && tx.date) {
          const txTime = new Date(tx.date).getTime();
          if (!isNaN(txTime) && Math.abs(txTime - invTime) <= 120_000) {
            return true;
          }
        }

        return false;
      });

      if (matchedTx?.id) {
        usedTxIds.add(matchedTx.id);
        supersededTxIds.add(matchedTx.id);
      }
    }
  }

  const allRows: LedgerRow[] = [];

  for (const tx of txs) {
    const isCredit = isCreditTransactionType(tx.type);
    const txOrdRef = extractOrderRefFromText(tx.description);
    const txOrdKey = txOrdRef ? normalizeOrderLedgerKey(txOrdRef) : "";

    if (deduplicateCrossSources) {
      if (tx.id && supersededTxIds.has(tx.id)) {
        continue;
      }
      // If a provisional sale debit Transaction was generated for an order that now has an
      // active financial Invoice, keep the Invoice as the single authoritative sale debit row.
      // Refund payouts (`ODEME`) or balance transfers (`BORC_DEVIR`) must NEVER be suppressed.
      if (!isCredit && txOrdKey && invoicedOrderKeys.has(txOrdKey) && isSaleOrderDebitType(tx.type)) {
        continue;
      }
    }

    if (!isCredit && txOrdKey) {
      processedOrderKeys.add(txOrdKey);
    }

    const amt = Math.abs(Number(tx.amount || 0));
    allRows.push({
      id: tx.id,
      date: tx.date || new Date().toISOString(),
      type: tx.type || "İŞLEM",
      source: "TX",
      paymentMethod: tx.paymentMethod || "",
      description: tx.description || `${tx.type || "Finansal İşlem"}`,
      debit: isCredit ? 0 : amt,
      credit: isCredit ? amt : 0,
      runningBalance: 0,
    });
  }

  for (const inv of activeInvoices) {
    const invTypeUpper = toAsciiUpper(inv.type);
    const isCredit = isCreditLedgerInvoice(inv);
    const amt = Math.abs(Number(inv.totalAmount || 0));

    const eInvoiceNoMatch = String(inv.notes || "").match(/e-Fatura No:\s*([A-Z0-9-]+)/i);
    const eInvoiceNo = eInvoiceNoMatch ? eInvoiceNoMatch[1] : null;
    const linkedOrdNo = inv.orderId || extractOrderRefFromText(inv.notes);
    const docTypeTitle =
      invTypeUpper.includes("IADE")
        ? "İade Faturası / Alacak Dekontu"
        : inv.type === "e-Arşiv"
        ? "e-Arşiv Fatura"
        : inv.type === "e-Fatura"
        ? "e-Fatura"
        : isCredit
        ? "Alış Faturası"
        : "Satış Faturası";

    const invoiceDescParts = [docTypeTitle];
    if (eInvoiceNo) invoiceDescParts.push(`No: ${eInvoiceNo}`);
    if (linkedOrdNo) invoiceDescParts.push(`Sipariş #${linkedOrdNo}`);

    allRows.push({
      id: inv.id,
      date: inv.date || new Date().toISOString(),
      type: inv.type || "FATURA",
      source: "INVOICE",
      description: invoiceDescParts.join(" — "),
      debit: isCredit ? 0 : amt,
      credit: isCredit ? amt : 0,
      runningBalance: 0,
    });
  }

  for (const o of orders) {
    const ordKey = normalizeOrderLedgerKey(o.orderNumber || o.id);
    const idKey = normalizeOrderLedgerKey(o.id);
    if ((ordKey && processedOrderKeys.has(ordKey)) || (idKey && processedOrderKeys.has(idKey))) {
      continue;
    }
    const stUpper = toAsciiUpper(o.status);
    if (stUpper.includes("IPTAL") || stUpper.includes("IADE")) {
      continue;
    }

    const totalAmt = Math.abs(Number(o.total ?? o.amount ?? 0));
    allRows.push({
      id: o.id,
      date: o.date || o.createdAt || new Date().toISOString(),
      type: "SİPARİŞ",
      source: "ORDER",
      description: `Sipariş #${o.orderNumber || o.id}`,
      debit: totalAmt,
      credit: 0,
      runningBalance: 0,
    });
  }

  allRows.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let running = openingBalance;
  for (const row of allRows) {
    running += (row.debit || 0) - (row.credit || 0);
    row.runningBalance = Number(running.toFixed(2));
  }

  const totalDebit = Number(allRows.reduce((acc, r) => acc + (r.debit || 0), 0).toFixed(2));
  const totalCredit = Number(allRows.reduce((acc, r) => acc + (r.credit || 0), 0).toFixed(2));
  const netBalance = Number((openingBalance + totalDebit - totalCredit).toFixed(2));

  return {
    rows: allRows,
    totalDebit,
    totalCredit,
    netBalance,
  };
}
