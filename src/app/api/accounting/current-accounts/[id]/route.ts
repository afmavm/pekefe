import { NextResponse } from "next/server";
import { prisma, withTimeout } from "@/lib/prisma";
import { requireAuth, requireERPRole, isAdminRole } from "@/lib/auth-helpers";
import { readLocalOrders } from "@/lib/jsonOrderDb";
import { readLocalAccounts, updateLocalAccount, deleteLocalAccount } from "@/lib/jsonCurrentAccountsDb";

export const dynamic = 'force-dynamic';

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  "Pragma": "no-cache",
  "Expires": "0",
};

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    // 🛡️ P0 IDOR Koruması: Oturum zorunlu; ERP personeli değilse yalnızca kendi cari hesabını görebilir
    const auth = await requireAuth(request);
    if (!auth.ok) return auth.response;
    const isAdmin = isAdminRole(auth.session.user.role);
    const sessionEmail = String(auth.session.user.email || "").trim().toLowerCase();
    const sessionUserId = String(auth.session.user.id || "").trim();

    const resolvedParams = await params;
    const targetId = resolvedParams.id;

    let account: any = null;
    try {
      account = await withTimeout(
        prisma.currentAccount.findUnique({
          where: { id: targetId },
          include: {
            transactions: { orderBy: { date: "desc" } },
            invoices: { orderBy: { date: "desc" } },
            orders: { orderBy: { date: "desc" } },
            subAccounts: true
          }
        }),
        6000,
        null
      );
    } catch (dbErr) {
      console.warn("[GET CURRENT ACCOUNT DB WARN] Database findUnique failed:", dbErr);
    }

    // Fail-Safe: If not found by direct id in DB, try matching by cariKod, email, or User id
    if (!account) {
      try {
        account = await withTimeout(
          prisma.currentAccount.findFirst({
            where: {
              OR: [
                { cariKod: targetId },
                { email: targetId }
              ]
            },
            include: {
              transactions: { orderBy: { date: "desc" } },
              invoices: { orderBy: { date: "desc" } },
              orders: { orderBy: { date: "desc" } },
              subAccounts: true
            }
          }),
          1500,
          null
        );

        if (!account) {
          const user = await withTimeout(
            prisma.user.findUnique({
              where: { id: targetId },
              select: { email: true, name: true }
            }),
            1500,
            null
          );
          if (user?.email) {
            account = await withTimeout(
              prisma.currentAccount.findFirst({
                where: { email: user.email },
                include: {
                  transactions: { orderBy: { date: "desc" } },
                  invoices: { orderBy: { date: "desc" } },
                  orders: { orderBy: { date: "desc" } },
                  subAccounts: true
                }
              }),
              1500,
              null
            );
          }
        }
      } catch {}
    }

    // Fail-Safe: Check local saved accounts
    if (!account) {
      const localAccounts = readLocalAccounts();
      const matchedLocal = localAccounts.find(
        a => a.id === targetId || a.cariKod === targetId || (a.email && a.email.toLowerCase() === targetId.toLowerCase())
      );
      if (matchedLocal) {
        account = {
          ...matchedLocal,
          transactions: matchedLocal.transactions || [],
          invoices: matchedLocal.invoices || [],
          orders: matchedLocal.orders || [],
          subAccounts: matchedLocal.subAccounts || []
        };
      }
    }

    // Fail-Safe: If still not found, search strictly matching local orders
    if (!account) {
      const localOrders = readLocalOrders();
      const clientOrders = localOrders.filter(
        o => o.currentAccountId === targetId || (o.email && o.email.toLowerCase() === targetId.toLowerCase())
      );

      const sampleOrder = clientOrders[0];
      const clientName = sampleOrder?.client || sampleOrder?.customerName || "Müşteri";
      const email = sampleOrder?.email || "";
      const phone = sampleOrder?.phone || "";
      const address = sampleOrder?.address || "";

      account = {
        id: targetId,
        cariKod: `PKF-CARI-${targetId.replace(/[^0-9]/g, '') || '1001'}`,
        name: clientName,
        type: "MUSTERI",
        cariTipi: "INDIVIDUAL",
        phone: phone,
        email: email,
        address: address,
        balance: 0,
        currency: "TRY",
        openingBalance: 0,
        isActive: true,
        dealerGroup: "Perakende",
        priceGroup: "Liste",
        kaynakPlatform: "PEKEFE_B2C",
        createdAt: sampleOrder?.date || new Date().toISOString(),
        transactions: [],
        invoices: [],
        orders: clientOrders.map(o => ({
          id: o.id,
          orderNumber: o.orderNumber || o.id,
          total: o.amount || o.total || 0,
          shippingFee: o.shippingFee || 0,
          summary: o.summary || '',
          method: o.method || '',
          type: o.type || 'B2C',
          address: o.address || address || '',
          cargoCompany: o.cargoCompany || '',
          trackingNo: o.trackingNo || '',
          items: Array.isArray(o.items) ? o.items : [],
          status: o.status || "Hazırlanıyor",
          date: o.date || o.createdAt || new Date().toISOString()
        })),
        adresler: address ? [
          {
            id: "addr-01",
            title: "Teslimat Adresi",
            fullAddress: address,
            city: "Erzurum",
            district: "Palandöken",
            type: "both"
          }
        ] : [],
        auditLogs: [],
        entegrasyonHaritalama: {}
      };
    }

    // 🛡️ P0 IDOR Sahiplik Kontrolü: ERP personeli değilse yalnızca kendi cari hesabına erişebilir
    if (!isAdmin) {
      const accEmail = String(account?.email || "").trim().toLowerCase();
      const targetLower = String(targetId || "").trim().toLowerCase();
      const isOwner =
        (Boolean(sessionEmail) && (accEmail === sessionEmail || targetLower === sessionEmail)) ||
        (Boolean(sessionUserId) && (String(account?.id || "") === sessionUserId || targetId === sessionUserId));
      if (!isOwner) {
        return NextResponse.json(
          { error: "Bu cari hesaba erişim yetkiniz bulunmamaktadır.", code: "FORBIDDEN" },
          { status: 403, headers: NO_CACHE_HEADERS }
        );
      }
    }

    // Enrich missing cariKod / phone / address / adresler
    if (account) {
      const patchData: any = {};
      if (!account.cariKod || String(account.cariKod).trim() === "") {
        const suffix = String(account.id || "").replace(/\D/g, "").slice(-4) || String(Math.floor(1000 + Math.random() * 9000));
        account.cariKod = `PKF-CARI-${suffix.padStart(4, "0")}`;
        patchData.cariKod = account.cariKod;
      }

      const localOrders = readLocalOrders();
      const localOrdersById = new Map<string, any>();
      for (const lo of localOrders) {
        if (lo?.id) localOrdersById.set(String(lo.id).toUpperCase(), lo);
        if (lo?.orderNumber) localOrdersById.set(String(lo.orderNumber).toUpperCase(), lo);
      }

      if (Array.isArray(account.orders)) {
        account.orders = account.orders.map((ord: any) => {
          const ordKey = String(ord?.orderNumber || ord?.id || "").toUpperCase();
          const localMatch = localOrdersById.get(ordKey) || localOrdersById.get(String(ord?.id || "").toUpperCase());
          const dbSummary = String(ord?.summary || "");
          const localSummary = String(localMatch?.summary || "");
          return {
            ...ord,
            summary: localSummary.length > dbSummary.length ? localSummary : (dbSummary || localSummary),
            items: Array.isArray(ord?.items) && ord.items.length > 0
              ? ord.items
              : (Array.isArray(localMatch?.items) ? localMatch.items : []),
            address: ord?.address || localMatch?.address || account.address || "",
            cargoCompany: ord?.cargoCompany || localMatch?.cargoCompany || "",
            trackingNo: ord?.trackingNo || localMatch?.trackingNo || "",
            shippingFee: ord?.shippingFee ?? localMatch?.shippingFee ?? 0,
          };
        });
      }

      const accEmail = String(account.email || "").trim().toLowerCase();
      const matchedOrder = localOrders.find(
        (o) =>
          o.currentAccountId === account.id ||
          (accEmail && String(o.email || "").trim().toLowerCase() === accEmail)
      );
      if (matchedOrder) {
        if (!account.phone && matchedOrder.phone) {
          account.phone = matchedOrder.phone;
          patchData.phone = matchedOrder.phone;
        }
        if (!account.address && matchedOrder.address) {
          account.address = matchedOrder.address;
          patchData.address = matchedOrder.address;
        }
      }

      if (account.address && (!Array.isArray(account.adresler) || account.adresler.length === 0)) {
        account.adresler = [
          {
            id: `addr-${account.id}`,
            title: "Kayıtlı Adres",
            firstName: account.name || "",
            lastName: "",
            phone: account.phone || "",
            fullAddress: account.address,
            address: account.address,
            city: "",
            district: "",
            type: "shipping",
            isDefault: true,
          },
        ];
      }

      // Günlük (Audit) kayıtlarını SystemAuditLog + cari hareket geçmişinden zenginleştir
      try {
        const existingAudit = Array.isArray(account.auditLogs) ? account.auditLogs : [];
        const sysLogs = await withTimeout(
          prisma.systemAuditLog.findMany({
            where: { recordId: account.id },
            orderBy: { createdAt: "desc" },
            take: 30,
          }),
          2500,
          []
        );

        const mappedSysLogs = (sysLogs || []).map((sl: any) => ({
          id: sl.id,
          date: sl.createdAt,
          field: `${sl.tableName} (${sl.action})`,
          oldValue: sl.oldData ? JSON.stringify(sl.oldData).slice(0, 80) : "-",
          newValue: sl.newData ? JSON.stringify(sl.newData).slice(0, 80) : "-",
          user: sl.userId || "Sistem",
        }));

        const ledgerLogs =
          existingAudit.length === 0 && mappedSysLogs.length === 0
            ? [
                ...(account.transactions || []).slice(0, 15).map((tx: any) => ({
                  id: `tx-${tx.id}`,
                  date: tx.date,
                  field: `Cari Hareket (${tx.type})`,
                  oldValue: "-",
                  newValue: `${tx.description || tx.type} — ₺${Math.abs(Number(tx.amount || 0)).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}`,
                  user: tx.paymentMethod || "Sistem",
                })),
                ...(account.orders || []).slice(0, 15).map((o: any) => ({
                  id: `ord-${o.id}`,
                  date: o.date,
                  field: `Sipariş #${o.id}`,
                  oldValue: "-",
                  newValue: `${o.status} — ₺${Number(o.total || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2 })}`,
                  user: o.method || "Mağaza",
                })),
              ]
            : [];

        account.auditLogs = [...existingAudit, ...mappedSysLogs, ...ledgerLogs]
          .sort((a: any, b: any) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
          .slice(0, 50);
      } catch (auditErr) {
        console.warn("[GET CURRENT ACCOUNT AUDIT WARN]:", auditErr);
      }

      if (Object.keys(patchData).length > 0) {
        updateLocalAccount(account.id, patchData);
        withTimeout(
          prisma.currentAccount.update({ where: { id: account.id }, data: patchData }),
          1500,
          null as any
        ).catch(() => null);
      }
    }

    return NextResponse.json(account, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    console.error("GET Current Account error:", error);
    return NextResponse.json({
      id: "CARI-UNKNOWN",
      cariKod: "PKF-CARI-UNKNOWN",
      name: "Müşteri",
      type: "MUSTERI",
      cariTipi: "INDIVIDUAL",
      phone: "",
      email: "",
      address: "",
      balance: 0,
      currency: "TRY",
      openingBalance: 0,
      isActive: true,
      dealerGroup: "Perakende",
      priceGroup: "Liste",
      kaynakPlatform: "PEKEFE_B2C",
      createdAt: new Date().toISOString(),
      transactions: [],
      invoices: [],
      orders: [],
      adresler: [],
      auditLogs: [],
      entegrasyonHaritalama: {}
    }, { headers: NO_CACHE_HEADERS });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireERPRole(request);
  if (!auth.ok) return auth.response;

  try {
    const resolvedParams = await params;
    const data = await request.json();
    const updatedBy = auth.session.user.name || auth.session.user.email || "Yönetici";

    let existing: any = null;
    try {
      existing = await prisma.currentAccount.findUnique({
        where: { id: resolvedParams.id }
      });
    } catch {}

    const newLogs: any[] = [];
    const trackedFields = [
      { key: "creditLimit", label: "Kredi Limiti" },
      { key: "riskLimit", label: "Risk Limiti" },
      { key: "blokeDurumu", label: "Bloke Durumu" },
      { key: "priceGroup", label: "Fiyat Grubu" },
      { key: "discountRate", label: "İskonto Oranı" },
      { key: "vadeGun", label: "Vade Opsiyonu (Gün)" },
      { key: "dealerGroup", label: "Bayi Grubu" },
      { key: "eFaturaDurumu", label: "e-Fatura Durumu" },
      { key: "isActive", label: "Aktiflik Durumu" }
    ];

    if (existing) {
      trackedFields.forEach(({ key, label }) => {
        if (data[key] !== undefined) {
          const oldValue = (existing as any)[key];
          const newValue = data[key];
          
          if (oldValue !== newValue) {
            newLogs.push({
              id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              field: label,
              oldValue: oldValue === null || oldValue === undefined ? "-" : String(oldValue),
              newValue: newValue === null || newValue === undefined ? "-" : String(newValue),
              updatedBy,
              date: new Date().toISOString()
            });
          }
        }
      });
    }

    let currentLogs: any[] = [];
    if (existing?.auditLogs) {
      try {
        currentLogs = typeof existing.auditLogs === "string" 
          ? JSON.parse(existing.auditLogs) 
          : (existing.auditLogs as any[]);
        if (!Array.isArray(currentLogs)) currentLogs = [];
      } catch (e) {
        currentLogs = [];
      }
    }

    const updatedLogs = [...newLogs, ...currentLogs];

    // Sanitize and map only valid CurrentAccount columns for Prisma
    const cleanUpdateData: any = {};

    if (data.cariKod !== undefined) cleanUpdateData.cariKod = data.cariKod?.trim() || null;
    if (data.name !== undefined) cleanUpdateData.name = data.name?.trim() || "Cari";
    if (data.type !== undefined) cleanUpdateData.type = data.type;
    if (data.cariTipi !== undefined) cleanUpdateData.cariTipi = data.cariTipi;
    if (data.ad !== undefined) cleanUpdateData.ad = data.ad?.trim() || null;
    if (data.soyad !== undefined) cleanUpdateData.soyad = data.soyad?.trim() || null;
    if (data.tckn !== undefined) cleanUpdateData.tckn = data.tckn?.trim() ? data.tckn.trim() : null;

    if (data.dogumTarihi !== undefined) {
      if (data.dogumTarihi) {
        const d = new Date(data.dogumTarihi);
        cleanUpdateData.dogumTarihi = !isNaN(d.getTime()) ? d : null;
      } else {
        cleanUpdateData.dogumTarihi = null;
      }
    }

    if (data.taxNo !== undefined) cleanUpdateData.taxNo = data.taxNo?.trim() || null;
    if (data.taxId !== undefined) cleanUpdateData.taxId = data.taxId?.trim() || null;
    if (data.taxOffice !== undefined) cleanUpdateData.taxOffice = data.taxOffice?.trim() || null;
    if (data.mersisNo !== undefined) cleanUpdateData.mersisNo = data.mersisNo?.trim() || null;
    if (data.yetkiliKisi !== undefined) cleanUpdateData.yetkiliKisi = data.yetkiliKisi?.trim() || null;
    if (data.webSitesi !== undefined) cleanUpdateData.webSitesi = data.webSitesi?.trim() || null;
    if (data.phone !== undefined) cleanUpdateData.phone = data.phone?.trim() || null;
    if (data.email !== undefined) cleanUpdateData.email = data.email?.trim() ? data.email.trim() : null;
    if (data.address !== undefined) cleanUpdateData.address = data.address?.trim() || null;

    if (data.currency !== undefined) cleanUpdateData.currency = data.currency;
    if (data.openingBalance !== undefined) cleanUpdateData.openingBalance = Number(data.openingBalance) || 0;
    if (data.balance !== undefined) cleanUpdateData.balance = Number(data.balance) || 0;
    if (data.isActive !== undefined) cleanUpdateData.isActive = Boolean(data.isActive);
    if (data.isDeleted !== undefined) cleanUpdateData.isDeleted = Boolean(data.isDeleted);
    if (data.discountRate !== undefined) cleanUpdateData.discountRate = data.discountRate !== null ? Number(data.discountRate) : null;
    if (data.creditLimit !== undefined) cleanUpdateData.creditLimit = data.creditLimit !== null ? Number(data.creditLimit) : null;
    if (data.riskLimit !== undefined) cleanUpdateData.riskLimit = data.riskLimit !== null ? Number(data.riskLimit) : null;
    if (data.vadeGun !== undefined) cleanUpdateData.vadeGun = data.vadeGun !== null ? parseInt(data.vadeGun) : null;
    if (data.b2bMinQty !== undefined) cleanUpdateData.b2bMinQty = data.b2bMinQty !== null ? Number(data.b2bMinQty) : null;
    if (data.b2bPaymentTerms !== undefined) cleanUpdateData.b2bPaymentTerms = data.b2bPaymentTerms || "Nakit";
    if (data.b2bCode !== undefined) cleanUpdateData.b2bCode = data.b2bCode?.trim() || null;
    if (data.loyaltyPoints !== undefined) cleanUpdateData.loyaltyPoints = Number(data.loyaltyPoints) || 0;
    if (data.dealerGroup !== undefined) cleanUpdateData.dealerGroup = data.dealerGroup;
    if (data.priceGroup !== undefined) cleanUpdateData.priceGroup = data.priceGroup;
    if (data.priceFormula !== undefined) cleanUpdateData.priceFormula = data.priceFormula?.trim() || null;
    if (data.parentDealerId !== undefined) cleanUpdateData.parentDealerId = data.parentDealerId || null;
    if (data.kaynakPlatform !== undefined) cleanUpdateData.kaynakPlatform = data.kaynakPlatform;
    if (data.eFaturaDurumu !== undefined) cleanUpdateData.eFaturaDurumu = Boolean(data.eFaturaDurumu);
    if (data.blokeDurumu !== undefined) cleanUpdateData.blokeDurumu = Boolean(data.blokeDurumu);

    if (data.adresler !== undefined) cleanUpdateData.adresler = Array.isArray(data.adresler) ? data.adresler : [];
    if (data.entegrasyonHaritalama !== undefined) {
      cleanUpdateData.entegrasyonHaritalama = typeof data.entegrasyonHaritalama === "object" && data.entegrasyonHaritalama !== null ? data.entegrasyonHaritalama : {};
    }
    if (data.dosyalar !== undefined) cleanUpdateData.dosyalar = Array.isArray(data.dosyalar) ? data.dosyalar : [];
    if (data.bankalar !== undefined) cleanUpdateData.bankalar = Array.isArray(data.bankalar) ? data.bankalar : [];
    if (data.kvkk !== undefined) cleanUpdateData.kvkk = typeof data.kvkk === "object" && data.kvkk !== null ? data.kvkk : { izni: "Onay Verildi", aciklama: "" };
    if (data.yetkililer !== undefined) cleanUpdateData.yetkililer = Array.isArray(data.yetkililer) ? data.yetkililer : [];

    if (data.tanimlar !== undefined || data.kategori !== undefined) {
      const tanimlarObj = typeof data.tanimlar === "object" && data.tanimlar !== null ? { ...data.tanimlar } : {};
      if (data.kategori) tanimlarObj.kategori = data.kategori;
      cleanUpdateData.tanimlar = tanimlarObj;
    }

    cleanUpdateData.auditLogs = updatedLogs;

    let updatedAccount: any = { id: resolvedParams.id, ...(existing || {}), ...cleanUpdateData };
    if (existing) {
      try {
        updatedAccount = await prisma.currentAccount.update({
          where: { id: resolvedParams.id },
          data: cleanUpdateData
        });
        updateLocalAccount(resolvedParams.id, cleanUpdateData);
      } catch (dbErr: any) {
        if (dbErr?.code === "P2002") {
          const targets = Array.isArray(dbErr?.meta?.target) ? dbErr.meta.target.join(",") : String(dbErr?.meta?.target || "");
          const msg = targets.includes("email")
            ? "Bu e-posta adresi başka bir cari kart tarafından kullanılıyor."
            : targets.includes("tckn")
            ? "Bu T.C. Kimlik Numarası başka bir cari karta kayıtlı."
            : targets.includes("cariKod")
            ? "Bu Cari Kod başka bir cari kart tarafından kullanılıyor."
            : "Benzersiz alan çakışması (E-posta / TCKN / Cari Kod) nedeniyle güncellenemedi.";
          return NextResponse.json({ error: msg }, { status: 409 });
        }
        console.warn("[PATCH CURRENT ACCOUNT DB WARN] Database update failed, updated in local store:", dbErr);
        updateLocalAccount(resolvedParams.id, cleanUpdateData);
      }
    } else {
      updateLocalAccount(resolvedParams.id, cleanUpdateData);
    }

    return NextResponse.json(updatedAccount, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    console.error("PATCH Current Account error:", error);
    return NextResponse.json({ error: error.message || "Update failed" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireERPRole(request);
  if (!auth.ok) return auth.response;

  try {
    const resolvedParams = await params;
    const targetId = resolvedParams.id;

    // Delete from local store
    deleteLocalAccount(targetId);

    // Soft delete in database
    try {
      await prisma.currentAccount.update({
        where: { id: targetId },
        data: { isDeleted: true, isActive: false }
      });
    } catch (dbErr) {
      console.warn("[DELETE CURRENT ACCOUNT DB WARN] Database soft delete failed:", dbErr);
    }

    return NextResponse.json({ success: true, message: "Cari kart silindi." }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    console.error("DELETE Current Account error:", error);
    return NextResponse.json({ error: error.message || "Delete failed" }, { status: 500 });
  }
}
