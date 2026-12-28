import fs from "fs";
import path from "path";
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import { prisma, withTimeout } from "@/lib/prisma";
import { readLocalOrders } from "@/lib/jsonOrderDb";
import { extractCityFromAddress, pickBestAddress, pickBestName, pickBestPhone } from "@/lib/order-address";
import { findPendingPaytrMatch, readPendingPaytrOrdersMap } from "@/lib/order-contact-sync";
import { parseOrderSummaryBackend } from "@/modules/orders/server/orderActions";
import { recordOrderAuditLog } from "@/modules/orders/server/orderAudit";
import { DespatchService } from "@/modules/despatch/server/despatch-service";
import { create } from "xmlbuilder2";
import { createNesClient } from "./nesClient";
import { getNesSettings, isNesConfigured } from "./nesConfig";
import { buildUblTrInvoiceXml, type UblTrParty } from "./ublTrBuilder";

// Eşzamanlı otomatik fatura tetiklemelerine karşı bellek içi kilit
const inFlightOrderInvoices = new Set<string>();

function readCmsFallbackSync(): any {
  try {
    const p = path.join(process.cwd(), "public", "data", "cms_settings_fallback.json");
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, "utf-8"));
  } catch {}
  return {};
}

export async function resolveCompanySupplierProfile(): Promise<
  UblTrParty & { efaturaPrefix: string; earsivPrefix: string }
> {
  const dbCms = await withTimeout(
    prisma.cMSData.findUnique({ where: { id: "singleton" } }),
    1500,
    null
  ).catch(() => null);

  const fallback = readCmsFallbackSync();
  const cms: any = { ...fallback, ...(dbCms || {}) };

  let name = "PEKEFE İSPİR YÖRESEL ÜRÜNLER";
  let taxId = String(cms.companyTaxNo || "3250088534").trim();
  let taxOffice = String(cms.companyTaxOffice || "İspir Vergi Dairesi").trim();

  if (cms.companyName && String(cms.companyName).trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(cms.companyName);
      name = parsed.name || name;
      taxId = parsed.vkn || taxId;
      taxOffice = parsed.taxOffice || taxOffice;
    } catch {}
  } else if (cms.companyName) {
    name = String(cms.companyName).trim();
  }

  return {
    name,
    firstName: cms.companyOwnerName ? String(cms.companyOwnerName).trim() : undefined,
    familyName: cms.companyOwnerSurname ? String(cms.companyOwnerSurname).trim() : undefined,
    taxId,
    taxOffice,
    address: String(cms.contactAddress || "Çamlıca Mah. No:00 25900 İspir/Erzurum").trim(),
    city: String(cms.companyCity || "Erzurum").trim(),
    district: String(cms.companyDistrict || "İspir").trim(),
    country: "Türkiye",
    phone: String(cms.contactPhone || cms.companyGsm || "+905342709140").trim(),
    email: String(cms.contactEmail || "info@pekefe.com").trim(),
    website: String(cms.companyWebsite || "https://www.pekefe.com").trim(),
    efaturaPrefix: String(cms.efaturaPrefix || "GIB").replace(/[^A-Z0-9]/gi, "").slice(0, 3).toUpperCase() || "GIB",
    earsivPrefix: String(cms.earsivPrefix || "EAR").replace(/[^A-Z0-9]/gi, "").slice(0, 3).toUpperCase() || "EAR",
  };
}

function generateGibSerial(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^A-Z0-9]/gi, "").toUpperCase().padEnd(3, "X").slice(0, 3);
  const year = new Date().getFullYear();
  const seq = String(Math.floor(100000000 + Math.random() * 900000000));
  return `${cleanPrefix}${year}${seq}`;
}

export function extractNesMetadataFromNotes(notes?: string | null): {
  nesUuid?: string;
  nesDocNo?: string;
  nesModule?: "einvoice" | "earchive" | "edespatch" | "esmm" | "emm";
  nesEnvironment?: string;
} {
  const txt = String(notes || "");
  const nesUuid =
    txt.match(/\[NES_UUID:\s*([^\]]+)\]/i)?.[1]?.trim() ||
    txt.match(/UUID:\s*([a-f0-9-]{36})/i)?.[1]?.trim();
  const nesDocNo =
    txt.match(/\[NES_DOC_NO:\s*([^\]]+)\]/i)?.[1]?.trim() ||
    txt.match(/\[e-Fatura No:\s*([A-Za-z0-9]+)\]/i)?.[1]?.trim();
  const modRaw = txt.match(/\[NES_MODULE:\s*([a-z]+)\]/i)?.[1]?.trim().toLowerCase();
  const nesModule =
    modRaw === "einvoice" ||
    modRaw === "earchive" ||
    modRaw === "edespatch" ||
    modRaw === "esmm" ||
    modRaw === "emm"
      ? modRaw
      : undefined;
  const nesEnvironment = txt.match(/\[NES_ENV:\s*([a-z]+)\]/i)?.[1]?.trim();

  return { nesUuid, nesDocNo, nesModule, nesEnvironment };
}

function mapPaymentMethodToGibInternet(methodStr?: string | null): {
  code: "KREDIKARTI/BANKAKARTI" | "EFT/HAVALE" | "KAPIDAODEME" | "ODEMEARACISI" | "DIGER";
  agentName?: string;
} {
  const low = String(methodStr || "").toLocaleLowerCase("tr-TR");
  if (low.includes("paytr") || low.includes("iyzico")) {
    return { code: "ODEMEARACISI", agentName: low.includes("iyzico") ? "Iyzico Ödeme Hizmetleri A.Ş." : "PayTR Ödeme ve Elektronik Para Kuruluşu A.Ş." };
  }
  if (low.includes("kart") || low.includes("credit")) {
    return { code: "KREDIKARTI/BANKAKARTI" };
  }
  if (low.includes("havale") || low.includes("eft")) {
    return { code: "EFT/HAVALE" };
  }
  if (low.includes("kapıda") || low.includes("kapida")) {
    return { code: "KAPIDAODEME" };
  }
  return { code: "EFT/HAVALE" };
}

export interface IssueInvoiceResult {
  success: boolean;
  skipped?: boolean;
  provider: "NES" | "LOCAL_DRAFT";
  invoiceId?: string;
  nesUuid?: string;
  documentNumber?: string;
  documentKind?: "EFATURA" | "EARSIV";
  status?: string;
  pdfUrl?: string;
  xmlContent?: string;
  error?: string;
}

/**
 * Sipariş veya Fatura ID üzerinden yasal çerçevede UBL-TR XML üretip
 * NES Bilgi API (`/einvoice` veya `/earchive`) üzerinden e-Fatura/e-Arşiv düzenler.
 */
export async function issueLegalInvoiceForOrder(params: {
  orderId?: string;
  invoiceId?: string;
  forceDirectSend?: boolean;
  invoiceTypeCode?: "SATIS" | "IADE";
  source?: string;
}): Promise<IssueInvoiceResult> {
  const lockKey = params.invoiceId || params.orderId || "";
  if (!lockKey) {
    return { success: false, provider: "LOCAL_DRAFT", error: "orderId veya invoiceId zorunludur." };
  }

  if (inFlightOrderInvoices.has(lockKey)) {
    return { success: true, skipped: true, provider: "LOCAL_DRAFT", error: "İşlem zaten devam ediyor." };
  }
  inFlightOrderInvoices.add(lockKey);

  try {
    let existingInvoice: any = null;
    if (params.invoiceId) {
      existingInvoice = await prisma.invoice.findUnique({
        where: { id: params.invoiceId },
        include: { currentAccount: true, invoiceItems: true },
      });
    } else if (params.orderId) {
      existingInvoice = await prisma.invoice.findFirst({
        where: {
          orderId: params.orderId,
          isDeleted: false,
          type: { not: "IADE" },
          status: { not: "IPTAL" },
        },
        include: { currentAccount: true, invoiceItems: true },
        orderBy: { date: "desc" },
      });
    }

    // Zaten NES'e gönderilmiş ise mükerrer kesme!
    if (existingInvoice) {
      const meta = extractNesMetadataFromNotes(existingInvoice.notes);
      if (meta.nesUuid && (existingInvoice.status === "ONAYLANDI" || existingInvoice.status === "NES_TASLAK")) {
        return {
          success: true,
          skipped: true,
          provider: "NES",
          invoiceId: existingInvoice.id,
          nesUuid: meta.nesUuid,
          documentNumber: meta.nesDocNo,
          documentKind: meta.nesModule === "einvoice" ? "EFATURA" : "EARSIV",
          status: existingInvoice.status,
          pdfUrl: existingInvoice.externalLink || `/api/integrations/efatura/pdf?id=${existingInvoice.id}`,
        };
      }
    }

    const targetOrderId = params.orderId || existingInvoice?.orderId;
    let dbOrder: any = null;
    if (targetOrderId) {
      dbOrder = await withTimeout(
        prisma.order.findUnique({
          where: { id: targetOrderId },
          include: { currentAccount: true },
        }),
        2500,
        null
      ).catch(() => null);
    }

    const localOrders = readLocalOrders();
    const localMatch = targetOrderId
      ? localOrders.find((o) => o.id === targetOrderId || o.orderNumber === targetOrderId)
      : undefined;
    const pendingMatch = targetOrderId
      ? findPendingPaytrMatch(readPendingPaytrOrdersMap(), targetOrderId)
      : undefined;

    const account = existingInvoice?.currentAccount || dbOrder?.currentAccount;
    const customerAccountId = existingInvoice?.currentAccountId || dbOrder?.currentAccountId || account?.id;

    if (!customerAccountId && !localMatch) {
      return {
        success: false,
        provider: "LOCAL_DRAFT",
        error: "Siparişe bağlı cari veya müşteri bilgisi bulunamadı.",
      };
    }

    const buyerName =
      pickBestName(account?.name, localMatch?.client, pendingMatch?.name) || "Nihai Tüketici";
    const buyerAddress =
      pickBestAddress(localMatch?.address, pendingMatch?.address, account?.address) ||
      "Türkiye";
    const buyerPhone = pickBestPhone(localMatch?.phone, pendingMatch?.phone, account?.phone);
    const buyerEmail =
      (account?.email && account.email !== "guest@nexab2b.com" ? account.email : "") ||
      localMatch?.email ||
      pendingMatch?.email ||
      "";
    const rawVkn = String(account?.taxNo || account?.taxId || account?.tckn || localMatch?.taxId || "").replace(/\D/g, "");
    const effectiveVkn = rawVkn.length === 10 || rawVkn.length === 11 ? rawVkn : "11111111111";

    const orderTotal = Number(
      existingInvoice?.totalAmount ?? dbOrder?.total ?? localMatch?.amount ?? 0
    );
    const orderShipping = Math.max(
      0,
      Number(dbOrder?.shippingFee ?? localMatch?.shippingFee ?? 0)
    );
    const summaryText = String(dbOrder?.summary || localMatch?.summary || existingInvoice?.items || "PEKEFE Siparişi");
    const rawItems = Array.isArray(localMatch?.items) ? localMatch.items : [];

    // Satırları doğru KDV (%1 Gıda / %20 Kargo) ile çıkar
    let parsedLines =
      existingInvoice?.invoiceItems && existingInvoice.invoiceItems.length > 0
        ? existingInvoice.invoiceItems.map((ii: any) => ({
            name: String(ii.name || "Ürün"),
            quantity: Math.max(1, Number(ii.quantity || 1)),
            price: Number(ii.unitPrice || 0),
            taxRate: Number(ii.vatRate ?? (/kargo|sevkiyat/i.test(String(ii.name || "")) ? 20 : 1)),
          }))
        : await parseOrderSummaryBackend(summaryText, orderTotal, rawItems, orderShipping);

    if (!parsedLines || parsedLines.length === 0) {
      const foodGross = Math.max(0, orderTotal - orderShipping);
      parsedLines = [
        {
          name: summaryText || "PEKEFE Yöresel Gıda Ürünleri",
          quantity: 1,
          price: Math.round((foodGross / 1.01) * 100) / 100,
          taxRate: 1,
        },
      ];
      if (orderShipping > 0) {
        parsedLines.push({
          name: "Kargo / Sevkiyat Bedeli",
          quantity: 1,
          price: Math.round((orderShipping / 1.2) * 100) / 100,
          taxRate: 20,
        });
      }
    }

    const totalTaxAmount =
      Math.round(
        parsedLines.reduce((sum: number, l: any) => sum + Number(l.price || 0) * Number(l.quantity || 1) * (Number(l.taxRate ?? 1) / 100), 0) *
          100
      ) / 100;

    const supplier = await resolveCompanySupplierProfile();
    const nesSettings = getNesSettings();
    const nesReady = isNesConfigured();

    // 1. NES Mükellef Sorgulama: 10 veya gerçek 11 haneli VKN/TCKN ise GİB e-Fatura mükellefi mi kontrol et
    let isEFatura = Boolean(account?.eFaturaDurumu);
    let receiverPkAlias: string | undefined = undefined;

    if (nesReady && effectiveVkn !== "11111111111") {
      try {
        const nesClient = createNesClient();
        const taxpayer = await nesClient.checkEInvoiceTaxpayer(effectiveVkn, "Pk");
        isEFatura = taxpayer.isEInvoiceUser;
        receiverPkAlias = taxpayer.defaultPkAlias;
      } catch (lookupErr) {
        console.warn("[NES TAXPAYER CHECK WARN]:", lookupErr);
      }
    }

    const documentKind: "EFATURA" | "EARSIV" = isEFatura ? "EFATURA" : "EARSIV";
    const documentUuid = uuidv4();
    const serialCandidate = generateGibSerial(isEFatura ? supplier.efaturaPrefix : supplier.earsivPrefix);
    const now = new Date();
    const issueDate = now.toISOString().split("T")[0];
    const issueTime = now.toTimeString().split(" ")[0];
    const orderDate = dbOrder?.date ? new Date(dbOrder.date).toISOString().split("T")[0] : issueDate;
    const payInfo = mapPaymentMethodToGibInternet(dbOrder?.method || localMatch?.method);

    // 2. UBL-TR v2.1 XML oluştur
    const xmlContent = buildUblTrInvoiceXml({
      id: serialCandidate,
      uuid: documentUuid,
      issueDate,
      issueTime,
      documentKind,
      profileId: isEFatura ? "TEMELFATURA" : "EARSIVFATURA",
      invoiceTypeCode: params.invoiceTypeCode || "SATIS",
      currencyCode: "TRY",
      orderNumber: targetOrderId || undefined,
      orderDate,
      notes: [
        targetOrderId ? `Sipariş No: #${targetOrderId}` : "",
        `Ödeme Yöntemi: ${dbOrder?.method || localMatch?.method || "Online Ödeme"}`,
      ].filter(Boolean),
      supplier,
      customer: {
        name: buyerName,
        taxId: effectiveVkn,
        taxOffice: account?.taxOffice || (effectiveVkn.length === 10 ? "Vergi Dairesi" : "Bireysel"),
        address: buyerAddress,
        city: extractCityFromAddress(buyerAddress, "İstanbul"),
        country: "Türkiye",
        phone: buyerPhone || undefined,
        email: buyerEmail || undefined,
      },
      items: parsedLines.map((l: any) => ({
        name: l.name,
        quantity: l.quantity,
        unitCode: "C62",
        unitPriceNet: l.price,
        vatRate: l.taxRate ?? 1,
      })),
      sendType: "ELEKTRONIK",
      isInternetSale: true,
      internetWebsite: supplier.website || "https://www.pekefe.com",
      internetPaymentMethod: payInfo.code,
      internetPaymentAgentName: payInfo.agentName,
      internetPaymentDate: orderDate,
    });

    // 3. Veritabanında Invoice kaydı yoksa oluştur
    let invoiceRecordId = existingInvoice?.id;
    if (!invoiceRecordId && customerAccountId) {
      const createdInv = await prisma.invoice.create({
        data: {
          orderId: dbOrder?.id || undefined,
          currentAccountId: customerAccountId,
          date: now,
          dueDate: new Date(now.getTime() + 7 * 86400000),
          totalAmount: orderTotal,
          taxAmount: totalTaxAmount,
          status: "BEKLEMEDE",
          type: isEFatura ? "e-Fatura" : "e-Arşiv",
          items: summaryText,
          notes: `[Kaynak: ${params.source || "AUTO"}] [Fatura Tipi: ${documentKind}] [UUID: ${documentUuid}]`,
          invoiceItems: {
            create: parsedLines.map((l: any) => ({
              name: l.name,
              quantity: l.quantity,
              unitPrice: l.price,
              vatRate: l.taxRate ?? 1,
              totalAmount: Math.round(l.price * l.quantity * (1 + (l.taxRate ?? 1) / 100) * 100) / 100,
            })),
          },
        },
      });
      invoiceRecordId = createdInv.id;
    }

    // 4. NES API aktifse UBL XML'i yükle/gönder
    if (nesReady) {
      const nesClient = createNesClient();
      const moduleName = isEFatura ? "einvoice" : "earchive";
      const directSend = params.forceDirectSend ?? nesSettings.isDirectSend;

      const uploadRes = await nesClient.uploadDocument(moduleName, {
        xmlContent,
        fileName: `${serialCandidate}.xml`,
        isDirectSend: directSend,
        autoSaveCompany: true,
        previewType: "None",
        senderAlias: isEFatura ? nesSettings.senderAlias : undefined,
        receiverAlias: isEFatura ? receiverPkAlias : undefined,
        sourceApp: nesSettings.sourceApp || "PEKEFE-ERP",
        sourceAppRecordId: invoiceRecordId || targetOrderId || documentUuid,
        documentTemplate: isEFatura
          ? nesSettings.efaturaTemplate || undefined
          : nesSettings.earsivTemplate || undefined,
      });

      const officialNo = uploadRes.documentNumber || serialCandidate;
      const officialUuid = uploadRes.uuid || documentUuid;
      const finalStatus = directSend ? "ONAYLANDI" : "NES_TASLAK";
      const pdfUrl = `/api/integrations/efatura/pdf?id=${invoiceRecordId || ""}&no=${officialNo}&type=${documentKind}`;

      const tagBlock = `[NES_ENV: ${nesSettings.environment}] [NES_MODULE: ${moduleName}] [NES_UUID: ${officialUuid}] [NES_DOC_NO: ${officialNo}] [e-Fatura No: ${officialNo}] [UUID: ${officialUuid}]`;

      if (invoiceRecordId) {
        const prevNotes = existingInvoice?.notes || "";
        await prisma.invoice.update({
          where: { id: invoiceRecordId },
          data: {
            status: finalStatus,
            type: isEFatura ? "e-Fatura" : "e-Arşiv",
            externalLink: pdfUrl,
            notes: prevNotes ? `${prevNotes}\n${tagBlock}` : tagBlock,
          },
        });
      }

      if (targetOrderId) {
        await recordOrderAuditLog({
          orderId: targetOrderId,
          action: "NES_INVOICE_ISSUED",
          newData: {
            moduleName,
            officialUuid,
            officialNo,
            environment: nesSettings.environment,
            directSend,
          },
          actorName: params.source || "NES Entegrasyon",
          note: `NES (${nesSettings.environment.toUpperCase()}) ${isEFatura ? "e-Fatura" : "e-Arşiv"} ${directSend ? "gönderildi" : "taslak oluşturuldu"}: ${officialNo}`,
        });
      }

      return {
        success: true,
        provider: "NES",
        invoiceId: invoiceRecordId,
        nesUuid: officialUuid,
        documentNumber: officialNo,
        documentKind,
        status: finalStatus,
        pdfUrl,
        xmlContent,
      };
    }

    // 5. NES API anahtarı henüz girilmemişse yerel taslak olarak kaydet (kırılmadan)
    const fallbackPdfUrl = `/api/integrations/efatura/pdf?id=${invoiceRecordId || ""}&no=${serialCandidate}&type=${documentKind}`;
    if (invoiceRecordId) {
      await prisma.invoice.update({
        where: { id: invoiceRecordId },
        data: {
          status: "BEKLEMEDE",
          externalLink: fallbackPdfUrl,
          notes: `${existingInvoice?.notes || ""}\n[YEREL TASLAK - NES_API_KEY bekleniyor] [Seri No: ${serialCandidate}] [UUID: ${documentUuid}]`.trim(),
        },
      });
    }

    return {
      success: true,
      provider: "LOCAL_DRAFT",
      invoiceId: invoiceRecordId,
      documentNumber: serialCandidate,
      documentKind,
      status: "BEKLEMEDE",
      pdfUrl: fallbackPdfUrl,
      xmlContent,
    };
  } catch (err: any) {
    console.error("[NES issueLegalInvoiceForOrder ERROR]:", err);
    return {
      success: false,
      provider: isNesConfigured() ? "NES" : "LOCAL_DRAFT",
      error: err.message || "e-Fatura/e-Arşiv işlemi sırasında hata oluştu.",
    };
  } finally {
    inFlightOrderInvoices.delete(lockKey);
  }
}

/**
 * Veritabanındaki DespatchAdvice kaydının GİB UBL-TR XML'ini alıp NES e-İrsaliye'ye yollar.
 */
export async function issueLegalDespatchToNes(params: {
  despatchId: string;
  forceDirectSend?: boolean;
}): Promise<{
  success: boolean;
  provider: "NES" | "LOCAL_ONLY";
  nesUuid?: string;
  documentNumber?: string;
  error?: string;
}> {
  if (!isNesConfigured()) {
    return {
      success: false,
      provider: "LOCAL_ONLY",
      error: "NES API anahtarı tanımlı olmadığı için yalnızca yerel irsaliye oluşturuldu.",
    };
  }

  try {
    const despatch = await prisma.despatchAdvice.findUnique({
      where: { id: params.despatchId },
      include: { customerAccount: true },
    });

    if (!despatch) {
      return { success: false, provider: "NES", error: "İrsaliye bulunamadı." };
    }

    const xmlContent = await DespatchService.generateDespatchXML(params.despatchId);
    const nesSettings = getNesSettings();
    const nesClient = createNesClient();

    const receiverVkn = String(despatch.customerAccount?.taxNo || despatch.customerAccount?.taxId || despatch.customerAccount?.tckn || "").replace(/\D/g, "");
    let receiverPkAlias: string | undefined;
    if (receiverVkn.length === 10 || receiverVkn.length === 11) {
      const tp = await nesClient.checkEDespatchTaxpayer(receiverVkn, "Pk").catch(() => null);
      receiverPkAlias = tp?.defaultPkAlias;
    }

    const res = await nesClient.uploadDocument("edespatch", {
      xmlContent,
      fileName: `${despatch.despatchNo}.xml`,
      isDirectSend: params.forceDirectSend ?? nesSettings.isDirectSend,
      autoSaveCompany: true,
      previewType: "None",
      senderAlias: nesSettings.despatchSenderAlias || nesSettings.senderAlias,
      receiverAlias: receiverPkAlias,
      sourceApp: nesSettings.sourceApp || "PEKEFE-ERP",
      sourceAppRecordId: despatch.id,
      documentTemplate: nesSettings.edespatchTemplate || undefined,
    });

    await prisma.despatchAdvice.update({
      where: { id: params.despatchId },
      data: {
        status: (params.forceDirectSend ?? nesSettings.isDirectSend) ? "NES_GONDERILDI" : "NES_TASLAK",
      },
    });

    if (despatch.orderId) {
      await recordOrderAuditLog({
        orderId: despatch.orderId,
        action: "NES_DESPATCH_ISSUED",
        newData: { nesUuid: res.uuid, documentNumber: res.documentNumber, despatchNo: despatch.despatchNo },
        actorName: "NES e-İrsaliye",
        note: `NES e-İrsaliye yüklemesi tamamlandı: ${res.documentNumber || despatch.despatchNo}`,
      });
    }

    return {
      success: true,
      provider: "NES",
      nesUuid: res.uuid,
      documentNumber: res.documentNumber || despatch.despatchNo,
    };
  } catch (err: any) {
    console.error("[NES issueLegalDespatchToNes ERROR]:", err);
    return { success: false, provider: "NES", error: err.message || "NES e-İrsaliye gönderimi başarısız." };
  }
}

/**
 * NES e-MM (e-Müstahsil Makbuzu - yerel üreticiden hammadde alımı) veya e-SMM XML üreteci ve gönderimi.
 */
export async function issueVoucherToNes(params: {
  moduleName: "esmm" | "emm";
  recipientName: string;
  recipientTckn: string;
  recipientAddress: string;
  description: string;
  grossAmount: number;
  stopajRate?: number; // e-MM / e-SMM stopaj oranı (örn. %2 veya %20)
  kdvRate?: number; // e-SMM için %20, e-MM için 0
  forceDirectSend?: boolean;
}) {
  if (!isNesConfigured()) {
    throw new Error("NES API anahtarı tanımlı değil.");
  }

  const supplier = await resolveCompanySupplierProfile();
  const nesSettings = getNesSettings();
  const nesClient = createNesClient();
  const docUuid = uuidv4();
  const docPrefix = params.moduleName === "emm" ? "EMM" : "SMM";
  const docNo = generateGibSerial(docPrefix);
  const now = new Date();
  const issueDate = now.toISOString().split("T")[0];
  const issueTime = now.toTimeString().split(" ")[0];

  const gross = Math.round(Number(params.grossAmount || 0) * 100) / 100;
  const stopajRate = Number(params.stopajRate ?? (params.moduleName === "emm" ? 2 : 20));
  const stopajAmount = Math.round((gross * stopajRate) / 100 * 100) / 100;
  const kdvRate = Number(params.kdvRate ?? (params.moduleName === "esmm" ? 20 : 0));
  const kdvAmount = Math.round((gross * kdvRate) / 100 * 100) / 100;
  const payable = Math.round((gross - stopajAmount + kdvAmount) * 100) / 100;

  const rootTag = params.moduleName === "emm" ? "ProducerReceipt" : "FreelancerVoucher";
  const xmlDoc = create({ version: "1.0", encoding: "UTF-8" })
    .ele(rootTag, {
      xmlns: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
      "xmlns:cac": "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
      "xmlns:cbc": "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
    })
    .ele("cbc:UBLVersionID").txt("2.1").up()
    .ele("cbc:ID").txt(docNo).up()
    .ele("cbc:UUID").txt(docUuid).up()
    .ele("cbc:IssueDate").txt(issueDate).up()
    .ele("cbc:IssueTime").txt(issueTime).up()
    .ele("cbc:DocumentCurrencyCode").txt("TRY").up()
    .ele("cac:AccountingSupplierParty")
      .ele("cac:Party")
        .ele("cac:PartyIdentification").ele("cbc:ID", { schemeID: "VKN" }).txt(supplier.taxId).up().up()
        .ele("cac:PartyName").ele("cbc:Name").txt(supplier.name).up().up()
      .up()
    .up()
    .ele("cac:AccountingCustomerParty")
      .ele("cac:Party")
        .ele("cac:PartyIdentification").ele("cbc:ID", { schemeID: "TCKN" }).txt(params.recipientTckn.replace(/\D/g, "") || "11111111111").up().up()
        .ele("cac:PartyName").ele("cbc:Name").txt(params.recipientName).up().up()
        .ele("cac:PostalAddress").ele("cbc:StreetName").txt(params.recipientAddress || "İspir / Erzurum").up().up()
      .up()
    .up()
    .ele("cac:LegalMonetaryTotal")
      .ele("cbc:LineExtensionAmount", { currencyID: "TRY" }).txt(gross.toFixed(2)).up()
      .ele("cbc:TaxExclusiveAmount", { currencyID: "TRY" }).txt(gross.toFixed(2)).up()
      .ele("cbc:PayableAmount", { currencyID: "TRY" }).txt(payable.toFixed(2)).up()
    .up()
    .ele("cac:InvoiceLine")
      .ele("cbc:ID").txt("1").up()
      .ele("cbc:InvoicedQuantity", { unitCode: "C62" }).txt("1").up()
      .ele("cbc:LineExtensionAmount", { currencyID: "TRY" }).txt(gross.toFixed(2)).up()
      .ele("cac:Item").ele("cbc:Name").txt(params.description).up().up()
      .ele("cac:Price").ele("cbc:PriceAmount", { currencyID: "TRY" }).txt(gross.toFixed(2)).up().up()
    .up()
    .end({ prettyPrint: true });

  return nesClient.uploadDocument(params.moduleName, {
    xmlContent: xmlDoc,
    fileName: `${docNo}.xml`,
    isDirectSend: params.forceDirectSend ?? nesSettings.isDirectSend,
    autoSaveCompany: true,
    previewType: "None",
    sourceApp: nesSettings.sourceApp || "PEKEFE-ERP",
    sourceAppRecordId: docUuid,
  });
}

export { crypto };
