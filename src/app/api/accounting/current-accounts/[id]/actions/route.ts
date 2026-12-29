import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireERPRole } from "@/lib/auth-helpers";
import { emailNotificationService } from "@/lib/email-notification-service";

/**
 * Cari Hesap Finansal İşlemler API
 *
 * Bakiye Mantığı (muhasebe açısından):
 *  - balance > 0  → Müşteri bize BORÇLU (alacak)
 *  - balance < 0  → Biz müşteriye BORÇLUYUZ (veresiye fazlası)
 *
 * İşlem Etkileri:
 *  - TAHSİLAT   : Müşteri ödedi → balance AZALIR (borç kapandı)
 *  - ÖDEME      : Biz ödedik   → balance ARTAR  (müşteri lehine)
 *  - SATIS      : Satış yaptık → balance ARTAR  (müşteri borçlandı)
 *  - ALIŞ       : Aldık        → balance AZALIR (bizim borcumuz arttı)
 *  - ALACAK DEVİR: Devir açılış → balance ARTAR
 *  - BORÇ DEVİR : Devir açılış → balance AZALIR
 */

// Tüm desteklenen işlem tipleri ve bakiye etkileri
const recentCommLocks = new Map<string, number>();

const ACTION_CONFIG: Record<string, { label: string; balanceMultiplier: number; type: string }> = {
  tahsilat:       { label: "Tahsilat",        balanceMultiplier: -1, type: "TAHSILAT" },
  ödeme:          { label: "Ödeme",           balanceMultiplier: +1, type: "ODEME" },
  satis:          { label: "Satış",           balanceMultiplier: +1, type: "SATIS" },
  alis:           { label: "Alış",            balanceMultiplier: -1, type: "ALIS" },
  isAlma:         { label: "İş Alma",         balanceMultiplier: +1, type: "IS_ALMA" },
  "Alacak Devri": { label: "Alacak Devri",    balanceMultiplier: -1, type: "ALACAK_DEVIR" },
  "Borç Devri":   { label: "Borç Devri",      balanceMultiplier: +1, type: "BORC_DEVIR" },
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireERPRole(request);
  if (!auth.ok) return auth.response;

  try {
    const resolvedParams = await params;
    const accountId = resolvedParams.id;
    const updatedBy = auth.session.user.name || auth.session.user.email || "Yönetici";

    const body = await request.json();
    const {
      action,        // "tahsilat" | "ödeme" | "satis" | "alis" | "isAlma" | "Alacak Devri" | "Borç Devri"
      amount,
      description,
      paymentMethod,
      bankId,
      belgeTipi,     // Belge türü: "Satış Fatura", "Alış Fatura" vb.
      devirTipi,     // "Alacak Devri" | "Borç Devri"
      belgeNo,
      belgeTarihi,
      kdvOrani,
      iskonto,
      doviz,
      dovizKuru: rawDovizKuru,
      islemDurumu,
      urunAciklama,
      
      // Tahsilat & Çoklu Satır ERP Belge detayları
      items,
      documentMeta,
      dueDate,
      taxAmount: rawTaxAmount,
      exchangeRate: rawExchangeRate,
      affectBalance,
      approveDocument,
      updateStock,
      referansNo,
      tahsilatTuru,
      matchedInvoices, // array of { invoiceId: string, amount: number }
      iban,
      dekontNo,
      islemRefNo,
      cekNo,
      bankaAdi,
      sube,
      kesideTarihi,
      cekVadeTarihi,
      senetNo,
      duzenlemeTarihi,
      senetVadeTarihi,
      muhasebeNotu,
      icNot,
    } = body;

    // ── Devir ve Ödeme için action'ı normalize et ──────────────────
    let normalizedAction = action === "devir" ? (devirTipi || "Alacak Devri") : action;
    if (normalizedAction === "odeme") {
      normalizedAction = "ödeme";
    }

    // ── Cari hesabı bul ───────────────────────────────────────────
    const account = await prisma.currentAccount.findUnique({
      where: { id: accountId }
    });

    if (!account) {
      return NextResponse.json({ error: "Cari bulunamadı" }, { status: 404 });
    }

    // ── İletişim tetikleyicileri (mutabakat, sms, email) ──────────
    if (["mutabakat", "sms", "email"].includes(action)) {
      const labelMap: Record<string, string> = {
        mutabakat: "Mutabakat Gönderimi",
        sms: "SMS Gönderimi",
        email: "E-posta Gönderimi",
      };
      const msgMap: Record<string, string> = {
        mutabakat: "Cari hesap mutabakat mektubu oluşturuldu ve gönderildi.",
        sms: "Cari bakiye hatırlatma SMS'i gönderildi.",
        email: "Cari ekstre detayları e-posta ile iletildi.",
      };

      if (action === "mutabakat" || action === "email") {
        const lockKey = `${accountId}:${action}`;
        const prevTs = recentCommLocks.get(lockKey) || 0;
        const diffMs = Date.now() - prevTs;
        if (diffMs < 15000) {
          const waitSec = Math.ceil((15000 - diffMs) / 1000);
          return NextResponse.json(
            {
              error: `Bu cari hesap için az önce ${action === "mutabakat" ? "mutabakat" : "ekstre"} gönderildi. Lütfen ${waitSec} saniye bekleyin.`,
            },
            { status: 429 }
          );
        }
        recentCommLocks.set(lockKey, Date.now());
        if (recentCommLocks.size > 500) {
          const cutoff = Date.now() - 60000;
          for (const [k, v] of recentCommLocks.entries()) {
            if (v < cutoff) recentCommLocks.delete(k);
          }
        }

        if (!account.email) {
          return NextResponse.json({ 
            error: "Cari hesaba tanımlı bir e-posta adresi bulunamadı. Lütfen önce e-posta adresi giriniz." 
          }, { status: 400 });
        }

        try {
          const eventType = action === "mutabakat" ? "mutabakat" : "ekstre";
          const balance = Number(account.balance);
          const isBorc = balance > 0;
          const formattedBalance = Math.abs(balance).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          const isB2B =
            account.type === "BAYI" ||
            account.cariTipi === "CORPORATE" ||
            account.cariTipi === "BAYI";
          const siteUrl = emailNotificationService.getSiteUrl();
          const portalUrl = isB2B ? `${siteUrl}/b2b` : `${siteUrl}/hesap`;
          const portalLabel = isB2B ? "Bayi Portalına Giriş Yap" : "Hesabım & Ekstre Görüntüle";

          await emailNotificationService.queueEmail(
            account.email,
            eventType,
            {
              kullanici_adi: account.name,
              cari_kod: account.cariKod || "-",
              bakiye: formattedBalance,
              bakiye_durumu: isBorc ? "BORÇLU" : balance < 0 ? "ALACAKLI" : "MUTABIK",
              bakiye_rengi: isBorc ? "#dc2626" : balance < 0 ? "#16a34a" : "#475569",
              bakiye_etiketi: isBorc ? `Borcunuz: ${formattedBalance} TRY` : balance < 0 ? `Alacağınız: ${formattedBalance} TRY` : `Bakiye: 0,00 TRY`,
              tarih: new Date().toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" }),
              yetkili: account.yetkiliKisi || account.name,
              telefon: account.phone || "-",
              vade_gun: account.vadeGun ? `${account.vadeGun} Gün` : "-",
              adres: account.address || "-",
              portalUrl,
              portalLabel,
            }
          );
        } catch (emailErr: any) {
          console.error("[ACTIONS_EMAIL_QUEUE_ERROR]:", emailErr);
          return NextResponse.json({ 
            error: `E-posta kuyruğa alınırken hata oluştu: ${emailErr.message || emailErr}` 
          }, { status: 500 });
        }
      }

      if (action === "sms") {
        if (!account.phone) {
          return NextResponse.json({ 
            error: "Cari hesaba tanımlı bir telefon numarası bulunamadı." 
          }, { status: 400 });
        }
      }

      const currentLogs = parseAuditLogs(account.auditLogs);
      const log = {
        id: `comm-${Date.now()}`,
        field: labelMap[action],
        oldValue: "-",
        newValue: msgMap[action],
        updatedBy,
        date: new Date().toISOString(),
      };

      const updated = await prisma.currentAccount.update({
        where: { id: accountId },
        data: { auditLogs: [log, ...currentLogs] },
      });

      return NextResponse.json({ success: true, message: msgMap[action], auditLogs: updated.auditLogs });
    }

    // ── Finansal işlemler ─────────────────────────────────────────
    const config = ACTION_CONFIG[normalizedAction];
    if (!config) {
      return NextResponse.json({ error: `Geçersiz işlem tipi: ${normalizedAction}` }, { status: 400 });
    }

    const isMultiLineDoc = Array.isArray(items) && items.length > 0 && ["satis", "alis", "isAlma"].includes(normalizedAction);
    const effectiveRate = Math.max(0.0001, Number(rawExchangeRate ?? rawDovizKuru ?? 1));

    const normalizedItems = isMultiLineDoc
      ? items.map((it: any) => {
          const qty = Math.max(0, Number(it.quantity ?? 1));
          const multiplier = Math.max(0.0001, Number(it.multiplier ?? 1));
          const unitPriceNet = Math.max(0, Number(it.unitPriceNet ?? it.unitPrice ?? 0));
          const discountRate = Math.min(100, Math.max(0, Number(it.discountRate ?? 0)));
          const vatRate = Math.max(0, Number(it.vatRate ?? 1));
          const lineNet = qty * multiplier * unitPriceNet * (1 - discountRate / 100);
          const lineTax = lineNet * (vatRate / 100);
          const lineTotal = Math.round((lineNet + lineTax) * 100) / 100;
          return {
            productId: it.productId || undefined,
            tip: it.tip === "H" ? "H" : "S",
            sku: it.sku || "",
            barcode: it.barcode || "",
            name: String(it.name || it.description || "Ürün / Hizmet").trim(),
            description: String(it.description || ""),
            note: String(it.note || ""),
            quantity: qty,
            unit: String(it.unit || "Adet"),
            multiplier,
            unitPrice: Math.round(unitPriceNet * effectiveRate * 100) / 100,
            unitPriceOrig: unitPriceNet,
            vatRate,
            discountRate,
            totalAmount: Math.round(lineTotal * effectiveRate * 100) / 100,
          };
        })
      : [];

    const computedFallbackAmount = normalizedItems.reduce((s, it) => s + Number(it.totalAmount || 0), 0);
    const rawNumericAmount = Number(amount);
    const accountCurrencyUpper = String(account.currency || "TRY").toUpperCase();
    const enteredCurrencyUpper = String(doviz || "TRY").toUpperCase();
    const needsRateConversion =
      !isMultiLineDoc &&
      accountCurrencyUpper === "TRY" &&
      enteredCurrencyUpper !== "TRY" &&
      effectiveRate > 0 &&
      Math.abs(effectiveRate - 1) > 0.0001;
    const parsedAmount =
      rawNumericAmount > 0
        ? (needsRateConversion ? Math.round(rawNumericAmount * effectiveRate * 100) / 100 : rawNumericAmount)
        : computedFallbackAmount;
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Geçersiz tutar. Lütfen en az bir ürün veya pozitif bir tutar girin." }, { status: 400 });
    }

    const parsedTaxAmount =
      typeof rawTaxAmount === "number" && Number.isFinite(rawTaxAmount)
        ? Math.round(rawTaxAmount * 100) / 100
        : Math.round(
            normalizedItems.reduce((s, it) => {
              const net = it.quantity * it.multiplier * it.unitPrice * (1 - it.discountRate / 100);
              return s + net * (it.vatRate / 100);
            }, 0) * 100
          ) / 100;

    const nonFinancialTypes = new Set(["Teklif", "Sipariş", "Konsinye"]);
    const physicalStockTypes = new Set([
      "Satış Fatura", "Alış Fatura", "İrsaliye", "Sac İrsaliye", "Alış İademiz", "Satıştan İade"
    ]);
    const isNonFinancialDoc = Boolean(belgeTipi && nonFinancialTypes.has(belgeTipi));
    const isReturnIn = belgeTipi === "Satıştan İade";
    const isReturnOut = belgeTipi === "Alış İademiz";
    const isDraftOrVoid =
      approveDocument === false ||
      documentMeta?.muhasebeDurumu === "TASLAK" ||
      documentMeta?.muhasebeDurumu === "ETKISIZ" ||
      Boolean(documentMeta?.etkisiz);
    const isDraftCollectionOrPayment =
      islemDurumu === "Müsvedde" || islemDurumu === "Onay Bekliyor";
    const shouldAffectBalance =
      affectBalance !== undefined
        ? Boolean(affectBalance)
        : !isNonFinancialDoc &&
          !isDraftCollectionOrPayment &&
          !isDraftOrVoid;
    const shouldUpdateStock =
      Boolean(updateStock) &&
      !isNonFinancialDoc &&
      !isDraftOrVoid &&
      (!belgeTipi || physicalStockTypes.has(belgeTipi));

    const effectiveTxType = isReturnIn
      ? "IADE"
      : isReturnOut
      ? "ALIS_IADEMIZ"
      : config.type;
    const balanceChange = shouldAffectBalance ? parsedAmount * config.balanceMultiplier : 0;

    // Belge açıklaması oluştur
    const docLabel = belgeTipi
      ? `${config.label} — ${belgeTipi}`
      : devirTipi
      ? devirTipi
      : config.label;

    const finalDescription =
      description ||
      `${docLabel}${belgeNo ? ` (#${belgeNo})` : ""}${
        normalizedItems.length > 0
          ? `: ${normalizedItems.slice(0, 3).map((x) => `${x.name} (${x.quantity} ${x.unit})`).join(", ")}${
              normalizedItems.length > 3 ? ` +${normalizedItems.length - 3} kalem` : ""
            }`
          : urunAciklama
          ? `: ${urunAciklama}`
          : ""
      }`;

    const result = await prisma.$transaction(async (tx) => {
      // 1) Fatura / Belge kaydı (Çoklu kalemli satış/alış belgelerinde)
      let createdInvoiceId: string | null = null;
      if (isMultiLineDoc) {
        const invType = isReturnIn
          ? "SATIS_IADE"
          : isReturnOut
          ? "ALIS_IADEMIZ"
          : normalizedAction === "alis"
          ? "ALIS"
          : "SATIS";
        const invStatus =
          documentMeta?.etkisiz || documentMeta?.muhasebeDurumu === "ETKISIZ"
            ? "IPTAL"
            : approveDocument === false || documentMeta?.muhasebeDurumu === "TASLAK"
            ? "TASLAK"
            : paymentMethod && paymentMethod !== "ACIK_HESAP" && paymentMethod !== "Açık Hesap"
            ? "ONAYLANDI"
            : "ONAYLANDI";

        const createdInv = await tx.invoice.create({
          data: {
            currentAccountId: accountId,
            date: belgeTarihi ? new Date(belgeTarihi) : new Date(),
            dueDate: dueDate ? new Date(dueDate) : (belgeTarihi ? new Date(belgeTarihi) : new Date()),
            totalAmount: parsedAmount,
            taxAmount: parsedTaxAmount,
            status: invStatus,
            type: invType,
            externalLink: belgeNo || undefined,
            notes: `[${belgeTipi || config.label}] ${description || ""}`.trim(),
            items: {
              lines: normalizedItems,
              meta: {
                ...(documentMeta || {}),
                belgeTipi: belgeTipi || config.label,
                belgeNo: belgeNo || null,
                doviz: doviz || "TRY",
                exchangeRate: effectiveRate,
                createdBy: updatedBy,
              },
            },
            stockMovement: Boolean(shouldUpdateStock),
            invoiceItems: {
              create: normalizedItems.map((it) => ({
                name: it.name,
                quantity: it.quantity,
                unitPrice: it.unitPrice,
                vatRate: it.vatRate,
                totalAmount: it.totalAmount,
              })),
            },
          },
        });
        createdInvoiceId = createdInv.id;

        if (shouldUpdateStock) {
          const stockDeltaMultiplier =
            normalizedAction === "alis" ? 1 : -1;

          for (const it of normalizedItems) {
            if (it.productId && it.tip === "S" && it.quantity > 0) {
              const delta = it.quantity * it.multiplier * stockDeltaMultiplier;
              await tx.product
                .update({
                  where: { id: it.productId },
                  data: { stock: { increment: delta } },
                })
                .catch(() => null);
            }
          }
        }
      }

      // 2) Transaction (ekstre hareketi) + Cari bakiye güncellemesi (yalnızca cariye işleyen belgelerde)
      let trx: any = null;
      let updatedAccount = account;
      if (shouldAffectBalance) {
        trx = await tx.transaction.create({
          data: {
            currentAccountId: accountId,
            type: effectiveTxType,
            amount: balanceChange,
            description: finalDescription,
            paymentMethod: paymentMethod || "Açık Hesap",
            date: belgeTarihi ? new Date(belgeTarihi) : new Date(),
          },
        });

        updatedAccount = await tx.currentAccount.update({
          where: { id: accountId },
          data: { balance: { increment: balanceChange } },
        });
      }

      // 3) Banka bakiyesini güncelle (sadece cari/kasa işleyen onaylı işlemlerde)
      if (shouldAffectBalance && bankId) {
        try {
          await tx.bank.update({
            where: { id: bankId },
            data: {
              balance: {
                // Tahsilat = bankaya para giriyor, Ödeme = bankadan para çıkıyor
                increment: config.balanceMultiplier > 0 ? -parsedAmount : parsedAmount,
              },
            },
          });
        } catch (e) {
          // Banka bulunamazsa devam et
        }
      }

      // 3.5) Fatura kapatma işlemlerini gerçekleştir (sadece onaylı tahsilatlarda)
      let closedCount = 0;
      if (shouldAffectBalance && action === "tahsilat" && Array.isArray(matchedInvoices) && matchedInvoices.length > 0) {
        for (const match of matchedInvoices) {
          const invId = match.invoiceId;
          const matchAmt = Number(match.amount);
          if (invId && matchAmt > 0) {
            const invoice = await tx.invoice.findUnique({ where: { id: invId } });
            if (invoice) {
              closedCount++;
              const isFullyClosed = matchAmt >= invoice.totalAmount.toNumber();
              const newStatus = isFullyClosed ? "ODENDI" : "KISMI";
              await tx.invoice.update({
                where: { id: invId },
                data: {
                  status: newStatus,
                  notes: `${invoice.notes || ""}\n[Kapatma: ${matchAmt.toFixed(2)} ${doviz || "TRY"} - Ref: ${referansNo || "-"}]`.trim(),
                }
              });
            }
          }
        }
      }

      // 3.6) Kasa/Banka Gelir Hareketi (Income) oluştur (sadece onaylı tahsilatlarda)
      if (shouldAffectBalance && action === "tahsilat") {
        let incomeMethod = "HAVALE";
        if (paymentMethod === "Nakit") {
          incomeMethod = "NAKIT";
        } else if (paymentMethod === "Kredi Kartı" || paymentMethod === "Pos Tahsilatı") {
          incomeMethod = "KREDI_KARTI";
        }
        
        await tx.income.create({
          data: {
            date: belgeTarihi ? new Date(belgeTarihi) : new Date(),
            category: "Cari Tahsilat",
            description: `${account.name} cari tahsilatı - ${paymentMethod} (${finalDescription})`,
            amount: parsedAmount,
            currentAccountId: accountId,
            paymentMethod: incomeMethod,
            bankId: (paymentMethod === "Banka Havalesi" || paymentMethod === "EFT" || paymentMethod === "Kredi Kartı" || paymentMethod === "Pos Tahsilatı") ? (bankId || null) : null,
            status: "ALINDI",
          }
        });
      }

      // 3.7) Kasa/Banka Gider Hareketi (Expense) oluştur (sadece onaylı ödemelerde)
      if (shouldAffectBalance && normalizedAction === "ödeme") {
        let expenseMethod = "HAVALE";
        if (paymentMethod === "Nakit") {
          expenseMethod = "NAKIT";
        } else if (paymentMethod === "Kredi Kartı" || paymentMethod === "Pos Tahsilatı") {
          expenseMethod = "KREDI_KARTI";
        }
        
        await tx.expense.create({
          data: {
            date: belgeTarihi ? new Date(belgeTarihi) : new Date(),
            category: "Cari Ödeme",
            description: `${account.name} cari ödemesi - ${paymentMethod} (${finalDescription})`,
            amount: parsedAmount,
            supplier: account.name,
            receiptNo: belgeNo || null,
            paymentMethod: expenseMethod,
            bankId: (paymentMethod === "Banka Havalesi" || paymentMethod === "EFT" || paymentMethod === "Kredi Kartı" || paymentMethod === "Pos Tahsilatı") ? (bankId || null) : null,
            status: "ODENDI",
          }
        });
      }

      // 4) Audit log ekle
      const currentLogs = parseAuditLogs(updatedAccount.auditLogs);
      const newLog = {
        id: `fin-${Date.now()}`,
        field: docLabel,
        oldValue: `${account.balance.toFixed(2)} TRY`,
        newValue: `${updatedAccount.balance.toFixed(2)} TRY (${balanceChange > 0 ? "+" : ""}${balanceChange.toFixed(2)} TRY)`,
        updatedBy,
        date: new Date().toISOString(),
        meta: {
          belgeTipi: belgeTipi || null,
          belgeNo: belgeNo || null,
          kdvOrani: kdvOrani || null,
          iskonto: iskonto || null,
          doviz: doviz || "TRY",
          paymentMethod: paymentMethod || null,
          referansNo: referansNo || null,
          dekontNo: dekontNo || null,
          islemRefNo: islemRefNo || null,
          cekNo: cekNo || null,
          bankaAdi: bankaAdi || null,
          sube: sube || null,
          kesideTarihi: kesideTarihi || null,
          cekVadeTarihi: cekVadeTarihi || null,
          senetNo: senetNo || null,
          duzenlemeTarihi: duzenlemeTarihi || null,
          senetVadeTarihi: senetVadeTarihi || null,
          muhasebeNotu: muhasebeNotu || null,
          icNot: icNot || null,
          matchedInvoicesCount: closedCount,
        },
      };

      await tx.currentAccount.update({
        where: { id: accountId },
        data: { auditLogs: [newLog, ...currentLogs] },
      });

      return {
        transaction: trx,
        invoiceId: createdInvoiceId,
        belgeNo: belgeNo || null,
        newBalance: Number(updatedAccount.balance),
        balanceChange,
        affectedBalance: shouldAffectBalance,
        actionType: effectiveTxType,
        label: docLabel,
        closedInvoicesCount: closedCount,
      };
    }, { maxWait: 15000, timeout: 45000 });

    // Belge kaydı sonrası İletişim -> E-Posta bilgilendirme tetiklemesi
    let emailSent = false;
    const commCfg = documentMeta?.comm;
    if (isMultiLineDoc && commCfg && (commCfg.sendNormalMail || commCfg.sendEArchiveMail)) {
      const targetEmail = String(commCfg.emailAddress || account.email || "").trim();
      if (targetEmail && targetEmail.includes("@")) {
        try {
          const customNote = String(commCfg.emailText || description || "").trim();
          const emailRes = await emailNotificationService.sendCustomHtmlEmail(
            targetEmail,
            `PEKEFE Bilgilendirme — ${docLabel}${belgeNo ? ` (#${belgeNo})` : ""}`,
            `
              <div style="font-family:Arial,sans-serif;color:#1e293b;line-height:1.6;">
                <p>Sayın <strong>${account.name}</strong>,</p>
                <p>Tarafınıza ait <strong>${docLabel}</strong> (${belgeNo || "-"}) belgesi sistemimizde oluşturulmuştur.</p>
                <p><strong>Toplam Tutar:</strong> ${parsedAmount.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ${doviz || "TRY"}</p>
                ${customNote ? `<p><strong>Not:</strong> ${customNote}</p>` : ""}
                <p style="font-size:12px;color:#64748b;margin-top:16px;">PEKEFE İspir Yöresel Ürünler</p>
              </div>
            `,
            "DOCUMENT_NOTIFICATION"
          );
          emailSent = Boolean(emailRes?.success);
        } catch (commErr) {
          console.warn("[ACTIONS_DOCUMENT_EMAIL_WARN]:", commErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      emailSent,
      message: result.affectedBalance
        ? `${docLabel} başarıyla kaydedildi. Yeni Bakiye: ${Number(result.newBalance).toFixed(2)} TRY`
        : `${docLabel} başarıyla kaydedildi (Taslak / Cari bakiyeye işlenmedi).`,
      ...result,
    });
  } catch (error: any) {
    console.error("Current Account action error:", error);
    return NextResponse.json(
      { error: error?.message || "İşlem kaydedilirken veritabanı hatası oluştu." },
      { status: 500 }
    );
  }
}

// ── Yardımcı: auditLogs'u güvenle parse et ────────────────────────────────
function parseAuditLogs(raw: any): any[] {
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
