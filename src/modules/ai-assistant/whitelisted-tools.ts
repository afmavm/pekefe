/**
 * PEKEFE AI Patron Asistanı — İzin Listeli (Whitelisted) Salt-Okunur Prisma Araçları
 *
 * Güvenlik Mimarisi:
 * - Serbest SQL ($queryRawUnsafe) ASLA çalıştırılmaz.
 * - Yalnızca önceden tanımlı, satır limitli (max 50) ve salt-okunur Prisma sorguları çalışır.
 * - Hassas tablolar (User, Account, Session, AuthLog, Integration, password/token) kapsam dışıdır.
 * - Finansal silme, stok düzeltme, fiyat güncelleme gibi yazma işlemleri kesinlikle reddedilir.
 */

import { prisma, withTimeout } from '@/lib/prisma';

export type WhitelistedToolName =
  | 'getExecutiveSnapshot'
  | 'getSalesSummary'
  | 'getRecentOrders'
  | 'getCriticalStockProducts'
  | 'getTopProducts'
  | 'getTopReceivables'
  | 'getAccountSummary'
  | 'getInvoiceSummary'
  | 'getExpenseSummary'
  | 'getBankBalances';

export interface ToolExecutionResult {
  tool: WhitelistedToolName;
  label: string;
  rows: Record<string, any>[];
  summary: string;
}

const MAX_ROWS = 50;

function clampLimit(val: unknown, fallback = 20): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(MAX_ROWS, Math.max(1, Math.round(n)));
}

function clampDays(val: unknown, fallback = 30): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(365, Math.max(1, Math.round(n)));
}

function fmtMoney(n: number): string {
  return `₺${Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function startOfDay(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

const MUTATION_INTENT_REGEX =
  /\b(sil|silin|temizle|drop|delete|truncate|update|güncelle|değiştir|düşür|artır|arttır|sıfırla|iptal\s*et|ekle|oluştur|insert|alter|yaz|kaydet|borç\s*sil|stok\s*düzelt|fiyat\s*değiştir)\b/i;

export function detectMutationIntent(question: string): boolean {
  return MUTATION_INTENT_REGEX.test(question);
}

export async function runWhitelistedTool(
  tool: WhitelistedToolName,
  params: Record<string, any> = {}
): Promise<ToolExecutionResult> {
  switch (tool) {
    case 'getExecutiveSnapshot': {
      const today = startOfDay();
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

      const [todayOrders, monthOrders, allProducts, receivableAgg, payableAgg, pendingCount] =
        await Promise.all([
          withTimeout(
            prisma.order.findMany({
              where: { isDeleted: false, date: { gte: today }, status: { notIn: ['İptal', 'İptal / Başarısız'] } },
              select: { total: true },
            }),
            3000,
            []
          ),
          withTimeout(
            prisma.order.findMany({
              where: { isDeleted: false, date: { gte: monthStart }, status: { notIn: ['İptal', 'İptal / Başarısız'] } },
              select: { total: true, type: true },
            }),
            3000,
            []
          ),
          withTimeout(
            prisma.product.findMany({
              where: { isDeleted: false },
              select: { stock: true, criticalLimit: true },
            }),
            3000,
            []
          ),
          withTimeout(
            prisma.currentAccount.aggregate({
              where: { isDeleted: false, balance: { gt: 0 } },
              _sum: { balance: true },
              _count: true,
            }),
            3000,
            null
          ),
          withTimeout(
            prisma.currentAccount.aggregate({
              where: { isDeleted: false, balance: { lt: 0 } },
              _sum: { balance: true },
              _count: true,
            }),
            3000,
            null
          ),
          withTimeout(
            prisma.order.count({
              where: { isDeleted: false, status: { in: ['Yeni', 'Hazırlanıyor', 'Beklemede'] } },
            }),
            3000,
            0
          ),
        ]);

      const todayTotal = todayOrders.reduce((s, o) => s + Number(o.total || 0), 0);
      const monthTotal = monthOrders.reduce((s, o) => s + Number(o.total || 0), 0);
      const criticalCount = allProducts.filter((p) => Number(p.stock || 0) <= Number(p.criticalLimit || 0)).length;
      const totalReceivable = Number(receivableAgg?._sum?.balance || 0);
      const totalPayable = Math.abs(Number(payableAgg?._sum?.balance || 0));

      const rows = [
        { Metrik: 'Bugünkü Sipariş Adedi', Deger: todayOrders.length },
        { Metrik: 'Bugünkü Ciro', Deger: fmtMoney(todayTotal) },
        { Metrik: 'Bu Ay Sipariş Adedi', Deger: monthOrders.length },
        { Metrik: 'Bu Ay Toplam Ciro', Deger: fmtMoney(monthTotal) },
        { Metrik: 'Bekleyen / Hazırlanan Sipariş', Deger: pendingCount },
        { Metrik: 'Kritik Stoklu Ürün Sayısı', Deger: criticalCount },
        { Metrik: 'Toplam Alacak Bakiyesi', Deger: fmtMoney(totalReceivable) },
        { Metrik: 'Toplam Borç Bakiyesi', Deger: fmtMoney(totalPayable) },
      ];

      return {
        tool,
        label: 'Yönetici Genel Özeti',
        rows,
        summary: `**PEKEFE Yönetici Özeti:** Bugün **${todayOrders.length} sipariş (${fmtMoney(todayTotal)})**, bu ay toplam **${monthOrders.length} sipariş (${fmtMoney(monthTotal)})** alındı. Bekleyen/hazırlanan **${pendingCount}** sipariş, kritik stokta **${criticalCount}** ürün bulunuyor. Toplam alacak **${fmtMoney(totalReceivable)}**, toplam borç **${fmtMoney(totalPayable)}**.`,
      };
    }

    case 'getSalesSummary': {
      const days = clampDays(params.days, 30);
      const since = days === 1 ? startOfDay() : daysAgo(days);
      const orders = await withTimeout(
        prisma.order.findMany({
          where: { isDeleted: false, date: { gte: since }, status: { notIn: ['İptal', 'İptal / Başarısız'] } },
          select: { date: true, total: true, type: true, status: true },
          orderBy: { date: 'desc' },
          take: 500,
        }),
        3500,
        []
      );

      const byDay = new Map<string, { tarih: string; siparis: number; ciro: number; b2b: number; b2c: number }>();
      let grandTotal = 0;
      let b2bTotal = 0;
      let b2cTotal = 0;

      for (const o of orders) {
        const key = o.date ? new Date(o.date).toISOString().slice(0, 10) : 'Bilinmiyor';
        const amt = Number(o.total || 0);
        grandTotal += amt;
        const isB2B = String(o.type || '').toUpperCase() === 'B2B';
        if (isB2B) b2bTotal += amt;
        else b2cTotal += amt;

        const cur = byDay.get(key) || { tarih: key, siparis: 0, ciro: 0, b2b: 0, b2c: 0 };
        cur.siparis += 1;
        cur.ciro = Number((cur.ciro + amt).toFixed(2));
        if (isB2B) cur.b2b = Number((cur.b2b + amt).toFixed(2));
        else cur.b2c = Number((cur.b2c + amt).toFixed(2));
        byDay.set(key, cur);
      }

      const rows = Array.from(byDay.values()).slice(0, MAX_ROWS);
      const periodLabel = days === 1 ? 'Bugün' : `Son ${days} gün`;
      return {
        tool,
        label: `${periodLabel} Satış Özeti`,
        rows,
        summary: `**${periodLabel} Satış Özeti:** Toplam **${orders.length} sipariş**, toplam ciro **${fmtMoney(grandTotal)}** *(B2C: ${fmtMoney(b2cTotal)} · B2B: ${fmtMoney(b2bTotal)})*.`,
      };
    }

    case 'getRecentOrders': {
      const limit = clampLimit(params.limit, 15);
      const statusFilter = typeof params.status === 'string' && params.status.trim() ? params.status.trim() : undefined;
      const orders = await withTimeout(
        prisma.order.findMany({
          where: {
            isDeleted: false,
            ...(statusFilter ? { status: { contains: statusFilter } } : {}),
          },
          select: {
            id: true,
            date: true,
            status: true,
            total: true,
            type: true,
            method: true,
            currentAccount: { select: { name: true } },
          },
          orderBy: { date: 'desc' },
          take: limit,
        }),
        3000,
        []
      );

      const rows = orders.map((o) => ({
        SiparisNo: o.id,
        Tarih: o.date ? new Date(o.date).toLocaleDateString('tr-TR') : '-',
        Musteri: o.currentAccount?.name || 'Perakende Müşteri',
        Kanal: o.type || 'B2C',
        Durum: o.status,
        Odeme: o.method || '-',
        Tutar: Number(o.total || 0),
      }));

      const total = rows.reduce((s, r) => s + r.Tutar, 0);
      return {
        tool,
        label: 'Son Siparişler',
        rows,
        summary: `Son **${rows.length} sipariş** listelendi. Bu siparişlerin toplam tutarı **${fmtMoney(total)}**.`,
      };
    }

    case 'getCriticalStockProducts': {
      const limit = clampLimit(params.limit, 25);
      const products = await withTimeout(
        prisma.product.findMany({
          where: { isDeleted: false },
          select: { name: true, sku: true, stock: true, criticalLimit: true, price: true, category: true },
          orderBy: { stock: 'asc' },
          take: 200,
        }),
        3000,
        []
      );

      const critical = products
        .filter((p) => Number(p.stock || 0) <= Number(p.criticalLimit || 0))
        .slice(0, limit);

      const rows = critical.map((p) => ({
        Urun: p.name,
        SKU: p.sku,
        Kategori: p.category,
        MevcutStok: Number(p.stock || 0),
        KritikLimit: Number(p.criticalLimit || 0),
        Fiyat: Number(p.price || 0),
      }));

      const outOfStock = rows.filter((r) => r.MevcutStok <= 0).length;
      return {
        tool,
        label: 'Kritik Stoklu Ürünler',
        rows,
        summary:
          rows.length === 0
            ? 'Kritik stok seviyesinin altında ürün bulunmuyor. Tüm stoklar sağlıklı görünüyor.'
            : `Kritik stok seviyesinde **${rows.length} ürün** tespit edildi (**${outOfStock}** tanesi tamamen tükenmiş).`,
      };
    }

    case 'getTopProducts': {
      const limit = clampLimit(params.limit, 20);
      const search = typeof params.search === 'string' ? params.search.trim() : '';
      const products = await withTimeout(
        prisma.product.findMany({
          where: {
            isDeleted: false,
            ...(search ? { OR: [{ name: { contains: search } }, { sku: { contains: search } }, { category: { contains: search } }] } : {}),
          },
          select: { name: true, sku: true, category: true, stock: true, price: true, salesCount: true },
          orderBy: [{ salesCount: 'desc' }, { stock: 'desc' }],
          take: limit,
        }),
        3000,
        []
      );

      const rows = products.map((p) => ({
        Urun: p.name,
        SKU: p.sku,
        Kategori: p.category,
        Stok: Number(p.stock || 0),
        Fiyat: Number(p.price || 0),
        SatisAdedi: Number(p.salesCount || 0),
      }));

      return {
        tool,
        label: search ? `"${search}" Ürün Arama Sonuçları` : 'Öne Çıkan / Çok Satan Ürünler',
        rows,
        summary: search
          ? `"${search}" için **${rows.length} ürün** bulundu.`
          : `En yüksek satış ve stok hareketine sahip **${rows.length} ürün** listelendi.`,
      };
    }

    case 'getTopReceivables': {
      const limit = clampLimit(params.limit, 20);
      const direction = params.direction === 'payable' ? 'payable' : 'receivable';
      const accounts = await withTimeout(
        prisma.currentAccount.findMany({
          where: {
            isDeleted: false,
            balance: direction === 'payable' ? { lt: 0 } : { gt: 0 },
          },
          select: { cariKod: true, name: true, type: true, balance: true, phone: true },
          orderBy: { balance: direction === 'payable' ? 'asc' : 'desc' },
          take: limit,
        }),
        3000,
        []
      );

      const rows = accounts.map((a) => ({
        CariKod: a.cariKod || '-',
        Unvan: a.name,
        Tip: a.type,
        Bakiye: Number(a.balance || 0),
        Telefon: a.phone || '-',
      }));

      const total = rows.reduce((s, r) => s + Math.abs(r.Bakiye), 0);
      return {
        tool,
        label: direction === 'payable' ? 'En Yüksek Borçlu Olduğumuz Cariler' : 'En Yüksek Alacaklı Cariler',
        rows,
        summary:
          rows.length === 0
            ? 'Bu kriterde açık bakiye kaydı bulunamadı.'
            : `Listelenen **${rows.length} cari** için toplam ${direction === 'payable' ? 'borç' : 'alacak'} bakiyesi **${fmtMoney(total)}**.`,
      };
    }

    case 'getAccountSummary': {
      const search = String(params.search || '').trim();
      const accounts = await withTimeout(
        prisma.currentAccount.findMany({
          where: {
            isDeleted: false,
            ...(search ? { OR: [{ name: { contains: search } }, { cariKod: { contains: search } }] } : {}),
          },
          select: { cariKod: true, name: true, type: true, balance: true, creditLimit: true, phone: true },
          orderBy: { balance: 'desc' },
          take: 15,
        }),
        3000,
        []
      );

      const rows = accounts.map((a) => ({
        CariKod: a.cariKod || '-',
        Unvan: a.name,
        Tip: a.type,
        Bakiye: Number(a.balance || 0),
        KrediLimiti: Number(a.creditLimit || 0),
        Telefon: a.phone || '-',
      }));

      return {
        tool,
        label: search ? `"${search}" Cari Özeti` : 'Cari Hesap Özeti',
        rows,
        summary:
          rows.length === 0
            ? `"${search}" ile eşleşen cari hesap bulunamadı.`
            : `**${rows.length} cari hesap** bulundu. İlk kayıt: **${rows[0].Unvan}** (Bakiye: **${fmtMoney(rows[0].Bakiye)}**).`,
      };
    }

    case 'getInvoiceSummary': {
      const days = clampDays(params.days, 30);
      const since = daysAgo(days);
      const invoices = await withTimeout(
        prisma.invoice.findMany({
          where: { isDeleted: false, date: { gte: since } },
          select: { id: true, date: true, type: true, status: true, totalAmount: true, currentAccount: { select: { name: true } } },
          orderBy: { date: 'desc' },
          take: MAX_ROWS,
        }),
        3000,
        []
      );

      const rows = invoices.map((inv) => ({
        FaturaNo: inv.id,
        Tarih: inv.date ? new Date(inv.date).toLocaleDateString('tr-TR') : '-',
        Cari: inv.currentAccount?.name || '-',
        Tip: inv.type,
        Durum: inv.status,
        Tutar: Number(inv.totalAmount || 0),
      }));

      const total = rows.reduce((s, r) => s + r.Tutar, 0);
      return {
        tool,
        label: `Son ${days} Gün Fatura Özeti`,
        rows,
        summary: `Son **${days} günde** toplam **${rows.length} fatura** kaydı bulundu; toplam tutar **${fmtMoney(total)}**.`,
      };
    }

    case 'getExpenseSummary': {
      const days = clampDays(params.days, 30);
      const since = daysAgo(days);
      const expenses = await withTimeout(
        prisma.expense.findMany({
          where: { date: { gte: since } },
          select: { date: true, category: true, description: true, amount: true, status: true },
          orderBy: { date: 'desc' },
          take: MAX_ROWS,
        }),
        3000,
        []
      );

      const rows = expenses.map((e) => ({
        Tarih: e.date ? new Date(e.date).toLocaleDateString('tr-TR') : '-',
        Kategori: e.category || 'Genel',
        Aciklama: e.description || '-',
        Durum: e.status || '-',
        Tutar: Number(e.amount || 0),
      }));

      const total = rows.reduce((s, r) => s + r.Tutar, 0);
      return {
        tool,
        label: `Son ${days} Gün Gider Özeti`,
        rows,
        summary: `Son **${days} günde** **${rows.length} gider kalemi** kaydedildi; toplam gider **${fmtMoney(total)}**.`,
      };
    }

    case 'getBankBalances': {
      const banks = await withTimeout(
        prisma.bank.findMany({
          select: { name: true, type: true, balance: true, currency: true },
          take: 30,
        }),
        3000,
        []
      );

      const rows = banks.map((b) => ({
        Hesap: b.name || '-',
        Tip: b.type || '-',
        Bakiye: Number(b.balance || 0),
        ParaBirimi: b.currency || 'TRY',
      }));

      const total = rows.reduce((s, r) => s + r.Bakiye, 0);
      return {
        tool,
        label: 'Kasa & Banka Bakiyeleri',
        rows,
        summary: `Toplam **${rows.length} kasa/banka hesabı** listelendi; toplam bakiye **${fmtMoney(total)}**.`,
      };
    }
  }
}

/**
 * Hızlı deterministik yönlendirici: yaygın yönetici sorularını Gemini beklemeden
 * doğrudan izin listeli salt-okunur Prisma aracına yönlendirir (<200ms).
 */
export function matchFastWhitelistedTool(
  question: string
): { tool: WhitelistedToolName; params: Record<string, any> } | null {
  const q = question.toLocaleLowerCase('tr-TR').trim();

  if (/(özet|durum nedir|genel durum|rapor ver|patron özeti)/.test(q)) {
    return { tool: 'getExecutiveSnapshot', params: {} };
  }
  if (/(kritik stok|tükenen|biten ürün|stok uyar|azalan stok|stoğu bit)/.test(q)) {
    return { tool: 'getCriticalStockProducts', params: { limit: 25 } };
  }
  if (/(bugün|bugünkü).*(satış|ciro|sipariş|gelir)/.test(q)) {
    return { tool: 'getSalesSummary', params: { days: 1 } };
  }
  if (/(hafta|7 gün).*(satış|ciro|sipariş|gelir)/.test(q)) {
    return { tool: 'getSalesSummary', params: { days: 7 } };
  }
  if (/(bu ay|aylık|30 gün|satış|ciro|gelir)/.test(q) && !/fatura|gider/.test(q)) {
    return { tool: 'getSalesSummary', params: { days: 30 } };
  }
  if (/(son sipariş|bekleyen sipariş|yeni sipariş|siparişler)/.test(q)) {
    const status = q.includes('bekleyen') ? 'Yeni' : q.includes('kargo') ? 'Kargo' : undefined;
    return { tool: 'getRecentOrders', params: { limit: 15, status } };
  }
  if (/(borçlu olduğumuz|tedarikçi borç|bizim borc)/.test(q)) {
    return { tool: 'getTopReceivables', params: { direction: 'payable', limit: 20 } };
  }
  if (/(alacak|borçlu müşteri|cari bakiye|en çok borç|cariler)/.test(q)) {
    return { tool: 'getTopReceivables', params: { direction: 'receivable', limit: 20 } };
  }
  if (/(fatura|faturalar)/.test(q)) {
    const days = q.includes('hafta') ? 7 : q.includes('yıl') ? 365 : 30;
    return { tool: 'getInvoiceSummary', params: { days } };
  }
  if (/(gider|masraf|harcama)/.test(q)) {
    const days = q.includes('hafta') ? 7 : q.includes('yıl') ? 365 : 30;
    return { tool: 'getExpenseSummary', params: { days } };
  }
  if (/(banka|kasa|nakit)/.test(q)) {
    return { tool: 'getBankBalances', params: {} };
  }
  if (/(en çok satan|çok satan|popüler ürün|ürünler|stok durumu)/.test(q)) {
    return { tool: 'getTopProducts', params: { limit: 20 } };
  }

  return null;
}

export const WHITELISTED_TOOL_CATALOG = `
Kullanabileceğin izin listeli (salt-okunur) ERP araçları:
1. getExecutiveSnapshot {} — Genel yönetici özeti (bugün/bu ay ciro, kritik stok, toplam alacak/borç, bekleyen sipariş).
2. getSalesSummary { "days": 1 | 7 | 30 | 90 } — Günlük satış ve ciro özeti (B2B/B2C kırılımlı).
3. getRecentOrders { "limit": 15, "status"?: "Yeni" | "Hazırlanıyor" | "Kargolandı" } — Son siparişler listesi.
4. getCriticalStockProducts { "limit": 25 } — Kritik stok seviyesindeki veya tükenmiş ürünler.
5. getTopProducts { "limit": 20, "search"?: "ürün adı" } — En çok satan ürünler veya ürün adına göre stok/fiyat sorgusu.
6. getTopReceivables { "direction": "receivable" | "payable", "limit": 20 } — En yüksek alacaklı müşteriler veya borçlu olduğumuz tedarikçiler.
7. getAccountSummary { "search": "müşteri veya bayi adı" } — Belirli bir cari hesabın bakiye ve limit bilgisi.
8. getInvoiceSummary { "days": 30 } — Fatura özetleri.
9. getExpenseSummary { "days": 30 } — Gider/masraf özetleri.
10. getBankBalances {} — Kasa ve banka hesap bakiyeleri.
`;

export const VALID_WHITELISTED_TOOLS = new Set<WhitelistedToolName>([
  'getExecutiveSnapshot',
  'getSalesSummary',
  'getRecentOrders',
  'getCriticalStockProducts',
  'getTopProducts',
  'getTopReceivables',
  'getAccountSummary',
  'getInvoiceSummary',
  'getExpenseSummary',
  'getBankBalances',
]);
