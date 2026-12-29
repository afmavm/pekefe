import { NextResponse } from "next/server";
import { prisma, withTimeout } from "@/lib/prisma";
import { readLocalOrders } from "@/lib/jsonOrderDb";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { computeAccountLedger } from "@/modules/accounting/server/cariLedger";

export const dynamic = 'force-dynamic';

const ERP_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "BRANCH_MANAGER", "WAREHOUSE_SUPERVISOR", "SALES_STAFF"]);

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  "Pragma": "no-cache",
  "Expires": "0",
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 🛡️ IDOR Koruması: Oturum kontrolü (sahiplik kontrolü cari hesap bulunduktan hemen sonra yapılır)
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: "Oturum açmanız gerekmektedir." },
        { status: 401, headers: NO_CACHE_HEADERS }
      );
    }
    const sessionRole = String((session.user as any)?.role || "").toUpperCase();
    const sessionEmail = String(session.user.email || "").trim().toLowerCase();
    const sessionUserId = String((session.user as any)?.id || "");
    const isAdmin = ERP_ROLES.has(sessionRole);

    const { id: accountId } = await params;
    const { searchParams } = new URL(request.url);

    const from  = searchParams.get("from");
    const to    = searchParams.get("to");
    const type  = searchParams.get("type") || "ALL"; // ALL | TX | ORDER | INVOICE
    const page  = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(200, Math.max(10, Number(searchParams.get("limit") || 50)));

    let account: any = null;

    // 1) Cari hesabı veritabanından çek (id, cariKod veya email eşleşmesi)
    try {
      account = await withTimeout(
        prisma.currentAccount.findFirst({
          where: {
            OR: [
              { id: accountId },
              { cariKod: accountId },
              { email: accountId },
            ]
          },
          select: {
            id: true,
            name: true,
            cariKod: true,
            email: true,
            phone: true,
            balance: true,
            currency: true,
            openingBalance: true,
            createdAt: true,
          }
        }),
        2500,
        null
      );

      // Eğer accountId bir User ID ise User üzerinden cari hesabı bul
      if (!account) {
        const user = await withTimeout(
          prisma.user.findUnique({
            where: { id: accountId },
            select: { email: true, name: true }
          }),
          1500,
          null
        );
        if (user?.email) {
          account = await withTimeout(
            prisma.currentAccount.findFirst({
              where: { email: user.email },
              select: {
                id: true,
                name: true,
                cariKod: true,
                email: true,
                phone: true,
                balance: true,
                currency: true,
                openingBalance: true,
                createdAt: true,
              }
            }),
            1500,
            null
          );
          if (!account) {
            account = {
              id: accountId,
              name: user.name || "Müşteri",
              cariKod: `B2C-${user.email}`,
              email: user.email,
              phone: null,
              balance: 0,
              currency: "TRY",
              openingBalance: 0,
              createdAt: new Date(),
            };
          }
        }
      }
    } catch (dbErr) {
      console.warn("[EKSTRE DB WARN] Database find query failed:", dbErr);
    }

    // DB'de ve User'da bulunamadıysa (örneğin salt yerel/offline mod):
    if (!account) {
      // Yalnızca accountId ile doğrudan eşleşen yerel sipariş var mı kontrol et
      const localOrders = readLocalOrders();
      const matched = localOrders.find(
        o => o.currentAccountId === accountId || (o.email && o.email.toLowerCase() === accountId.toLowerCase())
      );
      if (matched) {
        account = {
          id: accountId,
          name: matched.client || matched.customerName || "Müşteri",
          cariKod: accountId,
          email: matched.email || null,
          phone: matched.phone || null,
          balance: 0,
          currency: "TRY",
          openingBalance: 0,
          createdAt: matched.createdAt || matched.date || new Date().toISOString(),
        };
      } else {
        account = {
          id: accountId,
          name: "Müşteri",
          cariKod: accountId,
          email: null,
          phone: null,
          balance: 0,
          currency: "TRY",
          openingBalance: 0,
          createdAt: new Date().toISOString(),
        };
      }
    }

    // 🛡️ IDOR Sahiplik Doğrulaması: ERP yöneticisi değilse yalnızca kendi cari ekstresini görebilir
    const accountEmail = String(account?.email || "").trim().toLowerCase();
    const isOwner =
      (sessionEmail && accountEmail && accountEmail === sessionEmail) ||
      (sessionUserId && (account?.id === sessionUserId || accountId === sessionUserId)) ||
      (sessionEmail && accountId.toLowerCase() === sessionEmail);

    if (!isAdmin && !isOwner) {
      return NextResponse.json(
        { success: false, error: "Bu cari ekstreyi görüntüleme yetkiniz bulunmamaktadır." },
        { status: 403, headers: NO_CACHE_HEADERS }
      );
    }

    // 2) Tarih filtresi: Türkiye saat dilimine (+03:00) göre tam gün başlangıcı ve sonu uygula
    let effectiveFrom: Date | null = null;
    if (from) {
      const fromDate = /^\d{4}-\d{2}-\d{2}$/.test(from)
        ? new Date(`${from}T00:00:00.000+03:00`)
        : new Date(from);
      if (!isNaN(fromDate.getTime())) {
        effectiveFrom = fromDate;
      }
    }

    let effectiveTo: Date | null = null;
    if (to) {
      const toDate = /^\d{4}-\d{2}-\d{2}$/.test(to)
        ? new Date(`${to}T23:59:59.999+03:00`)
        : new Date(to);
      if (!isNaN(toDate.getTime())) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(to)) {
          toDate.setHours(23, 59, 59, 999);
        }
        effectiveTo = toDate;
      }
    }

    const dateFilter: any = {};
    if (effectiveFrom) dateFilter.gte = effectiveFrom;
    if (effectiveTo) dateFilter.lte = effectiveTo;
    const hasDateFilter = Object.keys(dateFilter).length > 0;

    // 3) Cari hesaba ait hareketleri (Transaction), siparişleri (Order) ve faturaları (Invoice) PARALEL çek
    let dbTransactions: any[] = [];
    let dbOrders: any[] = [];
    let dbInvoices: any[] = [];
    let dbQueryOk = false;

    try {
      const [txRes, ordRes, invRes] = await withTimeout(
        Promise.all([
          (type === "ALL" || type === "TX")
            ? prisma.transaction.findMany({
                where: {
                  currentAccountId: account.id,
                  ...(hasDateFilter ? { date: dateFilter } : {}),
                },
                orderBy: { date: "asc" },
              })
            : Promise.resolve([]),
          (type === "ALL" || type === "ORDER")
            ? prisma.order.findMany({
                where: {
                  currentAccountId: account.id,
                  isDeleted: false,
                  ...(hasDateFilter ? { date: dateFilter } : {}),
                },
                orderBy: { date: "asc" },
              })
            : Promise.resolve([]),
          (type === "ALL" || type === "INVOICE")
            ? prisma.invoice.findMany({
                where: {
                  currentAccountId: account.id,
                  isDeleted: false,
                  ...(hasDateFilter ? { date: dateFilter } : {}),
                },
                orderBy: { date: "asc" },
              })
            : Promise.resolve([]),
        ]),
        6000,
        null as any
      );

      if (Array.isArray(txRes) && Array.isArray(ordRes) && Array.isArray(invRes)) {
        dbTransactions = txRes;
        dbOrders = ordRes;
        dbInvoices = invRes;
        dbQueryOk = true;
      }
    } catch (dbErr) {
      console.warn("[EKSTRE DB WARN] Database rows query skipped:", dbErr);
    }

    // 4) Yerel Sipariş (JSON) Kontrolü:
    // Eğer DB'den sipariş gelmediyse (veya offline moddaysa), SADECE ve SADECE bu kullanıcıya ait siparişleri al
    if (dbOrders.length === 0 && (type === "ALL" || type === "ORDER")) {
      const localOrders = readLocalOrders();
      const userEmail = (account.email || "").toLowerCase().trim();
      const userPhone = (account.phone || "").replace(/\D/g, "");

      const strictlyUserOrders = localOrders.filter(lo => {
        // Yalnızca bu cari / kullanıcı ile birebir eşleşenler
        const matchesId = lo.currentAccountId && lo.currentAccountId === account.id;
        const matchesEmail = userEmail && lo.email && lo.email.toLowerCase().trim() === userEmail;
        const matchesPhone = userPhone && lo.phone && lo.phone.replace(/\D/g, "") === userPhone;
        
        if (!matchesId && !matchesEmail && !matchesPhone) return false;

        const orderDate = new Date(lo.date || lo.createdAt || Date.now());
        if (effectiveFrom && orderDate < effectiveFrom) return false;
        if (effectiveTo && orderDate > effectiveTo) return false;

        return true;
      });

      dbOrders = strictlyUserOrders.map(lo => ({
        id: lo.id,
        currentAccountId: account.id,
        date: lo.date || lo.createdAt || new Date().toISOString(),
        total: lo.amount ?? lo.total ?? 0,
        status: lo.status || "Yeni",
        summary: lo.summary || `Sipariş #${lo.orderNumber || lo.id}`,
        type: lo.type || "B2C",
        method: lo.method || "B2C Web",
        orderNumber: lo.orderNumber || lo.id,
      }));
    }

    // 5) Çift borçlandırmayı engelleyen birleşik cari ekstre hesaplaması
    const ledger = computeAccountLedger({
      openingBalance: account.openingBalance,
      transactions: dbTransactions,
      invoices: dbInvoices,
      orders: dbOrders,
      deduplicateCrossSources: type === "ALL",
    });

    // Tabloda en son hareket üstte gözüksün diye ters çevir (en yeniden eskiye)
    const displayRows = [...ledger.rows].reverse();
    const totalDebit = ledger.totalDebit;
    const totalCredit = ledger.totalCredit;
    const netBalance = ledger.netBalance;

    // Veritabanındaki cari bakiye ile hesaplanan net bakiye farklıysa (ve sorgu hatasız tamamlandıysa + filtresizse) senkronize et
    if (dbQueryOk && type === "ALL" && !hasDateFilter && account?.id && Math.abs(Number(account.balance ?? 0) - netBalance) > 0.00001) {
      prisma.currentAccount.update({
        where: { id: account.id },
        data: { balance: netBalance },
      }).catch(() => {});
    }

    // Sayfalama (pagination)
    const startIndex = (page - 1) * limit;
    const paginatedRows = displayRows.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      synced: dbQueryOk,
      account: { ...account, balance: dbQueryOk ? netBalance : Number(account.balance || 0) },
      summary: {
        totalDebit,
        totalCredit,
        netBalance: dbQueryOk ? netBalance : Number(account.balance || 0),
        currentBalance: dbQueryOk ? netBalance : Number(account.balance || 0),
        openingBalance: Number(account.openingBalance || 0),
        rowCount: ledger.rows.length,
      },
      pagination: {
        page,
        limit,
        total: ledger.rows.length,
        totalPages: Math.max(1, Math.ceil(ledger.rows.length / limit)),
      },
      rows: paginatedRows,
    }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    console.error("Ekstre API error:", error);
    return NextResponse.json({
      error: error?.message || "Ekstre yüklenemedi",
      synced: false,
      account: null,
      summary: { totalDebit: 0, totalCredit: 0, netBalance: 0, currentBalance: 0, openingBalance: 0, rowCount: 0 },
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
      rows: []
    }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}
