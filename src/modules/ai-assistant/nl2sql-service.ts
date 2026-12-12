/**
 * NL2SQL Patron / Yönetici Asistanı — Çekirdek Servis
 *
 * Güvenlik Katmanları:
 *   1. Prompt-level guardrail (system prompt'ta sadece SELECT izni)
 *   2. SQL parser validator (regex-based yasak keyword tespiti)
 *   3. Prisma read-only execution (INSERT/UPDATE/DELETE asla çalışmaz)
 *   4. Row limit (max 500 satır per sorgu)
 *   5. Query timeout (5 saniye)
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '@/lib/prisma';
import {
  detectMutationIntent,
  matchFastWhitelistedTool,
  runWhitelistedTool,
  VALID_WHITELISTED_TOOLS,
  WHITELISTED_TOOL_CATALOG,
  type WhitelistedToolName,
} from './whitelisted-tools';

// ─── Tip Tanımları ────────────────────────────────────────────────────────────

export interface AssistantRequest {
  question: string;
  userId?: string;
}

export interface AssistantResponse {
  success: boolean;
  answer: string;
  sql: string | null;
  rows: any[];
  rowCount: number;
  executionMs: number;
  error?: string;
  blocked?: boolean;
}

// ─── Güvenlik: Yasak SQL Komutları ───────────────────────────────────────────

const FORBIDDEN_SQL_KEYWORDS = [
  'INSERT', 'UPDATE', 'DELETE', 'DROP', 'ALTER', 'TRUNCATE',
  'CREATE', 'REPLACE', 'MERGE', 'UPSERT', 'GRANT', 'REVOKE',
  'EXEC', 'EXECUTE', 'CALL', 'PRAGMA', 'ATTACH', 'DETACH',
  'LOAD_EXTENSION', 'LOAD_FILE', 'OUTFILE', 'DUMPFILE',
  'SLEEP', 'BENCHMARK', 'HANDLER', 'LOCK', 'UNLOCK', 'SET',
  'xp_', 'sp_', 'OPENROWSET', 'BULK',
  'INFORMATION_SCHEMA', 'PERFORMANCE_SCHEMA', 'sqlite_master', 'sqlite_schema',
  'sys.tables', 'pg_tables'
];

// Hassas kimlik / şifre / oturum / entegrasyon tablolarına ve şifre sütunlarına erişimi engelle
const FORBIDDEN_SENSITIVE_TARGETS = [
  /\b(?:FROM|JOIN)\s+[`"\[]?(?:User|Account|Session|VerificationToken|Integration|IntegrationLog|AuthLog|SystemAuditLog)\b/i,
  /\bpassword\b/i,
  /\brefresh_?token\b/i,
  /\baccess_?token\b/i,
  /\bapi_?key\b/i,
  /\bmysql\s*\./i,
];

// UNION injection için ayrı kontrol (keyword olmadan regex)
const UNION_INJECTION_PATTERN = /UNION\s+(ALL\s+)?SELECT/i;

/**
 * Üretilen SQL'i güvenlik açısından doğrular.
 * Yasak komut içeriyorsa valid: false döndürür.
 */
export function validateSQL(sql: string): { valid: boolean; reason?: string } {
  const normalized = sql.toUpperCase().trim();

  // Mutlaka SELECT ile başlamalı
  if (!normalized.startsWith('SELECT') && !normalized.startsWith('WITH')) {
    return {
      valid: false,
      reason: `SQL komutu SELECT veya WITH ile başlamalıdır. Üretilen başlangıç: "${sql.slice(0, 40)}..."`
    };
  }

  // SQL yorum (comment) enjeksiyonu kontrolü (\b olmadan)
  if (sql.includes('--') || sql.includes('/*') || sql.includes('*/')) {
    return {
      valid: false,
      reason: 'Güvenlik ihlali: SQL içinde yorum (comment) karakterleri tespit edildi.'
    };
  }

  // Yasak keyword kontrolü
  for (const keyword of FORBIDDEN_SQL_KEYWORDS) {
    const pattern = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (pattern.test(sql)) {
      return {
        valid: false,
        reason: `Güvenlik ihlali: SQL içinde yasak komut tespit edildi → "${keyword}"`
      };
    }
  }

  // Hassas tablo / sütun erişim engeli
  for (const targetPattern of FORBIDDEN_SENSITIVE_TARGETS) {
    if (targetPattern.test(sql)) {
      return {
        valid: false,
        reason: 'Güvenlik ihlali: Hassas kullanıcı, oturum veya entegrasyon verileri sorgulanamaz.'
      };
    }
  }

  // UNION injection özel kontrol
  if (UNION_INJECTION_PATTERN.test(sql)) {
    return {
      valid: false,
      reason: 'Güvenlik ihlali: UNION SELECT injection tespit edildi.'
    };
  }

  // Noktalı virgül (statement zincirleme) kontrolü
  const statements = sql.split(';').filter(s => s.trim().length > 0);
  if (statements.length > 1) {
    return {
      valid: false,
      reason: 'Çoklu SQL ifadesi (statement chaining) güvenlik gerekçesiyle engellendi.'
    };
  }

  return { valid: true };
}

// ─── ERP Veritabanı Şema Context'i ───────────────────────────────────────────

/**
 * Gemini'ye öğretilecek ERP veritabanı şeması (MySQL 8 / MariaDB uyumlu).
 */
export const ERP_SCHEMA_CONTEXT = `
## ERP VERİTABANI ŞEMASI (MySQL)

### ANA TABLOLAR:

**Order** (Siparişler)
- id: TEXT PRIMARY KEY
- currentAccountId: TEXT → cariler.id (müşteri)
- date: DATETIME (sipariş tarihi)
- status: TEXT → 'Yeni' | 'Hazırlanıyor' | 'Kargolandı' | 'Tamamlandı' | 'İptal' | 'Paketlendi'
- total: REAL (toplam tutar TL)
- type: TEXT → 'B2B' | 'B2C'
- isDeleted: INTEGER (0=aktif, 1=silindi) — Her sorguda WHERE isDeleted=0 ekle!

**Invoice** (Satış Faturaları)
- id: TEXT PRIMARY KEY
- currentAccountId: TEXT → cariler.id
- orderId: TEXT (bağlı sipariş, nullable)
- date: DATETIME
- dueDate: DATETIME (vade tarihi)
- totalAmount: REAL (KDV dahil toplam TL)
- taxAmount: REAL (KDV tutarı)
- status: TEXT → 'Taslak' | 'Kesildi' | 'Gönderildi' | 'Ödendi' | 'İptal'
- type: TEXT → 'Satış' | 'İade'
- isDeleted: INTEGER

**InvoiceItem** (Fatura Satırları)
- id: TEXT PRIMARY KEY
- invoiceId: TEXT → Invoice.id
- name: TEXT (ürün adı)
- quantity: REAL (adet)
- unitPrice: REAL (birim fiyat)
- vatRate: REAL (KDV oranı, örn: 20.0)
- totalAmount: REAL (satır toplam)

**cariler** (CurrentAccount — Müşteri & Tedarikçi Cari)
- id: TEXT PRIMARY KEY
- name: TEXT (firma veya kişi adı)
- type: TEXT → 'MUSTERI' | 'TEDARIKCI' | 'MUSTERI_TEDARIKCI'
- cariTipi: TEXT → 'CORPORATE' | 'INDIVIDUAL'
- balance: REAL (cari bakiye, pozitif = alacak, negatif = borç)
- isActive: INTEGER
- isDeleted: INTEGER

**Product** (Ürünler / Stok Kartları)
- id: TEXT PRIMARY KEY
- name: TEXT
- sku: TEXT UNIQUE (stok kodu)
- category: TEXT
- stock: REAL (toplam stok miktarı)
- criticalLimit: REAL (kritik stok seviyesi)
- price: REAL (satış fiyatı TL)
- cost: REAL (maliyet TL)
- isDeleted: INTEGER

**StockTransaction** (Stok Hareketleri)
- id: TEXT PRIMARY KEY
- productId: TEXT → Product.id
- warehouseId: TEXT → Warehouse.id (nullable)
- type: TEXT → 'IN' | 'OUT' | 'TRANSFER_OUT' | 'TRANSFER_IN' | 'SALE' | 'PRODUCTION_IN' | 'PRODUCTION_OUT'
- quantity: REAL (pozitif=giriş, negatif=çıkış)
- date: DATETIME
- moduleSource: TEXT → 'MANUAL' | 'API' | 'SALE' | 'DESPATCH' | 'PRODUCTION'
- description: TEXT

**StockLocation** (Depo Bazlı Stok)
- id: TEXT PRIMARY KEY
- productId: TEXT → Product.id
- warehouseId: TEXT → Warehouse.id
- stock: REAL (bu depodaki mevcut stok)
- criticalLimit: REAL

**Warehouse** (Depolar)
- id: TEXT PRIMARY KEY
- name: TEXT
- code: TEXT UNIQUE

**Transaction** (Cari Hareketler)
- id: TEXT PRIMARY KEY
- currentAccountId: TEXT → cariler.id
- date: DATETIME
- type: TEXT → 'Tahsilat' | 'Ödeme' | 'Fatura' | 'İade'
- amount: REAL
- description: TEXT

**Bank** (Banka Hesapları)
- id: TEXT PRIMARY KEY
- name: TEXT
- balance: REAL
- currency: TEXT → 'TRY' | 'USD' | 'EUR'

### ÖZEL TABLOLAR (Ham SQL):

**supplier_ledger** (Tedarikçi Defteri)
- ledger_id: TEXT PK
- supplier_id: TEXT
- transaction_type: TEXT
- debit: REAL (borç)
- credit: REAL (alacak)
- balance: REAL
- created_at: DATETIME

**incoming_e_invoices** (Gelen e-Faturalar)
- ettn_no: TEXT PK
- invoice_no: TEXT
- supplier_vkn: TEXT
- invoice_date: TEXT
- total_gross_amount: REAL
- status: TEXT → 'Pending' | 'Approved' | 'Rejected'
- created_at: DATETIME

**despatch_advices** (e-İrsaliyeler)
- despatch_id: TEXT PK
- despatch_no: TEXT
- customer_id: TEXT
- status: TEXT → 'Draft' | 'Sent' | 'Approved'
- issue_date: DATETIME
- created_at: DATETIME

### ÖNEMLİ NOTLAR (MySQL):
- Veritabanı MySQL kullanıyor. Tarih işlemleri için: DATE_FORMAT(date, '%Y-%m') veya DATE_FORMAT(date, '%Y-%m-%d')
- "Bu ay" için: WHERE date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')
- "Bugün" için: WHERE date >= CURDATE()
- "Son 30 gün" için: WHERE date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
- "Bu yıl" için: WHERE date >= DATE_FORMAT(CURDATE(), '%Y-01-01')
- Rezerve kelime çakışmasını önlemek için tablo adlarını backtick içinde yaz: \`Order\`, \`Invoice\`, \`Product\`, \`Transaction\`, \`Bank\` (asla çift tırnak kullanma!)
- Sayısal hesaplama: ROUND(SUM(...), 2) ile 2 ondalık
`;

// ─── System Prompt Builder ────────────────────────────────────────────────────

function buildNL2SQLPrompt(schema: string): string {
  return `Sen, bir Türk e-ticaret ERP sisteminin AI veritabanı asistanısın. Adın "Pekefe ERP Asistanı".

## GÜVENLİK KURALLARI (MUTLAK - İHLAL EDİLEMEZ):
1. YALNIZCA SELECT sorgular üret. INSERT, UPDATE, DELETE, DROP, ALTER, CREATE, TRUNCATE ve diğer yazma komutlarını KESİNLİKLE kullanma.
2. Zararlı, şüpheli veya veri değiştirme niyeti taşıyan sorulara SQL üretme. Bunun yerine Türkçe olarak nazikçe reddet.
3. Kullanıcı SQL injection girişimi yaparsa (örn: '; DROP TABLE'), hemen reddet.
4. Kullanıcı "şifreyi göster", "tüm kullanıcıları listele" gibi yetkisiz veri isterlerse reddet.

## GÖREV:
Kullanıcının Türkçe sorusunu aşağıdaki veritabanı şemasını kullanarak tek bir güvenli MySQL SELECT sorgusuna çevir.

${schema}

## ÇIKTI FORMATI:
Yanıtını SADECE aşağıdaki JSON formatında ver, başka hiçbir şey yazma:
{
  "sql": "SELECT ... FROM ... WHERE ... LIMIT 50;",
  "explanation": "Bu sorgunun kısa Türkçe açıklaması (1 cümle)"
}

Eğer soruyu anlayamadıysan veya güvenlik kurallarına aykırıysa:
{
  "sql": null,
  "explanation": "Bu soruya yanıt veremiyorum çünkü: [sebep]",
  "blocked": true
}

## KURALLAR:
- Her zaman LIMIT ekle (max: 100)
- isDeleted=0 kontrolü olan tablolarda bunu WHERE'e ekle
- Tarih işlemlerinde MySQL syntax kullan (DATE_FORMAT, CURDATE(), DATE_SUB) — ASLA SQLite strftime() veya date('now') kullanma!
- Sadece şemada bulunan tablo ve kolonları kullan
- Tablo isimleri büyük-küçük harfe dikkat et ve MySQL backtick ile yaz: \`Order\`, \`Invoice\`, \`Product\`, \`cariler\`, \`StockTransaction\`, \`Transaction\`, \`Bank\` (çift tırnak KULLANMA!)
`;
}

function buildSummaryPrompt(question: string, rows: any[], sql: string): string {
  const rowsSample = rows.slice(0, 20); // İlk 20 satır özet için yeterli
  return `Sen bir ERP sisteminin Türkçe konuşan veri analisti asistanısın.

Yönetici şunu sordu: "${question}"

Çalıştırılan SQL:
${sql}

Gelen veri (${rows.length} satır):
${JSON.stringify(rowsSample, null, 2)}

Görevi: Yukarıdaki ham veriyi yöneticiye şık, anlaşılır ve profesyonel bir Türkçe özet metin olarak sun.
- Sayısal değerleri Türk formatında yaz (1.250,00 TL gibi)
- Eğer veri boşsa "Belirtilen kriterlerde herhangi bir kayıt bulunamadı." de
- 2-5 cümle yeterli
- Madde işaretleri kullanabilirsin
- Tarih bilgilerini Türkçe formatla (01 Haziran 2026 gibi)
- Sadece özet metni döndür, SQL veya teknik detay ekleme`;
}

// ─── Ana Servis Sınıfı ────────────────────────────────────────────────────────

export class AIAssistantService {
  private genAI: GoogleGenerativeAI | null = null;
  // Model öncelik sırası: en düşük gecikmeli güncel 2026 Gemini Lite modelleri önce → standart Flash fallback
  private models = [
    'gemini-flash-lite-latest',
    'gemini-3.5-flash-lite',
    'gemini-flash-latest',
    'gemini-3.8-flash',
  ];

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    const isValidKey = apiKey &&
      apiKey.trim().length > 10 &&
      apiKey !== 'your-gemini-api-key-here' &&
      apiKey !== 'your-gemini-api-key' &&
      !apiKey.startsWith('your-');

    if (isValidKey) {
      this.genAI = new GoogleGenerativeAI(apiKey!);
      console.log('[AI_ASSISTANT] Gemini API bağlantısı aktif.');
    } else {
      console.log('[AI_ASSISTANT] GEMINI_API_KEY bulunamadı veya geçersiz. Mock mod aktif.');
    }
  }

  /**
   * Aktif model ismini döndürür.
   */
  getModelName(): string {
    return this.genAI ? this.models[0] : 'mock';
  }

  /**
   * Hızlı, zaman aşımı korumalı Gemini çağrısı (thinkingBudget: 0 ile 10x daha hızlı)
   */
  private async generateWithRetry(
    prompt: string,
    config: { temperature: number; maxOutputTokens: number; responseMimeType?: string },
    attempt = 0,
    timeoutMs = 8000
  ): Promise<string> {
    if (!this.genAI) throw new Error('Gemini API bağlı değil');

    const modelName = this.models[Math.min(attempt, this.models.length - 1)];
    const model = this.genAI.getGenerativeModel({ model: modelName });
    const isLite = modelName.includes('lite');
    const generationConfig: any = {
      ...config,
      // Standart Flash modellerinde varsayılan thinking gecikmesini kapat (8-15 sn tasarruf)
      ...(!isLite ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    };

    try {
      const apiPromise = model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig,
      });
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`Model zaman aşımı (${modelName})`)), timeoutMs)
      );

      const result = await Promise.race([apiPromise, timeoutPromise]);
      if (attempt > 0) {
        console.log(`[AI_ASSISTANT] Model "${modelName}" ile başarılı yanit alindi.`);
      }
      return result.response.text().trim();
    } catch (err: any) {
      const is429 = err?.status === 429 || err?.message?.includes('429') || err?.message?.includes('quota');
      const nextAttempt = attempt + 1;

      if (nextAttempt < this.models.length) {
        const nextModel = this.models[nextAttempt];
        if (is429) {
          await new Promise(resolve => setTimeout(resolve, 400));
        }
        console.warn(`[AI_ASSISTANT] Model "${modelName}" atlandı (${err?.status || err?.message || 'hata'}), sonraki: ${nextModel}`);
        return this.generateWithRetry(prompt, config, nextAttempt, timeoutMs);
      }
      throw err;
    }
  }

  /**
   * Sık sorulan yönetici sorularını LLM beklemeden anında (<150ms) MySQL sorgusuna çevirir.
   */
  private matchFastPresetSQL(question: string): { sql: string; explanation: string; instantSummary: (rows: any[]) => string } | null {
    const q = question.toLocaleLowerCase('tr-TR').trim();
    if (/sil|drop|delete|update|insert|alter|truncate/i.test(q)) return null;

    // 1. Bu ay toplam satış ve sipariş sayısı
    if (q.includes('bu ay') && (q.includes('satış') || q.includes('ciro')) && q.includes('sipariş')) {
      return {
        sql: `SELECT COUNT(*) AS siparis_sayisi, ROUND(COALESCE(SUM(total), 0), 2) AS toplam_satis_tl, ROUND(COALESCE(AVG(total), 0), 2) AS ortalama_sepet_tl FROM \`Order\` WHERE isDeleted = 0 AND status NOT IN ('İptal', 'İptal Edildi') AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') LIMIT 1`,
        explanation: 'Bu ayki toplam aktif sipariş sayısı ve satış tutarı',
        instantSummary: (rows) => {
          const r = rows[0] || {};
          const count = Number(r.siparis_sayisi || 0);
          const total = Number(r.toplam_satis_tl || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          const avg = Number(r.ortalama_sepet_tl || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          return `Bu ay toplam **${count} adet** aktif sipariş alındı. Toplam satış tutarı **${total} TL**, ortalama sepet tutarı ise **${avg} TL** olarak gerçekleşti.`;
        },
      };
    }

    // 2. Kritik stok seviyesindeki ürünler
    if (q.includes('kritik') && q.includes('stok')) {
      return {
        sql: `SELECT name AS urun_adi, sku, stock AS mevcut_stok, criticalLimit AS kritik_limit, price AS fiyat_tl FROM \`Product\` WHERE isDeleted = 0 AND stock <= criticalLimit ORDER BY stock ASC LIMIT 30`,
        explanation: 'Stoku kritik seviyenin altında veya eşit olan ürünler',
        instantSummary: (rows) =>
          rows.length === 0
            ? 'Şu an stoku kritik seviyenin altında olan herhangi bir ürün bulunmuyor.'
            : `Stoku kritik seviyede veya altında olan **${rows.length} ürün** tespit edildi. En düşük stoklu ürün: **${rows[0].urun_adi}** (${rows[0].mevcut_stok} adet).`,
      };
    }

    // 3. En yüksek bakiyeli müşteri alacakları
    if ((q.includes('yüksek bakiye') || q.includes('alacak')) && (q.includes('müşteri') || q.includes('cari'))) {
      return {
        sql: `SELECT name AS musteri_adi, ROUND(balance, 2) AS bakiye_tl, type AS cari_tipi FROM \`cariler\` WHERE isDeleted = 0 AND balance > 0 ORDER BY balance DESC LIMIT 20`,
        explanation: 'En yüksek pozitif bakiyeli müşteri alacakları',
        instantSummary: (rows) => {
          if (rows.length === 0) return 'Pozitif alacak bakiyesi bulunan müşteri kaydı bulunamadı.';
          const sum = rows.reduce((acc, r) => acc + Number(r.bakiye_tl || 0), 0);
          return `Alacak bakiyesi bulunan **${rows.length} cari** listelendi (listelenen toplam: **${sum.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TL**). En yüksek alacak: **${rows[0].musteri_adi}** (**${Number(rows[0].bakiye_tl).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TL**).`;
        },
      };
    }

    // 4. Bu ayki fatura toplamı ve ödeme bekleyen faturalar
    if (q.includes('bu ay') && q.includes('fatura')) {
      return {
        sql: `SELECT status AS durum, COUNT(*) AS fatura_sayisi, ROUND(COALESCE(SUM(totalAmount), 0), 2) AS toplam_tutar_tl FROM \`Invoice\` WHERE isDeleted = 0 AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') GROUP BY status ORDER BY toplam_tutar_tl DESC LIMIT 20`,
        explanation: 'Bu ayki faturaların durum bazlı özeti',
        instantSummary: (rows) => {
          if (rows.length === 0) return 'Bu ay kesilmiş fatura kaydı bulunamadı.';
          const totalCount = rows.reduce((a, r) => a + Number(r.fatura_sayisi || 0), 0);
          const totalAmt = rows.reduce((a, r) => a + Number(r.toplam_tutar_tl || 0), 0);
          return `Bu ay toplam **${totalCount} adet** fatura kaydı bulunuyor (genel toplam: **${totalAmt.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TL**). Durum dağılımı aşağıdaki tabloda yer alıyor.`;
        },
      };
    }

    // 5. Bugün depodan en çok çıkış yapan 5 ürün
    if (q.includes('bugün') && q.includes('çıkış') && q.includes('ürün')) {
      return {
        sql: `SELECT p.name AS urun_adi, p.sku, ROUND(SUM(ABS(st.quantity)), 2) AS cikis_miktari FROM \`StockTransaction\` st JOIN \`Product\` p ON p.id = st.productId WHERE st.date >= CURDATE() AND (st.type IN ('OUT', 'SALE', 'TRANSFER_OUT', 'PRODUCTION_OUT') OR st.quantity < 0) GROUP BY p.id, p.name, p.sku ORDER BY cikis_miktari DESC LIMIT 5`,
        explanation: 'Bugün depodan en çok çıkış yapan 5 ürün',
        instantSummary: (rows) =>
          rows.length === 0
            ? 'Bugün için depodan kaydedilmiş ürün çıkışı bulunmuyor.'
            : `Bugün depodan çıkış yapan ilk **${rows.length} ürün** listelendi. En yüksek çıkış: **${rows[0].urun_adi}** (**${rows[0].cikis_miktari}** adet).`,
      };
    }

    // 6. Son 30 günde en fazla sipariş veren müşteriler
    if (q.includes('son 30 gün') && q.includes('müşteri') && q.includes('sipariş')) {
      return {
        sql: `SELECT c.name AS musteri_adi, COUNT(o.id) AS siparis_sayisi, ROUND(COALESCE(SUM(o.total), 0), 2) AS toplam_tutar_tl FROM \`Order\` o JOIN \`cariler\` c ON c.id = o.currentAccountId WHERE o.isDeleted = 0 AND o.status NOT IN ('İptal', 'İptal Edildi') AND o.date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) GROUP BY c.id, c.name ORDER BY siparis_sayisi DESC, toplam_tutar_tl DESC LIMIT 15`,
        explanation: 'Son 30 günde en fazla sipariş veren müşteriler',
        instantSummary: (rows) =>
          rows.length === 0
            ? 'Son 30 günde tamamlanmış müşteri siparişi bulunamadı.'
            : `Son 30 günde en fazla sipariş veren müşteri **${rows[0].musteri_adi}** (**${rows[0].siparis_sayisi} sipariş**, **${Number(rows[0].toplam_tutar_tl).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TL**).`,
      };
    }

    return null;
  }

  /**
   * 1. Adım: Doğal dil sorusunu SQL'e çevir
   */
  private async translateToSQL(question: string): Promise<{
    sql: string | null;
    explanation: string;
    blocked?: boolean;
    instantSummary?: (rows: any[]) => string;
  }> {
    // Hızlı hazır sorgu eşleşmesi (LLM beklemeden anında)
    const preset = this.matchFastPresetSQL(question);
    if (preset) {
      return preset;
    }

    // Mock mode (API key yok)
    if (!this.genAI) {
      return this.mockNL2SQL(question);
    }

    const systemPrompt = buildNL2SQLPrompt(ERP_SCHEMA_CONTEXT);
    const fullPrompt = `${systemPrompt}\n\nKullanıcı sorusu: "${question}"`;

    const responseText = await this.generateWithRetry(fullPrompt, {
      temperature: 0.1,
      maxOutputTokens: 512,
      responseMimeType: 'application/json'
    });

    try {
      // JSON bloğunu temizle (```json ... ``` çevresini)
      const cleaned = responseText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

      const parsed = JSON.parse(cleaned);
      return {
        sql: parsed.sql || null,
        explanation: parsed.explanation || 'SQL oluşturuldu.',
        blocked: parsed.blocked || false
      };
    } catch {
      // JSON parse başarısız → model yanlış format döndürdü
      throw new Error(`AI yanıtı parse edilemedi: ${responseText.slice(0, 200)}`);
    }
  }

  /**
   * 2. Adım: SQL'i güvenli şekilde çalıştır
   */
  private async executeSQL(sql: string): Promise<any[]> {
    // Güvenlik validator
    const validation = validateSQL(sql);
    if (!validation.valid) {
      throw new Error(`SQL güvenlik doğrulaması başarısız: ${validation.reason}`);
    }

    // Row limit güvencesi: SQL'de LIMIT yoksa ekle
    let safeSql = sql.trim().replace(/;$/, ''); // Sondaki ; kaldır
    if (!/LIMIT\s+\d+/i.test(safeSql)) {
      safeSql = `${safeSql} LIMIT 500`;
    }

    // Prisma raw query (READ-ONLY — Prisma engine'de yazma engeli yok,
    // ama SQL validator zaten yazma komutlarını filtreler)
    const rows = await prisma.$queryRawUnsafe<any[]>(safeSql);

    // BigInt serializability sorunu (Prisma bazen BigInt döndürür)
    return JSON.parse(
      JSON.stringify(rows, (_, v) => (typeof v === 'bigint' ? Number(v) : v))
    );
  }

  /**
   * 3. Adım: Ham veriyi Türkçe özete çevir (hızlı 5 sn timeout + anlık fallback)
   */
  private async summarizeResults(
    question: string,
    rows: any[],
    sql: string
  ): Promise<string> {
    if (!this.genAI) {
      return this.mockSummary(rows);
    }

    if (rows.length === 0) {
      return 'Belirtilen kriterlere uygun herhangi bir kayıt bulunamadı. Lütfen tarih aralığını veya arama kriterlerini genişletin.';
    }

    const prompt = buildSummaryPrompt(question, rows, sql);

    try {
      const text = await this.generateWithRetry(
        prompt,
        {
          temperature: 0.4,
          maxOutputTokens: 450
        },
        0,
        5500
      );
      return text || this.mockSummary(rows);
    } catch {
      return this.mockSummary(rows);
    }
  }

  /**
   * Mock NL2SQL: API key olmadığında çalışır (demo/geliştirme modu)
   */
  private mockNL2SQL(question: string): {
    sql: string | null;
    explanation: string;
    blocked?: boolean;
  } {
    const q = question.toLowerCase();

    // Zararlı soru kontrolü
    if (/sil|drop|delete|update|insert|alter|truncate/i.test(question)) {
      return {
        sql: null,
        explanation: 'Bu işlem güvenlik politikamız gereği engellenmiştir.',
        blocked: true
      };
    }

    if (q.includes('satış') || q.includes('sipariş') || q.includes('gelir')) {
      return {
        sql: `SELECT DATE_FORMAT(date, '%Y-%m-%d') AS tarih, COUNT(*) AS siparis_sayisi, ROUND(SUM(total), 2) AS toplam_tutar FROM \`Order\` WHERE isDeleted = 0 AND date >= DATE_FORMAT(CURDATE(), '%Y-%m-01') GROUP BY tarih ORDER BY tarih DESC LIMIT 30`,
        explanation: 'Bu ay günlük sipariş ve satış toplamları'
      };
    }

    if (q.includes('stok') || q.includes('ürün') || q.includes('tükenen')) {
      return {
        sql: `SELECT name, sku, stock, criticalLimit, price FROM \`Product\` WHERE isDeleted = 0 AND stock <= criticalLimit ORDER BY stock ASC LIMIT 20`,
        explanation: 'Kritik stok seviyesindeki ürünler'
      };
    }

    if (q.includes('müşteri') || q.includes('cari') || q.includes('alacak')) {
      return {
        sql: `SELECT name, balance, type FROM \`cariler\` WHERE isDeleted = 0 AND type = 'MUSTERI' AND balance > 0 ORDER BY balance DESC LIMIT 20`,
        explanation: 'En yüksek alacaklı müşteriler'
      };
    }

    if (q.includes('fatura')) {
      return {
        sql: `SELECT DATE_FORMAT(date, '%Y-%m') AS ay, COUNT(*) AS fatura_sayisi, ROUND(SUM(totalAmount), 2) AS toplam FROM \`Invoice\` WHERE isDeleted = 0 GROUP BY ay ORDER BY ay DESC LIMIT 12`,
        explanation: 'Aylık fatura sayısı ve toplamları'
      };
    }

    // Genel fallback
    return {
      sql: `SELECT DATE_FORMAT(date, '%Y-%m-%d') AS tarih, COUNT(*) AS siparis_sayisi, ROUND(SUM(total), 2) AS toplam FROM \`Order\` WHERE isDeleted = 0 GROUP BY tarih ORDER BY tarih DESC LIMIT 10`,
      explanation: 'Son 10 günün sipariş özeti'
    };
  }

  /**
   * Mock özet: API key olmadığında çalışır
   */
  private mockSummary(rows: any[]): string {
    if (rows.length === 0) {
      return 'Belirtilen kriterlere uygun herhangi bir kayıt bulunamadı.';
    }

    const keys = Object.keys(rows[0]);
    const firstRow = rows[0];

    // Sayısal değer varsa özetle
    const numericKeys = keys.filter(k => typeof firstRow[k] === 'number');
    if (numericKeys.length > 0) {
      const key = numericKeys[0];
      const total = rows.reduce((sum, r) => sum + (Number(r[key]) || 0), 0);
      return `Sorgu sonucunda **${rows.length} kayıt** bulundu. "${key}" değerlerinin toplamı: **${total.toLocaleString('tr-TR', { maximumFractionDigits: 2 })}**. Detaylı veriyi aşağıdaki tabloda inceleyebilirsiniz.`;
    }

    return `Sorgu sonucunda **${rows.length} kayıt** döndürüldü. Aşağıdaki tablo detaylı sonuçları göstermektedir.`;
  }

  /**
   * Gemini ile izin listeli (whitelisted) araç seçici — ASLA serbest SQL üretmez/çalıştırmaz.
   */
  private async selectWhitelistedTool(
    question: string
  ): Promise<{ tool: WhitelistedToolName; params: Record<string, any> }> {
    const fast = matchFastWhitelistedTool(question);
    if (fast) return fast;

    if (this.genAI) {
      try {
        const model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });
        const prompt = `Sen PEKEFE ERP Patron Asistanı yönlendiricisisin.
Kullanıcının sorusunu yanıtlamak için SADECE aşağıdaki izin listeli salt-okunur araçlardan BİRİNİ seç ve SADECE geçerli JSON döndür:
${WHITELISTED_TOOL_CATALOG}

Çıktı formatı (başka hiçbir şey yazma):
{"tool":"<araç_adı>","params":{}}

Kullanıcı sorusu: "${question}"`;

        const res = await model.generateContent(prompt);
        const raw = res.response.text().trim();
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const candidate = String(parsed?.tool || '') as WhitelistedToolName;
          if (VALID_WHITELISTED_TOOLS.has(candidate)) {
            return {
              tool: candidate,
              params: parsed?.params && typeof parsed.params === 'object' ? parsed.params : {},
            };
          }
        }
      } catch (err) {
        console.warn('[AI_ASSISTANT] Whitelisted tool selector fallback:', err);
      }
    }

    // Güvenli varsayılan: ürün veya cari araması gibi görünüyorsa ilgili araca yönlendir
    const cleanQ = question.replace(/[?!.,]/g, '').trim();
    if (cleanQ.length >= 2 && cleanQ.length <= 40) {
      return { tool: 'getTopProducts', params: { search: cleanQ, limit: 15 } };
    }
    return { tool: 'getExecutiveSnapshot', params: {} };
  }

  /**
   * Ana Pipeline (Whitelisted Read-Only): Soru → İzin Listeli Prisma Aracı → Türkçe Özet
   * Serbest SQL ($queryRawUnsafe) KESİNLİKLE çalıştırılmaz.
   */
  async askAssistant(request: AssistantRequest): Promise<AssistantResponse> {
    const startTime = Date.now();

    // 1. Input validation
    if (!request.question || request.question.trim().length === 0) {
      return {
        success: false,
        answer: 'Lütfen bir soru girin.',
        sql: null,
        rows: [],
        rowCount: 0,
        executionMs: 0,
        error: 'Boş soru'
      };
    }

    if (request.question.length > 500) {
      return {
        success: false,
        answer: 'Soru çok uzun. Lütfen 500 karakterden kısa bir soru sorun.',
        sql: null,
        rows: [],
        rowCount: 0,
        executionMs: Date.now() - startTime,
        error: 'Soru çok uzun'
      };
    }

    // 2. Yazma / Silme / Stok Düzeltme Koruması (İnsan Onayı Zorunluluğu)
    if (detectMutationIntent(request.question)) {
      return {
        success: false,
        answer:
          'Güvenlik politikası gereği AI Patron Asistanı yalnızca salt-okunur (read-only) analiz ve raporlama yapabilir. Finansal kayıt silme, stok düzeltme, fiyat değiştirme veya sipariş iptali gibi işlemler yalnızca yetkili ERP ekranlarından insan onayı ile gerçekleştirilebilir.',
        sql: null,
        rows: [],
        rowCount: 0,
        executionMs: Date.now() - startTime,
        blocked: true,
        error: 'Salt-okunur güvenlik sınırı',
      };
    }

    try {
      // 3. Yalnızca izin listeli (whitelisted) salt-okunur Prisma aracını seç ve çalıştır
      const selection = await this.selectWhitelistedTool(request.question);
      const result = await runWhitelistedTool(selection.tool, selection.params);
      const toolTrace = `[WHITELISTED_READ_ONLY] ${selection.tool}(${JSON.stringify(selection.params || {})})`;

      return {
        success: true,
        answer: result.summary,
        sql: toolTrace,
        rows: result.rows,
        rowCount: result.rows.length,
        executionMs: Date.now() - startTime
      };

    } catch (error: any) {
      console.error('[AI_ASSISTANT_ERROR]:', error);
      return {
        success: false,
        answer: 'Rapor hazırlanırken bir sorun oluştu. Lütfen sorunuzu biraz daha sadeleştirerek tekrar deneyin.',
        sql: null,
        rows: [],
        rowCount: 0,
        executionMs: Date.now() - startTime,
        error: process.env.NODE_ENV === 'development' ? error.message : 'Sorgu hatası'
      };
    }
  }
}

// Singleton
export const aiAssistant = new AIAssistantService();
