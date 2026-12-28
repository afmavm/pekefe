import { v4 as uuidv4 } from "uuid";
import { create } from "xmlbuilder2";
import { prisma, withTimeout } from "@/lib/prisma";
import { readLocalOrders } from "@/lib/jsonOrderDb";
import { extractCityFromAddress, pickBestAddress, pickBestName, pickBestPhone } from "@/lib/order-address";
import { findPendingPaytrMatch, readPendingPaytrOrdersMap } from "@/lib/order-contact-sync";
import { parseOrderSummaryBackend } from "@/modules/orders/server/orderActions";
import { recordOrderAuditLog } from "@/modules/orders/server/orderAudit";
import { DespatchService } from "@/modules/despatch/server/despatch-service";
import {
  extractNesMetadataFromNotes,
  resolveCompanySupplierProfile,
  type IssueInvoiceResult,
} from "@/lib/nes/nesService";
import { buildUblTrInvoiceXml } from "@/lib/nes/ublTrBuilder";
import { createIzibizClient, type IzibizFormat } from "./izibizClient";
import {
  getIzibizSettings,
  isIzibizConfigured,
  IZIBIZ_TEST_ALIAS_PK,
  IZIBIZ_TEST_VKN,
} from "./izibizConfig";
import { createIzibizSoapClient } from "./izibizSoapClient";

const inFlightIzibizInvoices = new Set<string>();

function generateGibSerial(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^A-Z0-9]/gi, "").toUpperCase().padEnd(3, "X").slice(0, 3);
  const year = new Date().getFullYear();
  const seq = String(Math.floor(100000000 + Math.random() * 900000000));
  return `${cleanPrefix}${year}${seq}`;
}

export function extractIzibizMetadataFromNotes(notes?: string | null): {
  izibizUuid?: string;
  izibizDocNo?: string;
  izibizDocId?: string;
  izibizModule?: "einvoice" | "earchive" | "edespatch" | "emm" | "esmm";
  izibizEnvironment?: string;
  izibizPkAlias?: string;
} {
  const txt = String(notes || "");
  const izibizUuid =
    txt.match(/\[IZIBIZ_UUID:\s*([^\]]+)\]/i)?.[1]?.trim() ||
    txt.match(/UUID:\s*([a-f0-9-]{36})/i)?.[1]?.trim();
  const izibizDocNo =
    txt.match(/\[IZIBIZ_DOC_NO:\s*([^\]]+)\]/i)?.[1]?.trim() ||
    txt.match(/\[e-Fatura No:\s*([A-Za-z0-9]+)\]/i)?.[1]?.trim();
  const izibizDocId = txt.match(/\[IZIBIZ_ID:\s*([^\]]+)\]/i)?.[1]?.trim();
  const modRaw = txt.match(/\[IZIBIZ_MODULE:\s*([a-z]+)\]/i)?.[1]?.trim().toLowerCase();
  const izibizModule =
    modRaw === "einvoice" ||
    modRaw === "earchive" ||
    modRaw === "edespatch" ||
    modRaw === "emm" ||
    modRaw === "esmm"
      ? modRaw
      : undefined;
  const izibizEnvironment = txt.match(/\[IZIBIZ_ENV:\s*([a-z]+)\]/i)?.[1]?.trim();
  const izibizPkAlias = txt.match(/\[IZIBIZ_PK_ALIAS:\s*([^\]]+)\]/i)?.[1]?.trim();

  return { izibizUuid, izibizDocNo, izibizDocId, izibizModule, izibizEnvironment, izibizPkAlias };
}

function mapPaymentMethodToGibInternet(methodStr?: string | null): {
  code: "KREDIKARTI/BANKAKARTI" | "EFT/HAVALE" | "KAPIDAODEME" | "ODEMEARACISI" | "DIGER";
  agentName?: string;
} {
  const low = String(methodStr || "").toLocaleLowerCase("tr-TR");
  if (low.includes("paytr") || low.includes("iyzico")) {
    return {
      code: "ODEMEARACISI",
      agentName: low.includes("iyzico")
        ? "Iyzico Ödeme Hizmetleri A.Ş."
        : "PayTR Ödeme ve Elektronik Para Kuruluşu A.Ş.",
    };
  }
  if (low.includes("kart") || low.includes("credit")) return { code: "KREDIKARTI/BANKAKARTI" };
  if (low.includes("havale") || low.includes("eft")) return { code: "EFT/HAVALE" };
  if (low.includes("kapıda") || low.includes("kapida")) return { code: "KAPIDAODEME" };
  return { code: "EFT/HAVALE" };
}

export interface IzibizIssueInvoiceResult extends Omit<IssueInvoiceResult, "provider"> {
  provider: "IZIBIZ" | "LOCAL_DRAFT";
  izibizUuid?: string;
  izibizDocId?: string;
}

/**
 * İzibiz REST API üzerinden e-Fatura (/v1/einvoices/ubl) veya e-Arşiv (/v1/earchives/ubl | /v1/earchives) düzenler.
 */
export async function issueLegalInvoiceToIzibiz(params: {
  orderId?: string;
  invoiceId?: string;
  forceDirectSend?: boolean;
  forceDocumentKind?: "EFATURA" | "EARSIV";
  receiverVknOverride?: string;
  invoiceTypeCode?: "SATIS" | "IADE";
  source?: string;
}): Promise<IzibizIssueInvoiceResult> {
  const lockKey = params.invoiceId || params.orderId || "";
  if (!lockKey) {
    return { success: false, provider: "LOCAL_DRAFT", error: "orderId veya invoiceId zorunludur." };
  }

  if (inFlightIzibizInvoices.has(lockKey)) {
    return { success: true, skipped: true, provider: "LOCAL_DRAFT", error: "İşlem zaten devam ediyor." };
  }
  inFlightIzibizInvoices.add(lockKey);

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

    // Daha önce NES veya İzibiz'e gönderilmiş ise mükerrer kesme
    if (existingInvoice) {
      const izMeta = extractIzibizMetadataFromNotes(existingInvoice.notes);
      const nesMeta = extractNesMetadataFromNotes(existingInvoice.notes);
      const existingUuid = izMeta.izibizUuid || nesMeta.nesUuid;
      if (
        existingUuid &&
        ["ONAYLANDI", "NES_TASLAK", "IZIBIZ_TASLAK"].includes(existingInvoice.status)
      ) {
        return {
          success: true,
          skipped: true,
          provider: "IZIBIZ",
          invoiceId: existingInvoice.id,
          nesUuid: existingUuid,
          izibizUuid: existingUuid,
          izibizDocId: izMeta.izibizDocId,
          documentNumber: izMeta.izibizDocNo || nesMeta.nesDocNo,
          documentKind: (izMeta.izibizModule || nesMeta.nesModule) === "einvoice" ? "EFATURA" : "EARSIV",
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
      pickBestAddress(localMatch?.address, pendingMatch?.address, account?.address) || "Türkiye";
    const buyerPhone = pickBestPhone(localMatch?.phone, pendingMatch?.phone, account?.phone);
    const buyerEmail =
      (account?.email && account.email !== "guest@nexab2b.com" ? account.email : "") ||
      localMatch?.email ||
      pendingMatch?.email ||
      "";
    const overrideVkn = String(params.receiverVknOverride || "").replace(/\D/g, "");
    const rawVkn = String(
      overrideVkn || account?.taxNo || account?.taxId || account?.tckn || localMatch?.taxId || ""
    ).replace(/\D/g, "");
    const effectiveVkn = rawVkn.length === 10 || rawVkn.length === 11 ? rawVkn : "11111111111";

    const orderTotal = Number(existingInvoice?.totalAmount ?? dbOrder?.total ?? localMatch?.amount ?? 0);
    const orderShipping = Math.max(0, Number(dbOrder?.shippingFee ?? localMatch?.shippingFee ?? 0));
    const summaryText = String(dbOrder?.summary || localMatch?.summary || existingInvoice?.items || "PEKEFE Siparişi");
    const rawItems = Array.isArray(localMatch?.items) ? localMatch.items : [];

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
        parsedLines.reduce(
          (sum: number, l: any) =>
            sum + Number(l.price || 0) * Number(l.quantity || 1) * (Number(l.taxRate ?? 1) / 100),
          0
        ) * 100
      ) / 100;

    const supplier = await resolveCompanySupplierProfile();
    const izSettings = getIzibizSettings();
    const izReady = isIzibizConfigured();

    // Test ortamında (izibiz-test2) yetkili VKN (4840847211) ile gönderici kimliğini eşleştir
    const effectiveSupplier =
      izSettings.environment === "test" && (izSettings.vkn || IZIBIZ_TEST_VKN)
        ? {
            ...supplier,
            taxId: izSettings.vkn || IZIBIZ_TEST_VKN,
            taxOffice:
              (izSettings.vkn || IZIBIZ_TEST_VKN) === IZIBIZ_TEST_VKN
                ? "Küçükyalı Vergi Dairesi"
                : supplier.taxOffice,
          }
        : supplier;

    // 1. Önce SOAP AuthenticationWS.CheckUser (tekil VKN -> kesin PK etiketi), ardından REST /v2/taxpayers/{vkn} ile mükellef kontrolü
    let verifiedEInvoiceUser = false;
    let isEFatura = Boolean(account?.eFaturaDurumu);
    let receiverPkAlias: string | undefined;
    if (izReady && effectiveVkn !== "11111111111") {
      try {
        if (izSettings.soapBaseUrl && izSettings.username && izSettings.password) {
          const soap = createIzibizSoapClient();
          const soapUser = await soap.checkUser(effectiveVkn, "INVOICE");
          if (soapUser?.found) {
            verifiedEInvoiceUser = true;
            isEFatura = true;
            receiverPkAlias = soapUser.defaultPkAlias || soapUser.pkAliases?.[0];
          }
        }
      } catch (soapLookupErr) {
        console.warn("[IZIBIZ SOAP CHECKUSER WARN]:", soapLookupErr);
      }

      if (!receiverPkAlias || !verifiedEInvoiceUser) {
        try {
          const izClient = createIzibizClient();
          const tp = await izClient.queryTaxpayer(effectiveVkn, {
            includeActivities: true,
            enforceFromGib: true,
          });
          if (tp && typeof tp === "object") {
            const tpAliases = Array.isArray(tp.aliases) ? tp.aliases : [];
            const firstAlias = tpAliases[0];
            if (!receiverPkAlias && firstAlias) {
              receiverPkAlias =
                typeof firstAlias === "string" ? firstAlias : firstAlias?.alias || firstAlias?.name;
            }
            const hasEinvoiceRole =
              Boolean(tp.isEInvoiceUser) ||
              Boolean(tp.einvoiceUser) ||
              tpAliases.length > 0 ||
              String(tp.profile || "").toUpperCase().includes("FATURA");
            if (hasEinvoiceRole) {
              verifiedEInvoiceUser = true;
              isEFatura = true;
            }
          }
        } catch (lookupErr) {
          console.warn("[IZIBIZ TAXPAYER CHECK WARN]:", lookupErr);
        }
      }
    } else if (effectiveVkn === "11111111111") {
      isEFatura = false;
      verifiedEInvoiceUser = false;
    }

    // İzibiz / GİB kuralları:
    // - e-Fatura alıcısı kayıtlı e-Fatura mükellefi olmalıdır (test ortamında örn. 4840847211).
    // - e-Arşiv alıcısı e-Fatura mükellefi olmayan kişi veya kuruma ait olmalıdır.
    if (params.forceDocumentKind === "EFATURA") {
      if (effectiveVkn === "11111111111" || (izReady && !verifiedEInvoiceUser)) {
        return {
          success: false,
          provider: "IZIBIZ",
          error:
            `Alıcı VKN/TCKN (${effectiveVkn}) kayıtlı e-Fatura mükellefi değil. İzibiz kuralı gereği e-Fatura yalnızca e-Fatura mükellefine kesilebilir (Test için 4840847211 VKN kullanabilirsiniz).`,
        };
      }
      isEFatura = true;
    } else if (params.forceDocumentKind === "EARSIV") {
      if (verifiedEInvoiceUser) {
        return {
          success: false,
          provider: "IZIBIZ",
          error:
            `Alıcı VKN/TCKN (${effectiveVkn}) kayıtlı e-Fatura mükellefidir. İzibiz kuralı gereği e-Arşiv Fatura yalnızca e-Fatura mükellefi olmayan kişi veya kurumlara düzenlenebilir.`,
        };
      }
      isEFatura = false;
    }

    if (
      isEFatura &&
      !receiverPkAlias &&
      izSettings.environment === "test" &&
      effectiveVkn === (izSettings.vkn || IZIBIZ_TEST_VKN)
    ) {
      receiverPkAlias = izSettings.aliasPk || IZIBIZ_TEST_ALIAS_PK;
    }

    const isInternetSale = Boolean(targetOrderId || localMatch);
    const activeEarsivPrefix = isInternetSale
      ? izSettings.earsivInternetPrefix || izSettings.earsivPrefix
      : izSettings.earsivPrefix;

    const documentKind: "EFATURA" | "EARSIV" = isEFatura ? "EFATURA" : "EARSIV";
    const documentUuid = uuidv4();
    const prefix = isEFatura ? izSettings.efaturaPrefix : activeEarsivPrefix;
    const serialCandidate = generateGibSerial(prefix || supplier.efaturaPrefix);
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
      supplier: effectiveSupplier,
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
      isInternetSale,
      internetWebsite: isInternetSale ? supplier.website || "https://www.pekefe.com" : undefined,
      internetPaymentMethod: isInternetSale ? payInfo.code : undefined,
      internetPaymentAgentName: isInternetSale ? payInfo.agentName : undefined,
      internetPaymentDate: isInternetSale ? orderDate : undefined,
      carrierName: isInternetSale ? dbOrder?.cargoCompany || "Yurtiçi Kargo A.Ş." : undefined,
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

    // 4. İzibiz REST API yapılandırılmışsa gönder
    if (izReady) {
      const izClient = createIzibizClient();
      const moduleName: "einvoice" | "earchive" = isEFatura ? "einvoice" : "earchive";
      const directSend = params.forceDirectSend ?? izSettings.isDirectSend;

      let apiRes: any = null;
      if (isEFatura) {
        apiRes = await izClient.uploadEInvoiceV1Ubl({
          xmlContent,
          documentAction: directSend ? "SEND" : "DRAFT",
          assignNumber: izSettings.assignNumber,
          seriePrefix: izSettings.efaturaPrefix,
          compressed: false,
          xsltName: izSettings.xsltName || undefined,
        });
      } else if (directSend) {
        apiRes = await izClient.sendEArchiveUbl(xmlContent, false);
      } else {
        // e-Arşiv JSON taslak / doğrudan gönderim desteği (`documentNo` 802 hatasını önlemek için daima dolu)
        const buyerParts = buyerName.trim().split(/\s+/);
        const lineSubtotal = parsedLines.reduce(
          (acc: number, l: any) => acc + Number(l.price || 0) * Number(l.quantity || 1),
          0
        );
        const round2 = (n: number) => Math.round(n * 100) / 100;
        const groupedTax = new Map<number, { taxable: number; tax: number }>();
        for (const l of parsedLines) {
          const rate = Number(l.taxRate ?? 1);
          const taxable = round2(Number(l.price || 0) * Number(l.quantity || 1));
          const tax = round2(taxable * (rate / 100));
          const prev = groupedTax.get(rate) || { taxable: 0, tax: 0 };
          groupedTax.set(rate, { taxable: round2(prev.taxable + taxable), tax: round2(prev.tax + tax) });
        }
        const taxSubTotals = Array.from(groupedTax.entries()).map(([rate, val], idx) => ({
          taxCode: "0015",
          calculationSequenceNumeric: idx + 1,
          taxableAmount: val.taxable,
          percent: rate,
          taxAmount: val.tax,
          taxScheme: { name: "KDV", typeCode: "0015" },
        }));

        apiRes = await izClient.sendEArchiveJson({
          documentAction: "DRAFT",
          assignNumber: izSettings.assignNumber,
          seriePrefix: activeEarsivPrefix,
          ...(izSettings.xsltName ? { xsltName: izSettings.xsltName } : {}),
          mailFlag: izSettings.mailFlag && Boolean(buyerEmail),
          ...(buyerEmail ? { mailAdress: [buyerEmail] } : {}),
          content: {
            profile: "EARSIVFATURA",
            documentTypeCode: params.invoiceTypeCode || "SATIS",
            documentNo: serialCandidate,
            uuid: documentUuid,
            issueDate,
            issueTime,
            currencyCode: "TRY",
            notes: [
              targetOrderId ? `Sipariş No: #${targetOrderId}` : "",
              `Ödeme Yöntemi: ${dbOrder?.method || localMatch?.method || "Online Ödeme"}`,
              ...(isInternetSale
                ? [`Bu satış ${supplier.website || "https://www.pekefe.com"} üzerinden internet satışı olarak yapılmıştır.`]
                : []),
            ].filter(Boolean),
            supplierParty: {
              schemeId: effectiveSupplier.taxId.length === 10 ? "VKN" : "TCKN",
              identifier: effectiveSupplier.taxId,
              name: effectiveSupplier.name,
              taxOffice: effectiveSupplier.taxOffice || "İspir Vergi Dairesi",
              address: {
                streetName: effectiveSupplier.address,
                district: effectiveSupplier.district || "İspir",
                city: effectiveSupplier.city || "Erzurum",
                country: "Türkiye",
                email: effectiveSupplier.email,
                telephone: effectiveSupplier.phone,
              },
            },
            customerParty: {
              schemeId: effectiveVkn.length === 10 ? "VKN" : "TCKN",
              identifier: effectiveVkn,
              name: buyerName,
              firstName: buyerParts[0] || buyerName,
              lastName: buyerParts.slice(1).join(" ") || buyerParts[0] || "Müşteri",
              taxOffice: account?.taxOffice || (effectiveVkn.length === 10 ? "Vergi Dairesi" : "Bireysel"),
              address: {
                streetName: buyerAddress,
                city: extractCityFromAddress(buyerAddress, "İstanbul"),
                country: "Türkiye",
                email: buyerEmail || undefined,
                telephone: buyerPhone || undefined,
              },
            },
            additionalReferences: [
              { id: "ELEKTRONIK", documentTypeCode: "SendingType", issueDate },
              {
                id: isInternetSale ? "INTERNET" : "NORMAL",
                documentTypeCode: "EArchiveType",
                issueDate,
              },
              ...(isInternetSale
                ? [
                    {
                      id: supplier.website || "https://www.pekefe.com",
                      documentTypeCode: "WebAddress",
                      issueDate,
                    },
                  ]
                : []),
            ],
            ...(isInternetSale
              ? {
                  paymentMeans: {
                    paymentCode: payInfo.code,
                    paymentDueDate: orderDate,
                    instructionNote:
                      payInfo.agentName || dbOrder?.method || localMatch?.method || "Online Ödeme",
                  },
                  delivery: {
                    actualDeliveryDate: issueDate,
                    carrierParty: {
                      name: dbOrder?.cargoCompany || "Yurtiçi Kargo A.Ş.",
                    },
                  },
                }
              : {}),
            taxTotal: {
              taxAmount: round2(totalTaxAmount),
              taxSubTotal: taxSubTotals,
            },
            legalMonetaryTotal: {
              lineExtensionAmount: round2(lineSubtotal),
              taxExclusiveAmount: round2(lineSubtotal),
              taxInclusiveAmount: round2(lineSubtotal + totalTaxAmount),
              payableAmount: round2(lineSubtotal + totalTaxAmount),
            },
            lines: parsedLines.map((l: any, idx: number) => {
              const qty = Math.max(1, Number(l.quantity || 1));
              const unitNet = Number(l.price || 0);
              const lineNet = round2(qty * unitNet);
              const rate = Number(l.taxRate ?? 1);
              const lineTax = round2(lineNet * (rate / 100));
              return {
                id: String(idx + 1),
                quantity: qty,
                unitCode: "C62",
                lineExtensionAmount: lineNet,
                itemName: l.name,
                itemPrice: unitNet,
                taxTotal: {
                  taxAmount: lineTax,
                  taxSubTotal: [
                    {
                      taxCode: "0015",
                      calculationSequenceNumeric: 1,
                      taxableAmount: lineNet,
                      percent: rate,
                      taxAmount: lineTax,
                      taxScheme: { name: "KDV", typeCode: "0015" },
                    },
                  ],
                },
              };
            }),
          },
        });
      }

      const firstItem = Array.isArray(apiRes) ? apiRes[0] : apiRes;
      const officialNo = firstItem?.documentNo || firstItem?.id || serialCandidate;
      const officialUuid = firstItem?.uuid || documentUuid;
      const officialDocId = firstItem?.id !== undefined ? String(firstItem.id) : undefined;
      const finalStatus = directSend ? "ONAYLANDI" : "IZIBIZ_TASLAK";
      const pdfUrl = `/api/integrations/efatura/pdf?id=${invoiceRecordId || ""}&source=izibiz&format=pdf&no=${officialNo}&type=${documentKind}`;

      const tagBlock = [
        `[IZIBIZ_ENV: ${izSettings.environment}]`,
        `[IZIBIZ_MODULE: ${moduleName}]`,
        `[IZIBIZ_UUID: ${officialUuid}]`,
        `[IZIBIZ_DOC_NO: ${officialNo}]`,
        officialDocId ? `[IZIBIZ_ID: ${officialDocId}]` : "",
        izSettings.aliasGb ? `[IZIBIZ_GB_ALIAS: ${izSettings.aliasGb}]` : "",
        receiverPkAlias ? `[IZIBIZ_PK_ALIAS: ${receiverPkAlias}]` : "",
        `[e-Fatura No: ${officialNo}]`,
        `[UUID: ${officialUuid}]`,
      ]
        .filter(Boolean)
        .join(" ");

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
          action: "IZIBIZ_INVOICE_ISSUED",
          newData: {
            moduleName,
            officialUuid,
            officialNo,
            officialDocId,
            receiverPkAlias,
            isInternetSale,
            environment: izSettings.environment,
            directSend,
          },
          actorName: params.source || "İzibiz Entegrasyon",
          note: `İzibiz (${izSettings.environment.toUpperCase()}) ${isEFatura ? "e-Fatura" : "e-Arşiv"} ${directSend ? "gönderildi" : "taslak oluşturuldu"}: ${officialNo}`,
        });
      }

      return {
        success: true,
        provider: "IZIBIZ",
        invoiceId: invoiceRecordId,
        nesUuid: officialUuid,
        izibizUuid: officialUuid,
        izibizDocId: officialDocId,
        documentNumber: officialNo,
        documentKind,
        status: finalStatus,
        pdfUrl,
        xmlContent,
      };
    }

    // Fallback: İzibiz kimlik bilgileri henüz girilmemişse yerel taslak kaydet
    const fallbackPdfUrl = `/api/integrations/efatura/pdf?id=${invoiceRecordId || ""}&no=${serialCandidate}&type=${documentKind}`;
    if (invoiceRecordId) {
      await prisma.invoice.update({
        where: { id: invoiceRecordId },
        data: {
          status: "BEKLEMEDE",
          externalLink: fallbackPdfUrl,
          notes: `${existingInvoice?.notes || ""}\n[YEREL TASLAK - İzibiz kimlik bilgileri bekleniyor] [Seri No: ${serialCandidate}] [UUID: ${documentUuid}]`.trim(),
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
    console.error("[IZIBIZ issueLegalInvoiceToIzibiz ERROR]:", err);
    return {
      success: false,
      provider: isIzibizConfigured() ? "IZIBIZ" : "LOCAL_DRAFT",
      error: err?.message || "İzibiz e-Fatura/e-Arşiv işlemi sırasında hata oluştu.",
    };
  } finally {
    inFlightIzibizInvoices.delete(lockKey);
  }
}

/**
 * Veritabanındaki DespatchAdvice kaydının UBL-TR XML'ini İzibiz `/v2/edespatches/send/ubl` üzerinden yollar.
 */
export async function issueLegalDespatchToIzibiz(params: {
  despatchId: string;
  forceDirectSend?: boolean;
}): Promise<{
  success: boolean;
  provider: "IZIBIZ" | "LOCAL_ONLY";
  izibizUuid?: string;
  documentNumber?: string;
  error?: string;
}> {
  if (!isIzibizConfigured()) {
    return {
      success: false,
      provider: "LOCAL_ONLY",
      error: "İzibiz REST kimlik bilgileri tanımlı değil.",
    };
  }

  try {
    const despatch = await prisma.despatchAdvice.findUnique({
      where: { id: params.despatchId },
      include: { customerAccount: true },
    });

    if (!despatch) {
      return { success: false, provider: "IZIBIZ", error: "İrsaliye bulunamadı." };
    }

    const xmlContent = await DespatchService.generateDespatchXML(params.despatchId);
    const cfg = getIzibizSettings();
    const client = createIzibizClient();
    const directSend = params.forceDirectSend ?? cfg.isDirectSend;

    const apiRes = await client.sendEDespatchUbl({
      xmlContent,
      assignNumber: cfg.assignNumber,
      seriePrefix: cfg.edespatchPrefix,
      compressed: false,
      documentAction: directSend ? "SEND" : "DRAFT",
    });

    const first = Array.isArray(apiRes) ? apiRes[0] : apiRes;
    const officialNo = first?.documentNo || despatch.despatchNo;
    const officialUuid = first?.uuid || undefined;

    await prisma.despatchAdvice.update({
      where: { id: params.despatchId },
      data: {
        status: directSend ? "IZIBIZ_GONDERILDI" : "IZIBIZ_TASLAK",
      },
    });

    if (despatch.orderId) {
      await recordOrderAuditLog({
        orderId: despatch.orderId,
        action: "IZIBIZ_DESPATCH_ISSUED",
        newData: { izibizUuid: officialUuid, documentNumber: officialNo, despatchNo: despatch.despatchNo },
        actorName: "İzibiz e-İrsaliye",
        note: `İzibiz e-İrsaliye yüklemesi tamamlandı: ${officialNo}`,
      });
    }

    return {
      success: true,
      provider: "IZIBIZ",
      izibizUuid: officialUuid,
      documentNumber: officialNo,
    };
  } catch (err: any) {
    console.error("[IZIBIZ issueLegalDespatchToIzibiz ERROR]:", err);
    return { success: false, provider: "IZIBIZ", error: err?.message || "İzibiz e-İrsaliye gönderimi başarısız." };
  }
}

/**
 * İzibiz e-Müstahsil (e-MM) veya e-Serbest Meslek Makbuzu (e-SMM) UBL gönderimi.
 */
export async function issueVoucherToIzibiz(params: {
  moduleName: "esmm" | "emm";
  recipientName: string;
  recipientTckn: string;
  recipientAddress: string;
  description: string;
  grossAmount: number;
  stopajRate?: number;
  kdvRate?: number;
  forceDirectSend?: boolean;
}) {
  if (!isIzibizConfigured()) {
    throw new Error("İzibiz REST kimlik bilgileri tanımlı değil.");
  }

  const supplier = await resolveCompanySupplierProfile();
  const cfg = getIzibizSettings();
  const effectiveSupplierTaxId =
    cfg.environment === "test" && (cfg.vkn || IZIBIZ_TEST_VKN)
      ? cfg.vkn || IZIBIZ_TEST_VKN
      : supplier.taxId;
  const client = createIzibizClient();
  const docUuid = uuidv4();
  const docPrefix = params.moduleName === "emm" ? cfg.emmPrefix : cfg.esmmPrefix;
  const docNo = generateGibSerial(docPrefix);
  const now = new Date();
  const issueDate = now.toISOString().split("T")[0];
  const issueTime = now.toTimeString().split(" ")[0];

  const gross = Math.round(Number(params.grossAmount || 0) * 100) / 100;
  const stopajRate = Number(params.stopajRate ?? (params.moduleName === "emm" ? 2 : 20));
  const stopajAmount = Math.round(((gross * stopajRate) / 100) * 100) / 100;
  const kdvRate = Number(params.kdvRate ?? (params.moduleName === "esmm" ? 20 : 0));
  const kdvAmount = Math.round(((gross * kdvRate) / 100) * 100) / 100;
  const payable = Math.round((gross - stopajAmount + kdvAmount) * 100) / 100;

  const rootTag = params.moduleName === "emm" ? "CreditNote" : "FreelancerVoucher";
  const xmlDoc = create({ version: "1.0", encoding: "UTF-8" })
    .ele(rootTag, {
      xmlns: "urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2",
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
        .ele("cac:PartyIdentification").ele("cbc:ID", { schemeID: "VKN" }).txt(effectiveSupplierTaxId).up().up()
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
    .end({ prettyPrint: true });

  if (params.moduleName === "emm") {
    return client.sendEmmUbl({
      xmlContent: xmlDoc,
      seriePrefix: cfg.emmPrefix,
      assignNumber: cfg.assignNumber,
      idAssigned: true,
      compressed: false,
      xsltName: cfg.xsltName || undefined,
    });
  }

  return client.sendEsmmUbl({
    xmlContent: xmlDoc,
    seriePrefix: cfg.esmmPrefix,
    assignNumber: cfg.assignNumber,
    idAssigned: true,
    compressed: false,
    sendingType: "ELEKTRONIK",
  });
}

export async function downloadIzibizInvoiceBinary(opts: {
  moduleName: "einvoice" | "earchive" | "edespatch" | "emm" | "esmm";
  uuid?: string;
  docId?: string;
  format?: IzibizFormat;
  direction?: "inbox" | "outbox";
}) {
  const client = createIzibizClient();
  const format = opts.format || "pdf";
  const direction = opts.direction || "outbox";

  if (opts.moduleName === "einvoice") {
    if (opts.uuid) {
      return client.viewEInvoiceV2(direction, opts.uuid, format);
    }
    if (opts.docId) {
      return client.previewEInvoiceV1(direction, opts.docId, format);
    }
  }

  if (opts.moduleName === "earchive") {
    if (opts.docId && (format === "pdf" || format === "html")) {
      return client.previewEArchiveV1(opts.docId, format);
    }
    if (opts.docId && format === "ubl") {
      return client.getEArchiveXml(opts.docId);
    }
    if (opts.uuid) {
      return client.downloadEInvoicesV2(direction, format, [opts.uuid]);
    }
  }

  if (opts.moduleName === "edespatch" && (opts.docId || opts.uuid)) {
    return client.viewEDespatch(direction, opts.docId || opts.uuid!, format);
  }

  if (opts.moduleName === "emm" && (opts.docId || opts.uuid)) {
    return client.previewEmm(opts.docId || opts.uuid!, format);
  }

  if (opts.moduleName === "esmm" && (opts.docId || opts.uuid) && (format === "pdf" || format === "html")) {
    return client.previewEsmm(opts.docId || opts.uuid!, format);
  }

  throw new Error("Belge önizleme veya indirme için geçerli UUID / ID bulunamadı.");
}
