import fs from 'fs';
import path from 'path';
import { prisma, withTimeout } from '@/lib/prisma';

/**
 * PEKEFE BRAND BRAIN — Kalıcı Marka Hafızası & Seçici Bilgi Getirme (Selective Retrieval) Motoru
 *
 * Tüm marka dokümanlarını her AI isteğinde körü körüne yüklemek yerine,
 * ilgili dokümanları dosya sisteminden (docs/brand/*.md) mtime tabanlı dinamik önbellekle okur
 * ve yalnızca o görev/ürün/platform için gereken bağlamı döndürür.
 */

export type BrandDocKey =
  | 'dna'
  | 'brandBook'
  | 'writingRules'
  | 'productTruth'
  | 'visualRules'
  | 'platformGuidelines'
  | 'guardrails'
  | 'customerInsights'
  | 'targetAudience'
  | 'marketingStrategy'
  | 'changelog';

export const BRAND_DOC_FILES: Record<BrandDocKey, { filename: string; title: string; relativePath: string }> = {
  dna: {
    filename: 'PEKEFE_BRAND_DNA.md',
    title: 'PEKEFE Brand DNA (Marka Anayasası)',
    relativePath: 'docs/brand/PEKEFE_BRAND_DNA.md',
  },
  brandBook: {
    filename: 'SOCIAL_MEDIA_BRAND_BOOK.md',
    title: 'PEKEFE Social Media Brand Book',
    relativePath: 'docs/brand/SOCIAL_MEDIA_BRAND_BOOK.md',
  },
  writingRules: {
    filename: 'CONTENT_WRITING_RULES.md',
    title: 'PEKEFE Content Writing Rules (Metin Anayasası)',
    relativePath: 'docs/brand/CONTENT_WRITING_RULES.md',
  },
  productTruth: {
    filename: 'PRODUCT_TRUTH_DATABASE.md',
    title: 'PEKEFE Product Truth Database',
    relativePath: 'docs/brand/PRODUCT_TRUTH_DATABASE.md',
  },
  visualRules: {
    filename: 'VISUAL_DESIGN_RULES.md',
    title: 'PEKEFE Visual Design Rules',
    relativePath: 'docs/brand/VISUAL_DESIGN_RULES.md',
  },
  platformGuidelines: {
    filename: 'PLATFORM_GUIDELINES.md',
    title: 'PEKEFE Platform Guidelines',
    relativePath: 'docs/brand/PLATFORM_GUIDELINES.md',
  },
  guardrails: {
    filename: 'AI_CONTENT_GUARDRAILS.md',
    title: 'PEKEFE AI Content Guardrails',
    relativePath: 'docs/brand/AI_CONTENT_GUARDRAILS.md',
  },
  customerInsights: {
    filename: 'CUSTOMER_INSIGHTS.md',
    title: 'PEKEFE Customer Insights (İtirazlar & SSS)',
    relativePath: 'docs/brand/CUSTOMER_INSIGHTS.md',
  },
  targetAudience: {
    filename: 'TARGET_AUDIENCE_PERSONAS.md',
    title: 'PEKEFE Target Audience Personas (Hedef Kitle)',
    relativePath: 'docs/brand/TARGET_AUDIENCE_PERSONAS.md',
  },
  marketingStrategy: {
    filename: 'MARKETING_STRATEGY_KPI.md',
    title: 'PEKEFE Marketing Strategy & KPI',
    relativePath: 'docs/brand/MARKETING_STRATEGY_KPI.md',
  },
  changelog: {
    filename: 'BRAND_CHANGELOG.md',
    title: 'PEKEFE Brand Changelog',
    relativePath: 'docs/brand/BRAND_CHANGELOG.md',
  },
};

export const PEKEFE_VISUAL_PALETTE = {
  chestnutBrown: '#493326', // Kestane Kahvesi (Ana koyu / başlık)
  sunAmber: '#C58B32',      // Güneş Kehribarı (Kontrollü vurgu)
  linenCream: '#F2EBDD',    // Keten Kremi (Ana açık yüzey)
  deepAnthracite: '#292A28',// Koyu Antrasit (Gövde metin / kontrast)
  earthSand: '#B69A76',     // Toprak (İkincil yüzey / çerçeve)
  forestAccent: '#234232',  // Opsiyonel yardımcı orman yeşili
} as const;

export const PEKEFE_TYPOGRAPHY = {
  displayPrimary: 'Playfair Display',
  displaySecondary: 'Cormorant Garamond',
  bodyPrimary: 'Inter',
  bodySecondary: 'Manrope',
  turkishSupportRequired: true,
} as const;

export const PEKEFE_BRAND_IDENTITY = {
  name: 'PEKEFE Geleneksel Ürünler',
  website: 'https://www.pekefe.com',
  foundedYear: 2014,
  origin: 'İspir / Erzurum (Çoruh Vadisi)',
  primarySlogan: "İspir'den Gelen Gelenek.",
  alternativeSlogan: 'Bir Coğrafyanın Hikâyesi. Bir Geleneğin Mirası. Bir Lezzetin Yolculuğu.',
  youtubeHandle: '@pekefeispir',
  instagramHandle: '@pekefe.ispir',
} as const;

export const HARD_FORBIDDEN_PATTERNS: Array<{ id: string; label: string; regex: RegExp }> = [
  { id: 'price-tl', label: 'Fiyat / TL / ₺ ifadesi', regex: /(?:₺\s*\d[\d.,]*|\b\d[\d.,]*\s*(?:TL|₺)\b)/i },
  { id: 'wood-fire', label: 'Doğrulanmamış odun ateşi / meşe odunu', regex: /(odun\s*ateş|meşe\s*odun|dumanlı\s*ocak)/i },
  { id: 'copper-cauldron', label: 'Doğrulanmamış bakır kazan kaynatma', regex: /(bakır\s*kazan|kazanda\s*kaynat)/i },
  { id: 'bee-smoker', label: 'Eski şablon arı körüğü kalıntısı', regex: /(arı\s*körüğ|arı\s*kovan|petek\s*mum)/i },
  { id: 'vacuum-low-heat', label: 'Doğrulanmamış vakumlu düşük ısı iddiası', regex: /vakumlu\s*düşük\s*ısı/i },
  {
    id: 'medical-claim',
    label: 'Kanıtsız sağlık / hastalık tedavisi beyanı',
    regex: /(şifa(?:lı|s[ıi]|dır)?|tedavi\s*eder|iyileştirir|kansızlığa\s*iyi\s*gelir|anemi\s*tedavi|ülsere\s*iyi\s*gelir|hastalık\s*önler|ilaç\s*gibi)/i,
  },
  { id: 'unlisted-vinegar', label: 'Canlı katalogda olmayan dut sirkesi', regex: /dut\s*sirke/i },
];

interface DocCacheEntry {
  mtimeMs: number;
  content: string;
}

const docCache = new Map<string, DocCacheEntry>();

function resolveBrandDocPath(key: BrandDocKey): string {
  return path.join(process.cwd(), 'docs', 'brand', BRAND_DOC_FILES[key].filename);
}

/**
 * Tek bir marka dokümanını diskten mtime-duyarlı önbellekle okur.
 * Doküman güncellendiğinde yeni kurallar otomatik olarak bir sonraki çağrıda yüklenir.
 */
export function loadBrandDocument(key: BrandDocKey): {
  key: BrandDocKey;
  title: string;
  relativePath: string;
  exists: boolean;
  updatedAt: string | null;
  content: string;
} {
  const meta = BRAND_DOC_FILES[key];
  const absPath = resolveBrandDocPath(key);

  try {
    if (!fs.existsSync(absPath)) {
      return { key, title: meta.title, relativePath: meta.relativePath, exists: false, updatedAt: null, content: '' };
    }
    const stat = fs.statSync(absPath);
    const cached = docCache.get(absPath);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      return {
        key,
        title: meta.title,
        relativePath: meta.relativePath,
        exists: true,
        updatedAt: new Date(stat.mtimeMs).toISOString(),
        content: cached.content,
      };
    }
    const content = fs.readFileSync(absPath, 'utf-8');
    docCache.set(absPath, { mtimeMs: stat.mtimeMs, content });
    return {
      key,
      title: meta.title,
      relativePath: meta.relativePath,
      exists: true,
      updatedAt: new Date(stat.mtimeMs).toISOString(),
      content,
    };
  } catch {
    return { key, title: meta.title, relativePath: meta.relativePath, exists: false, updatedAt: null, content: '' };
  }
}

/**
 * Tüm Brand Brain dokümanlarının özet listesini (Admin Brand Brain ekranı için) döndürür.
 */
export function listAllBrandDocuments() {
  return (Object.keys(BRAND_DOC_FILES) as BrandDocKey[]).map((key) => {
    const doc = loadBrandDocument(key);
    return {
      key: doc.key,
      title: doc.title,
      relativePath: doc.relativePath,
      exists: doc.exists,
      updatedAt: doc.updatedAt,
      charCount: doc.content.length,
      preview: doc.content.slice(0, 260).trim(),
    };
  });
}

/**
 * Markdown içinden belirli bir ürün grubuna veya platforma ait bölümü seçici olarak çeker.
 */
function extractMarkdownSection(markdown: string, matcher: RegExp, maxChars = 1400): string {
  if (!markdown) return '';
  const sections = markdown.split(/\n(?=##\s)/);
  const matched = sections.find((sec) => matcher.test(sec.split('\n')[0] || ''));
  return (matched || '').trim().slice(0, maxChars);
}

function extractSubSection(markdown: string, matcher: RegExp, maxChars = 1100): string {
  if (!markdown) return '';
  const sections = markdown.split(/\n(?=###?\s)/);
  const matched = sections.find((sec) => matcher.test(sec.split('\n')[0] || ''));
  return (matched || '').trim().slice(0, maxChars);
}

/**
 * Görev bağlamına göre (ürün adı, içerik stratejisi, hedef platformlar, görsel/metin modu)
 * YALNIZCA ilgili marka kurallarını toplayıp kompakt bir AI bilgi bağlamı oluşturur.
 */
export function retrieveBrandContext(params: {
  taskType: 'copy' | 'visual' | 'audit';
  productName?: string;
  productCategory?: string;
  platforms?: string[];
  targetAudience?: string;
}): {
  palette: typeof PEKEFE_VISUAL_PALETTE;
  typography: typeof PEKEFE_TYPOGRAPHY;
  identity: typeof PEKEFE_BRAND_IDENTITY;
  contextBlock: string;
  sourcesUsed: BrandDocKey[];
} {
  const sourcesUsed: BrandDocKey[] = ['dna', 'guardrails'];
  const chunks: string[] = [];

  const dna = loadBrandDocument('dna').content;
  const guardrails = loadBrandDocument('guardrails').content;

  chunks.push(`[MARKA ANAYASASI ÖZETİ]\n${dna.slice(0, 950)}`);
  chunks.push(`[AI GUARDRAILS — KESİN YASAKLAR]\n${guardrails.slice(0, 1200)}`);

  if (params.taskType === 'copy' || params.taskType === 'audit') {
    sourcesUsed.push('writingRules', 'customerInsights', 'targetAudience', 'marketingStrategy');
    const writing = loadBrandDocument('writingRules').content;
    const insights = loadBrandDocument('customerInsights').content;
    const audienceDoc = loadBrandDocument('targetAudience').content;
    const strategyDoc = loadBrandDocument('marketingStrategy').content;

    chunks.push(`[METİN ANAYASASI]\n${writing.slice(0, 1100)}`);

    const probe = `${params.productName || ''} ${params.productCategory || ''}`.toLocaleLowerCase('tr-TR');
    let insightMatcher: RegExp = /kargo,\s*paketleme/i;
    if (/pekmez/i.test(probe)) insightMatcher = /dut\s*gün\s*pekmezi/i;
    else if (/(pestil|köme|kome|muska|sarma)/i.test(probe)) insightMatcher = /yaprak\s*dut\s*pestili/i;
    else if (/fasulye/i.test(probe)) insightMatcher = /şeker\s*fasulyesi/i;
    else if (/(horis|hores|kaymak|peynir)/i.test(probe)) insightMatcher = /horis.*kaymak/i;

    const matchedInsight = extractSubSection(insights, insightMatcher, 1000);
    const generalInsight = extractSubSection(insights, /kargo,\s*paketleme/i, 450);
    if (matchedInsight || insights) {
      chunks.push(
        `[MÜŞTERİ İÇGÖRÜLERİ & İTİRAZ ÇÖZÜMLERİ]\n${matchedInsight || insights.slice(0, 950)}${
          generalInsight && matchedInsight !== generalInsight ? `\n\n${generalInsight}` : ''
        }`
      );
    }

    const audProbe = String(params.targetAudience || '').toLocaleLowerCase('tr-TR');
    let audMatcher: RegExp = /segment\s*a/i;
    if (/(b2b|toptan|şarküteri|otel|restoran|bayi|kurumsal)/i.test(audProbe)) audMatcher = /segment\s*d/i;
    else if (/(hediye|gurme|misafir|özel\s*gün)/i.test(audProbe)) audMatcher = /segment\s*b/i;
    else if (/(memleket|erzurum|ispir|yöresel)/i.test(audProbe)) audMatcher = /segment\s*c/i;
    const matchedAudience = extractMarkdownSection(audienceDoc, audMatcher, 850);
    if (matchedAudience || audienceDoc) {
      chunks.push(`[HEDEF KİTLE PERSONASI]\n${matchedAudience || audienceDoc.slice(0, 850)}`);
    }

    const funnelSection = extractMarkdownSection(strategyDoc, /yorum\s*tetiklemeli/i, 850);
    if (funnelSection || strategyDoc) {
      chunks.push(`[PAZARLAMA STRATEJİSİ & YORUM HUNİSİ]\n${funnelSection || strategyDoc.slice(0, 850)}`);
    }
  }

  if (params.taskType === 'visual' || params.taskType === 'audit') {
    sourcesUsed.push('brandBook', 'visualRules');
    const visual = loadBrandDocument('visualRules').content;
    chunks.push(
      `[GÖRSEL KİMLİK PALETİ]\nKestane Kahvesi ${PEKEFE_VISUAL_PALETTE.chestnutBrown}, Güneş Kehribarı ${PEKEFE_VISUAL_PALETTE.sunAmber}, Keten Kremi ${PEKEFE_VISUAL_PALETTE.linenCream}, Koyu Antrasit ${PEKEFE_VISUAL_PALETTE.deepAnthracite}, Toprak ${PEKEFE_VISUAL_PALETTE.earthSand}. Tipografi: ${PEKEFE_TYPOGRAPHY.displayPrimary} + ${PEKEFE_TYPOGRAPHY.bodySecondary}.`
    );
    chunks.push(`[VISUAL TRUTH KURALLARI]\n${visual.slice(0, 1000)}`);
  }

  if (params.productName || params.productCategory) {
    sourcesUsed.push('productTruth');
    const truthDoc = loadBrandDocument('productTruth').content;
    const probe = `${params.productName || ''} ${params.productCategory || ''}`.toLocaleLowerCase('tr-TR');
    let sectionMatcher: RegExp | null = null;
    if (/(horis|hores|peynir\s*helva)/i.test(probe)) sectionMatcher = /horis|peynir\s*helvası/i;
    else if (/fasulye/i.test(probe)) sectionMatcher = /şeker\s*fasulyesi/i;
    else if (/kuru\s*kaymak|kaymak/i.test(probe)) sectionMatcher = /kuru\s*kaymak/i;
    else if (/reyhan/i.test(probe)) sectionMatcher = /dağ\s*reyhanı/i;
    else if (/aşma|asma/i.test(probe)) sectionMatcher = /aşma/i;
    else if (/ceviz\b/i.test(probe) && !/(pestil|köme|kome)/i.test(probe)) sectionMatcher = /ispir\s*cevizi/i;
    else if (/dut\s*kurusu|kuru\s*dut/i.test(probe)) sectionMatcher = /dut\s*kurusu/i;
    else if (/köme|kome|sucuk/i.test(probe)) sectionMatcher = /dut\s*kömesi/i;
    else if (/pestil/i.test(probe)) sectionMatcher = /(cevizli|sarma|muska|hindistan)/i.test(probe) ? /cevizli\s*dut\s*pestili/i : /sade\s*dut\s*pestili/i;
    else if (/karadut/i.test(probe)) sectionMatcher = /karadut\s*pekmezi/i;
    else if (/gün\s*pekmez|gun\s*pekmez/i.test(probe)) sectionMatcher = /dut\s*gün\s*pekmezi/i;
    else if (/pekmez/i.test(probe)) sectionMatcher = /dut\s*pekmezi/i;

    if (sectionMatcher) {
      const matchedSection = extractMarkdownSection(truthDoc, sectionMatcher, 1200);
      if (matchedSection) {
        chunks.push(`[ÜRÜN DOĞRULUK KARTI — PRODUCT TRUTH]\n${matchedSection}`);
      }
    }
  }

  if (params.platforms && params.platforms.length > 0) {
    sourcesUsed.push('platformGuidelines');
    const platDoc = loadBrandDocument('platformGuidelines').content;
    chunks.push(`[PLATFORM KURALLARI (${params.platforms.join(', ')})]\n${platDoc.slice(0, 950)}`);
  }

  return {
    palette: PEKEFE_VISUAL_PALETTE,
    typography: PEKEFE_TYPOGRAPHY,
    identity: PEKEFE_BRAND_IDENTITY,
    contextBlock: chunks.join('\n\n'),
    sourcesUsed: Array.from(new Set(sourcesUsed)),
  };
}

/**
 * Hızlı marka kuralı ihlal tarayıcısı (Phase 2 çekirdek yardımcısı; Phase 4'te genişletilecek).
 */
export function scanTextForBrandViolations(text: string): Array<{ id: string; label: string }> {
  const input = String(text || '');
  const violations: Array<{ id: string; label: string }> = [];
  for (const rule of HARD_FORBIDDEN_PATTERNS) {
    if (rule.regex.test(input)) {
      violations.push({ id: rule.id, label: rule.label });
    }
  }
  return violations;
}

/**
 * Tek bir Brand Brain dokümanını diske kaydeder ve mtime önbelleğini yeniler.
 */
export function saveBrandDocument(key: BrandDocKey, content: string): {
  key: BrandDocKey;
  title: string;
  relativePath: string;
  updatedAt: string;
  charCount: number;
} {
  const meta = BRAND_DOC_FILES[key];
  const absPath = resolveBrandDocPath(key);
  const dir = path.dirname(absPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const normalized = String(content || '').replace(/\r\n/g, '\n');
  fs.writeFileSync(absPath, normalized, 'utf-8');
  const stat = fs.statSync(absPath);
  docCache.set(absPath, { mtimeMs: stat.mtimeMs, content: normalized });
  return {
    key,
    title: meta.title,
    relativePath: meta.relativePath,
    updatedAt: new Date(stat.mtimeMs).toISOString(),
    charCount: normalized.length,
  };
}

/**
 * Veritabanındaki onaylı müşteri yorumlarını (Feedback: APPROVED) ve anonimleştirilmiş
 * destek talebi konularını (Ticket.subject) canlı olarak Brand Brain bağlamına taşır.
 * Kişisel veri (e-posta, ad soyad, sipariş no) KESİNLİKLE dahil edilmez.
 */
export async function retrieveLiveCustomerSignals(params?: {
  productSlug?: string;
  productName?: string;
}): Promise<{
  quotes: string[];
  faqTopics: string[];
  contextBlock: string;
}> {
  const slugLower = String(params?.productSlug || '').trim().toLowerCase();
  const quotes: string[] = [];
  const faqTopics: string[] = [];

  try {
    const feedbacks = await withTimeout(
      prisma.feedback.findMany({
        where: { status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
        take: 14,
        select: { message: true, rating: true },
      }),
      1200,
      []
    );

    const parsed = (feedbacks || [])
      .map((f: any) => {
        const raw = String(f?.message || '').trim();
        const m = raw.match(/^\[product:([a-z0-9-]+)\]\s*/i);
        const tagSlug = m ? m[1].toLowerCase() : '';
        const cleanMsg = (m ? raw.replace(/^\[product:[a-z0-9-]+\]\s*/i, '') : raw).replace(/\s+/g, ' ').trim();
        return { tagSlug, cleanMsg, rating: Number(f?.rating || 5) };
      })
      .filter((item: any) => item.cleanMsg.length >= 12 && scanTextForBrandViolations(item.cleanMsg).length === 0);

    const productFirst = slugLower
      ? [
          ...parsed.filter((p: any) => p.tagSlug === slugLower),
          ...parsed.filter((p: any) => p.tagSlug !== slugLower),
        ]
      : parsed;

    for (const row of productFirst.slice(0, 4)) {
      quotes.push(`"${row.cleanMsg.slice(0, 180)}" (${row.rating}/5)`);
    }
  } catch {
    // Non-blocking DB read
  }

  try {
    const tickets = await withTimeout(
      prisma.ticket.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { subject: true, category: true },
      }),
      1200,
      []
    );
    const seen = new Set<string>();
    for (const t of tickets || []) {
      const subj = String((t as any)?.subject || '').replace(/\s+/g, ' ').trim();
      if (subj.length >= 5 && !seen.has(subj.toLowerCase()) && scanTextForBrandViolations(subj).length === 0) {
        seen.add(subj.toLowerCase());
        faqTopics.push(`[${String((t as any)?.category || 'GENEL')}] ${subj.slice(0, 120)}`);
      }
      if (faqTopics.length >= 4) break;
    }
  } catch {
    // Non-blocking DB read
  }

  const parts: string[] = [];
  if (quotes.length > 0) {
    parts.push(`[CANLI ONAYLI MÜŞTERİ YORUMLARI — GERÇEK SOSYAL KANIT]\n${quotes.map((q) => `- ${q}`).join('\n')}`);
  }
  if (faqTopics.length > 0) {
    parts.push(`[CANLI DESTEK TALEBİ KONULARI — GERÇEK MÜŞTERİ SORULARI]\n${faqTopics.map((f) => `- ${f}`).join('\n')}`);
  }

  return {
    quotes,
    faqTopics,
    contextBlock: parts.join('\n\n'),
  };
}
