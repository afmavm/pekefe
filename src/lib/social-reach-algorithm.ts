import type { GuardrailAuditReport } from '@/lib/content-guardrails';

export interface ReachAlgorithmMetric {
  key: 'hook' | 'saveShare' | 'platformFit' | 'anayasa';
  label: string;
  score: number;
  max: number;
  note: string;
}

export interface ReachAlgorithmReport {
  totalScore: number;
  tier: 'VIRAL_READY' | 'STRONG' | 'NEEDS_BOOST';
  tierLabel: string;
  metrics: ReachAlgorithmMetric[];
  bestWindowsTr: string[];
  actionableTips: string[];
  evaluatedAt: string;
}

export interface CommentKeywordFunnelSpec {
  keyword: string;
  leadMagnetTitle: string;
  ctaLine: string;
}

/**
 * Ürün grubuna göre yüksek etkileşimli Instagram / Reels / TikTok yorum tetikleyici anahtar kelime döner.
 */
export function getCommentKeywordFunnelForProduct(
  productName: string,
  productCategory = ''
): CommentKeywordFunnelSpec {
  const probe = `${productName} ${productCategory}`.toLocaleLowerCase('tr-TR');
  if (/fasulye|bakliyat/i.test(probe)) {
    return {
      keyword: 'TARİF',
      leadMagnetTitle: 'İspir Şeker Fasulyesi kabuk atmayan pişirme kartı',
      ctaLine: 'Kabuk atmayan geleneksel İspir fasulyesi pişirme rehberi için yoruma TARİF yazın, gönderelim.',
    };
  }
  if (/pekmez/i.test(probe)) {
    return {
      keyword: 'PEKMEZ',
      leadMagnetTitle: 'Dut Gün Pekmezi saklama & kahvaltı eşleştirme rehberi',
      ctaLine: 'Güneş yoğunlaştırmalı pekmez saklama ve sofra eşleştirme rehberi için yoruma PEKMEZ yazın.',
    };
  }
  if (/(pestil|köme|kome|muska|sarma)/i.test(probe)) {
    return {
      keyword: 'HASAT',
      leadMagnetTitle: 'Keten hasavan dut hasadı & pestil/köme saklama kartı',
      ctaLine: 'Keten hasavan hasadı ve taze saklama ipuçları için yoruma HASAT yazın.',
    };
  }
  if (/(horis|hores|peynir|kaymak)/i.test(probe)) {
    return {
      keyword: 'SOFRA',
      leadMagnetTitle: 'İspir kahvaltı sofrası & Horis ısıtma önerisi',
      ctaLine: 'İspir kahvaltı sofrası hazırlama ve sunum rehberi için yoruma SOFRA yazın.',
    };
  }
  return {
    keyword: 'PEKEFE',
    leadMagnetTitle: 'PEKEFE İspir seçki & tüketim rehberi',
    ctaLine: 'Erzurum İspir ürün rehberimiz ve sofra önerileri için yoruma PEKEFE yazın.',
  };
}

export const VIRAL_ALGORITHM_PROMPT_BLOCK = `
2026 PLATFORM ERİŞİM & ALGORİTMA KURALLARI (BÜYÜK KİTLELERE ULAŞIM MİMARİSİ):
1. INSTAGRAM FEED & REELS:
   - İlk 3 saniye (hook0_3s) mutlaka merak boşluğu, görsel zıtlık veya şaşırtıcı zanaat sorusu içermeli ("Koyu siyah pekmez neden yanık kokar?" gibi).
   - KAYDETME & DM PAYLAŞIM TETİKLEYİCİSİ: Açıklamanın ortasında okuyucunun "bunu kaydetmeliyim / eşime atmalıyım" diyeceği somut bir tüketim, eşleştirme veya saklama bilgisi ver (örn. seramik kaşık, keten bez kurutma, tahin oranı).
   - YORUM TETİKLEYİCİ ANAHTAR KELİME HUNİSİ: IG Post ve Reels açıklamasının CTA bölümünde okuyucuyu tek kelimelik yoruma davet et (örn. "Pişirme rehberi için yoruma TARİF yaz", "Sofra eşleştirme notları için yoruma PEKMEZ yaz", "Hasat hikâyesi için yoruma HASAT yaz"). Yorum sayısı Instagram keşfet algoritmasının en güçlü sinyalidir.
   - 5–8 arası hedefli hashtag kullan (geniş + niş Erzurum/İspir + marka).
2. X (TWITTER):
   - DİKKAT: Flood'un 1. tweetinde (singlePost / thread[0]) KESİNLİKLE harici web linki (http/https/pekefe.com) BULUNMAMALIDIR; X algoritması dış linkli ilk tweetlerin erişimini kısıtlar. Link yalnızca son tweette (3/3) verilmelidir!
   - İlk tweet güçlü bir gözlem veya geleneksel üretim gerçeği ile başlamalı, 280 karakterin altında akıcı olmalı.
3. YOUTUBE SHORTS:
   - shortsTitle 65 karakteri aşmamalı ve arama niyeti (örn. "İspir Dut Gün Pekmezi Nasıl Anlaşılır?") taşımalı.
   - thumbnailText en fazla 3–4 vurucu kelimeden oluşmalı.
   - script0_30s mutlaka [0-3sn Kanca], [3-18sn Üretim/Kanıt], [18-28sn Sofra & CTA] zaman akışını içermeli.
4. FACEBOOK:
   - Sıcak sofra kültürü ve aile anısı odağı + yorumları tetikleyen açık uçlu bir soru (questionForEngagement) ile bitmeli.
5. MARKA ANAYASASI ZORUNLULUĞU:
   - Dut Gün Pekmezi: yüksek ateşte yakılmadan İspir güneşinde yoğunlaştırılır (ASLA odun ateşi veya bakır kazan yazma!).
   - Horis (İspir Peynir Helvası) ve İspir Kuru Kaymak ayrı ürünlerdir; birbirine karıştırma.
   - Coğrafi İşaret yalnızca tescilli İspir Şeker Fasulyesi için yazılır.
   - Fiyat (₺, TL), şok indirim, yapay aroma, glikoz ve tıbbi tedavi/şifa iddiası KESİNLİKLE YASAK.`;

export function evaluatePackReachAlgorithm(
  pack: any,
  guardrail?: GuardrailAuditReport | null
): ReachAlgorithmReport {
  const igHook = String(pack?.instagram?.post?.hook || '').trim();
  const reelsHook = String(pack?.instagram?.reels?.hook0_3s || '').trim();
  const igCaption = String(pack?.instagram?.post?.caption || '').trim();
  const igTags: string[] = Array.isArray(pack?.instagram?.post?.hashtags)
    ? pack.instagram.post.hashtags
    : [];
  const xThread: string[] = Array.isArray(pack?.extendedPlatforms?.x?.thread)
    ? pack.extendedPlatforms.x.thread
    : [];
  const xFirst = String(pack?.extendedPlatforms?.x?.singlePost || xThread[0] || '').trim();
  const ytTitle = String(pack?.youtube?.shortsTitle || '').trim();
  const ytScript = String(pack?.youtube?.script0_30s || '').trim();
  const fbQuestion = String(pack?.facebook?.questionForEngagement || '').trim();

  // 1. Hook Power (max 25)
  let hookScore = 10;
  const hookWords = igHook.split(/\s+/).filter(Boolean).length;
  if (hookWords >= 4 && hookWords <= 14) hookScore += 7;
  if (/[?!]/.test(igHook) || /[?!]/.test(reelsHook)) hookScore += 4;
  if (reelsHook.length >= 18) hookScore += 4;
  hookScore = Math.min(25, hookScore);

  const tips: string[] = [];

  // 2. Save & DM Share Trigger + Comment-Keyword Funnel (max 25)
  let saveScore = 7;
  const saveSignals = /(tahin|kaşık|seramik|ahşap|sakla|serin|güneş|keten|hasavan|kahvaltı|tarif|nasıl|püf|nedir)/i;
  const commentFunnelSignals = /(yoruma\s+[A-ZÇĞİÖŞÜ]{3,16}\s+yaz|yorumlara\s+[A-ZÇĞİÖŞÜ]{3,16}\s+yaz|yoruma\s+yaz)/i;
  const igCtaText = String(pack?.instagram?.post?.cta || '').trim();
  const reelsCapText = String(pack?.instagram?.reels?.caption || '').trim();
  if (saveSignals.test(igCaption)) saveScore += 7;
  if (commentFunnelSignals.test(`${igCaption} ${igCtaText} ${reelsCapText}`)) {
    saveScore += 4;
  } else {
    tips.push('Instagram açıklamasına tek kelimelik yorum çağrısı ekleyin (örn. "Yoruma TARİF / PEKMEZ / HASAT yazın").');
  }
  if (igCaption.length >= 160 && igCaption.length <= 950) saveScore += 4;
  if (Array.isArray(pack?.instagram?.story?.slides) && pack.instagram.story.slides.length >= 3) {
    saveScore += 3;
  }
  saveScore = Math.min(25, saveScore);

  // 3. Platform Compliance (max 25)
  let platScore = 5;
  if (igTags.length >= 4 && igTags.length <= 10) {
    platScore += 5;
  } else {
    tips.push('Instagram için 5–8 adet niş + marka hashtagi kullanmak keşfet görünürlüğünü artırır.');
  }

  const xFirstHasUrl = /https?:\/\/|pekefe\.com/i.test(xFirst);
  if (xFirst && xFirst.length <= 280 && !xFirstHasUrl) {
    platScore += 5;
  } else if (xFirstHasUrl) {
    tips.push("X algoritması linkli ilk tweeti kısıtlar: pekefe.com linkini 1. tweetten çıkarıp flood'un sonuna koyun.");
  }

  if (ytTitle && ytTitle.length <= 70 && ytScript.length >= 40) {
    platScore += 5;
  } else {
    tips.push('YouTube Shorts başlığını 70 karakterin altında arama odaklı soru/merak cümlesi yapın.');
  }

  if (fbQuestion.includes('?')) {
    platScore += 5;
  } else {
    tips.push('Facebook gönderisinin sonuna yorum tetikleyen açık uçlu bir soru ekleyin.');
  }
  platScore = Math.min(25, platScore);

  // 4. Anayasa & Brand Trust Compliance (max 25)
  const gPassed = guardrail ? guardrail.passed : true;
  const gRaw = guardrail ? Number(guardrail.score ?? 100) : 100;
  const anayasaScore = gPassed ? Math.round((gRaw / 100) * 25) : Math.max(4, Math.round((gRaw / 100) * 16));
  if (!gPassed) {
    tips.push('Marka Anayasası guardrail engeli var; yasaklı ifadeyi temizlemeden yayınlamayın.');
  }

  const totalScore = Math.min(100, hookScore + saveScore + platScore + anayasaScore);
  const tier: ReachAlgorithmReport['tier'] =
    totalScore >= 85 ? 'VIRAL_READY' : totalScore >= 68 ? 'STRONG' : 'NEEDS_BOOST';
  const tierLabel =
    tier === 'VIRAL_READY'
      ? 'Yüksek Keşfet & Viral Potansiyel'
      : tier === 'STRONG'
        ? 'Güçlü Organik Erişim'
        : 'Algoritma Optimizasyonu Önerilir';

  if (tips.length === 0) {
    tips.push('Tüm kanallar 2026 algoritma sinyalleriyle uyumlu. Akşam 19:30–21:00 penceresinde yayınlayıp ilk 15 dk yorumlara yanıt verin.');
  }

  return {
    totalScore,
    tier,
    tierLabel,
    metrics: [
      {
        key: 'hook',
        label: 'İlk 3 Sn Kanca Gücü',
        score: hookScore,
        max: 25,
        note: 'Akışı durduran başlık ve Reels girişi',
      },
      {
        key: 'saveShare',
        label: 'Kaydetme & DM Paylaşım',
        score: saveScore,
        max: 25,
        note: 'Bilgi/tüketim değeri & 3 slayt Story akışı',
      },
      {
        key: 'platformFit',
        label: 'Platform Algoritma Uyumu',
        score: platScore,
        max: 25,
        note: 'X link kuralı, YT başlık limiti, FB soru & etiket dengesi',
      },
      {
        key: 'anayasa',
        label: 'Marka Anayasası Güveni',
        score: anayasaScore,
        max: 25,
        note: 'Sıfır fiyat, doğrulanmış Product Truth & yasal uyum',
      },
    ],
    bestWindowsTr: ['12:15 – 13:15 (Öğle Keşfet)', '19:30 – 21:15 (Ana Prime Time)', 'Pazar 10:30 – 12:00 (Kahvaltı Sofrası)'],
    actionableTips: tips,
    evaluatedAt: new Date().toISOString(),
  };
}
