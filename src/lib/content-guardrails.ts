import { HARD_FORBIDDEN_PATTERNS } from '@/lib/brand-brain';
import type { ProductTruthRecord } from '@/lib/product-truth';

/**
 * PEKEFE AI BRAND GUARDRAILS & QUALITY AUDIT ENGINE (Bölüm 12)
 *
 * Üretilen tüm metin çıktılarını PEKEFE Marka Anayasası ve seçili Product ID'nin
 * Product Truth kartına göre otomatik denetler.
 * İhlal (BLOCK) tespit edilirse içerik REVISION_REQUIRED durumuna alınır ve yayınlanması engellenir.
 */

export interface GuardrailViolation {
  severity: 'BLOCK' | 'WARNING';
  code: string;
  field: string;
  message: string;
  matchedText?: string;
}

export interface GuardrailAuditReport {
  passed: boolean;
  score: number;
  blockCount: number;
  warningCount: number;
  violations: GuardrailViolation[];
  productId: string;
  productGroup: string;
  checkedAt: string;
}

const MARKETPLACE_CLICHE_PATTERNS: Array<{ code: string; label: string; regex: RegExp; severity: 'BLOCK' | 'WARNING' }> = [
  {
    code: 'marketplace-urgency',
    label: 'Pazaryeri / sahte aciliyet veya indirim dili',
    regex: /\b(şok\s*fiyat|son\s*\d+\s*adet|kaçırmayın|büyük\s*indirim|en\s*ucuz|bedava\s*gibi|%\s*\d+\s*indirim)\b/i,
    severity: 'BLOCK',
  },
  {
    code: 'unverified-organic-cert',
    label: 'Doğrulanmamış organik sertifika beyanı',
    regex: /\b(organik\s*sertifikal[ıi]|sertifikalı\s*organik)\b/i,
    severity: 'BLOCK',
  },
  {
    code: 'generic-hook',
    label: 'Jenerik / klişe açılış ifadesi (kanca zayıf)',
    regex: /\b(geleneksel\s*lezzetlerin\s*en\s*seçkin\s*hali|yeni\s*ürünümüz\s*stoklarımızda|harika\s*bir\s*lezzet)\b/i,
    severity: 'WARNING',
  },
];

function extractTextFieldsFromPack(pack: any): Array<{ field: string; text: string }> {
  const fields: Array<{ field: string; text: string }> = [];
  const push = (field: string, val: any) => {
    if (typeof val === 'string' && val.trim()) {
      fields.push({ field, text: val });
    }
  };

  push('contentIntelligence.title', pack?.contentIntelligence?.title);
  push('contentIntelligence.hook', pack?.contentIntelligence?.hook);
  push('contentIntelligence.story', pack?.contentIntelligence?.story);
  push('contentIntelligence.proof', pack?.contentIntelligence?.proof);
  push('contentIntelligence.value', pack?.contentIntelligence?.value);
  push('contentIntelligence.mainCopy', pack?.contentIntelligence?.mainCopy);
  push('contentIntelligence.cta', pack?.contentIntelligence?.cta);
  push('contentIntelligence.alternativeCopy', pack?.contentIntelligence?.alternativeCopy);

  push('instagram.post.hook', pack?.instagram?.post?.hook);
  push('instagram.post.caption', pack?.instagram?.post?.caption);
  push('instagram.post.cta', pack?.instagram?.post?.cta);
  if (Array.isArray(pack?.instagram?.story?.slides)) {
    pack.instagram.story.slides.forEach((s: any, idx: number) => {
      push(`instagram.story.slide${idx + 1}.headline`, s?.headline);
      push(`instagram.story.slide${idx + 1}.body`, s?.body);
    });
  }
  push('instagram.reels.hook0_3s', pack?.instagram?.reels?.hook0_3s);
  push('instagram.reels.body3_15s', pack?.instagram?.reels?.body3_15s);
  push('instagram.reels.cta15_25s', pack?.instagram?.reels?.cta15_25s);
  push('instagram.reels.caption', pack?.instagram?.reels?.caption);

  push('facebook.hook', pack?.facebook?.hook);
  push('facebook.postText', pack?.facebook?.postText);
  push('facebook.questionForEngagement', pack?.facebook?.questionForEngagement);

  push('whatsapp.broadcastText', pack?.whatsapp?.broadcastText);
  push('whatsapp.statusCaption', pack?.whatsapp?.statusCaption);

  push('youtube.shortsTitle', pack?.youtube?.shortsTitle);
  push('youtube.thumbnailText', pack?.youtube?.thumbnailText);
  push('youtube.seoDescription', pack?.youtube?.seoDescription);
  push('youtube.script0_30s', pack?.youtube?.script0_30s);

  push('googleBusiness.summary', pack?.googleBusiness?.summary);

  // Extended 5 platforms (TikTok, X, Threads, Pinterest, LinkedIn)
  const ext = pack?.extendedPlatforms;
  if (ext) {
    push('tiktok.hook0_2s', ext?.tiktok?.hook0_2s);
    push('tiktok.voiceoverScript', ext?.tiktok?.voiceoverScript);
    push('tiktok.caption', ext?.tiktok?.caption);
    push('x.singlePost', ext?.x?.singlePost);
    if (Array.isArray(ext?.x?.thread)) {
      ext.x.thread.forEach((t: any, idx: number) => push(`x.thread.${idx + 1}`, t));
    }
    push('threads.postText', ext?.threads?.postText);
    push('threads.conversationPrompt', ext?.threads?.conversationPrompt);
    push('pinterest.pinTitle', ext?.pinterest?.pinTitle);
    push('pinterest.pinDescription', ext?.pinterest?.pinDescription);
    push('linkedin.headline', ext?.linkedin?.headline);
    push('linkedin.postText', ext?.linkedin?.postText);
  }

  return fields;
}

/**
 * Üretilen içerik paketini Marka Anayasası + seçili ürünün Product Truth kartına göre denetler.
 */
export function auditSocialPackWithGuardrails(
  pack: any,
  truth?: ProductTruthRecord | null
): GuardrailAuditReport {
  const violations: GuardrailViolation[] = [];
  const fields = extractTextFieldsFromPack(pack);
  const group = truth?.productGroup || 'other';
  const brixUnverified = !truth || /^(UNKNOWN|NEEDS_VERIFICATION)$/i.test(String(truth.brixValue || '').trim());
  const hmfUnverified = !truth || /^(UNKNOWN|NEEDS_VERIFICATION)$/i.test(String(truth.hmfValue || '').trim());

  for (const { field, text } of fields) {
    // 1. Genel Marka Anayasası Hard Guardrails
    for (const rule of HARD_FORBIDDEN_PATTERNS) {
      const m = text.match(rule.regex);
      if (m) {
        violations.push({
          severity: 'BLOCK',
          code: rule.id,
          field,
          message: `Marka Anayasası ihlali: ${rule.label}`,
          matchedText: m[0],
        });
      }
    }

    // 2. Pazaryeri / Klişe / Sertifika Kontrolleri
    for (const rule of MARKETPLACE_CLICHE_PATTERNS) {
      const m = text.match(rule.regex);
      if (m) {
        violations.push({
          severity: rule.severity,
          code: rule.code,
          field,
          message: rule.label,
          matchedText: m[0],
        });
      }
    }

    // 3. Doğrulanmamış Brix / HMF Sayısal İddia Kontrolü
    if (brixUnverified) {
      const brixMatch = text.match(/(?:\d+(?:[.,]\d+)?\s*(?:°\s*)?brix|brix\s*(?:değeri\s*)?[:=]?\s*%?\s*\d+)/i);
      if (brixMatch) {
        violations.push({
          severity: 'BLOCK',
          code: 'unverified-brix-number',
          field,
          message: 'Product Truth kartında doğrulanmamış sayısal Brix değeri uydurulamaz.',
          matchedText: brixMatch[0],
        });
      }
    }
    if (hmfUnverified) {
      const hmfMatch = text.match(/(?:<\s*\d+\s*mg\/kg|hmf\s*(?:değeri\s*|seviyesi\s*)?[:=<]?\s*\d+(?:[.,]\d+)?\s*mg\/kg)/i);
      if (hmfMatch) {
        violations.push({
          severity: 'BLOCK',
          code: 'unverified-hmf-number',
          field,
          message: 'Product Truth kartında doğrulanmamış sayısal HMF ölçümü uydurulamaz.',
          matchedText: hmfMatch[0],
        });
      }
    }

    // 4. Coğrafi İşaret Yetki Kontrolü (Yalnızca İspir Şeker Fasulyesi doğrulanmıştır)
    if (group !== 'ispir-seker-fasulyesi') {
      const giMatch = text.match(/\bcoğrafi\s*işaret(?:li)?\b/i);
      if (giMatch) {
        violations.push({
          severity: 'BLOCK',
          code: 'unverified-geographical-indication',
          field,
          message: `Bu ürün (${group}) için resmî Coğrafi İşaret beyanı doğrulanmamıştır.`,
          matchedText: giMatch[0],
        });
      }
    }

    // 5. Ürün Grubu Bazlı Karışma (Cross-Contamination) Korumaları
    if (group === 'ispir-horis') {
      // "Her helva tatlı değildir" gibi negatif cümlelere izin ver; pozitif tatlı iddiasını engelle
      const cleanedNegation = text
        .replace(/tatlı\s*değil(?:dir)?/gi, '')
        .replace(/tatlı\s*olmayan/gi, '')
        .replace(/tatlı\s*helva(?:lardan|lar)?/gi, '');
      const sweetMatch = cleanedNegation.match(/\b(tatlı|tatlısı|şerbetli|çay\s*yanı\s*tatlısı|dut\s*şırası)\b/i);
      if (sweetMatch) {
        violations.push({
          severity: 'BLOCK',
          code: 'horis-sweet-mismatch',
          field,
          message: 'Horis (İspir Peynir Helvası) tatlı değildir; hafif tuzlu kahvaltılıktır.',
          matchedText: sweetMatch[0],
        });
      }
    }

    if (group === 'ispir-seker-fasulyesi' || group === 'ispir-kuru-kaymak') {
      const crossMatch = text.match(/\b(dut\s*şırası|güneşte\s*yoğunlaştır)/i);
      if (crossMatch) {
        violations.push({
          severity: 'BLOCK',
          code: 'production-method-cross-contamination',
          field,
          message: `Dut pekmezi üretim yöntemi (${crossMatch[0]}) bu ürüne (${group}) aktarılamaz.`,
          matchedText: crossMatch[0],
        });
      }
    }

    if (group === 'ispir-dag-reyhani') {
      const sunMatch = text.match(/\b(güneşte\s*kurut|güneşte\s*yoğunlaştır|dut\s*şırası)\b/i);
      if (sunMatch) {
        violations.push({
          severity: 'BLOCK',
          code: 'reyhan-sun-drying-mismatch',
          field,
          message: 'İspir Dağ Reyhanı gölgede doğal kurutulur; güneşte kurutma/yoğunlaştırma yazılamaz.',
          matchedText: sunMatch[0],
        });
      }
    }
  }

  const blockCount = violations.filter((v) => v.severity === 'BLOCK').length;
  const warningCount = violations.filter((v) => v.severity === 'WARNING').length;
  const score = Math.max(0, 100 - blockCount * 25 - warningCount * 7);

  return {
    passed: blockCount === 0,
    score,
    blockCount,
    warningCount,
    violations,
    productId: truth?.productId || String(pack?.productId || ''),
    productGroup: group,
    checkedAt: new Date().toISOString(),
  };
}
