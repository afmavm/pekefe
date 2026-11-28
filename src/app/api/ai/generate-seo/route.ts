import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

const GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];

function smartTrim(text: string, maxLen: number): string {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return (lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).replace(/[,.;:\-–—]+$/, "").trim();
}

function extractJsonObject(raw: string): Record<string, any> | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function sanitizePekefeText(text: string): string {
  return String(text || "")
    .replace(/odun\s+ateşinde\s+bakır\s+kazanlarda/gi, "İspir güneşinin doğal sıcaklığında")
    .replace(/bakır\s+kazanlarda\s+odun\s+ateşinde/gi, "İspir güneşinin doğal sıcaklığında")
    .replace(/geleneksel\s+bakır\s+kazanlarda/gi, "güneşin doğal sıcaklığında")
    .replace(/odun\s+ateşi(nde)?/gi, "İspir güneşiyle doğal yoğunlaştırma")
    .replace(/bakır\s+kazan(larda|da)?/gi, "geleneksel doğal yöntemle")
    .trim();
}

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    seoTitle: { type: "STRING" },
    seoDesc: { type: "STRING" },
    seoKeywords: { type: "STRING" },
    badgeText1: { type: "STRING" },
    badgeText2: { type: "STRING" },
    recipeDetails: { type: "STRING" },
    longDescExtra: { type: "STRING" },
    usageGuide: { type: "STRING" },
  },
  required: [
    "seoTitle",
    "seoDesc",
    "seoKeywords",
    "badgeText1",
    "badgeText2",
    "recipeDetails",
    "longDescExtra",
    "usageGuide",
  ],
};

async function callGeminiStructured(
  apiKey: string,
  prompt: string
): Promise<{ data: Record<string, any>; model: string } | null> {
  for (const modelName of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const isThinkingModel = modelName.startsWith("gemini-2.5");

      const generationConfig: Record<string, any> = {
        temperature: 0.45,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      };
      if (isThinkingModel) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig,
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) {
        const errTxt = await res.text().catch(() => "");
        console.warn(`[AI SEO] ${modelName} HTTP ${res.status}:`, errTxt.slice(0, 200));
        continue;
      }

      const json = await res.json();
      const text =
        json?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text || "")
          .join("") || "";

      const parsed = extractJsonObject(text);
      if (parsed && parsed.seoTitle && parsed.seoDesc) {
        return { data: parsed, model: modelName };
      }
    } catch (err) {
      console.warn(`[AI SEO] ${modelName} çağrısı başarısız:`, err);
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const {
      productName = "",
      category = "",
      description = "",
      harvestStory = "",
      ingredients = "",
      price = 0,
      unit = "",
      variants = [],
      targetField = "all",
    } = body;

    const cleanName = String(productName || "").trim() || "İspir Doğal Yöresel Ürün";
    const cleanCategory = String(category || "").trim() || "İspir Yöresel Ürünler";
    const cleanDesc =
      String(description || "").trim() ||
      `${cleanName}, Erzurum İspir'de katkısız ve ilave şekersiz olarak doğal yöntemlerle hazırlanan yöresel bir lezzettir.`;

    const variantList = Array.isArray(variants) ? variants.filter(Boolean).join(", ") : "";
    const apiKey = (
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      ""
    ).trim();

    // ── 1. Google Gemini 2.5 Flash Structured Output Entegrasyonu ──
    if (apiKey.length > 10) {
      const prompt = `Sen "PEKEFE İspir Yöresel Ürünler" (pekefe.com) markasının kıdemli Google SEO, Google Merchant Center ve Gastronomi İçerik Uzmanısın.

PEKEFE MARKA ANAYASASI (KESİN KURALLAR - ASLA İHLAL ETME):
- PEKEFE ürünleri Erzurum İspir'in yüksek rakımlı yaylalarında doğal yollarla üretilir.
- Pekmezler yüksek ateşte kaynatılmadan, GÜNEŞİN DOĞAL SICAKLIĞIYLA yoğunlaştırılan %100 doğal İspir dut gün pekmezidir.
- Pestil ve kömeler İspir'in temiz dağ havasında ve güneşte kurutulur; ilave şeker, glikoz şurubu veya koruyucu kesinlikle içermez.
- YASAKLI İFADELER: Asla "odun ateşi", "bakır kazan", "arı körüğü", "yüksek ateşte kaynatılan" ifadelerini KULLANMA!

ÜRÜN BİLGİLERİ:
- Ürün Adı: ${cleanName}
- Kategori: ${cleanCategory}
- Mevcut Açıklama: ${cleanDesc}
${harvestStory ? `- Mahsul Hikayesi: ${String(harvestStory).slice(0, 300)}` : ""}
${ingredients ? `- İçindekiler: ${String(ingredients).slice(0, 200)}` : ""}
${Number(price) > 0 ? `- Web Perakende Fiyatı: ${Number(price)} TL` : ""}
${unit ? `- Birim: ${unit}` : ""}
${variantList ? `- Gramaj / Varyantlar: ${variantList}` : ""}
- Odaklanılacak Alan: ${targetField === "all" ? "Tüm alanlar" : targetField}

GOOGLE SEO & MERCHANT STANDARTLARI:
1. "seoTitle": KESİNLİKLE 48-58 karakter arası olmalı (maksimum 60 karakter!). Ürün adını + "PEKEFE" markasını içermeli, Google aramasında kesilmemeli.
2. "seoDesc": KESİNLİKLE 135-155 karakter arası olmalı (maksimum 158 karakter!). Yüksek tıklama oranlı (CTR), katkısız doğallık ve İspir kökeni vurgulu, harekete geçirici Türkçe meta açıklama.
3. "seoKeywords": 6 ila 8 adet virgülle ayrılmış, Türkiye'de Google'da gerçekten aranan uzun kuyruklu (long-tail) semantik anahtar kelimeler (küçük harf).
4. "badgeText1": Maksimum 22 karakter, kısa ve güçlü vitrin rozeti (örn: "%100 Katkısız & Doğal" veya "İlave Şekersiz").
5. "badgeText2": Maksimum 22 karakter, ikinci vurgu rozeti (örn: "Güneşte Kurutma", "İspir Yayla Hasadı", "Gün Pekmezi").
6. "recipeDetails": Ürünün hammadde saflığını, ilave şeker/glikoz/koruyucu içermediğini ve güneşte doğal yoğunlaştırma/kurutma tekniğini anlatan 2-3 cümlelik özgün imalat reçetesi notu.
7. "longDescExtra": Erzurum İspir yayla coğrafyası, besin değeri ve PEKEFE güvencesini anlatan 2-3 cümlelik akıcı ürün detay paragrafı.
8. "usageGuide": Temiz HTML formatında <div> bloğu: <div class="space-y-2 text-sm text-slate-700"><p><strong>Saklama Koşulları:</strong> ...</p><p><strong>Tüketim Önerisi:</strong> ...</p><p><strong>Tazelik Uyarısı:</strong> ...</p></div> (ürüne özel gerçekçi saklama ve servis önerisi yaz; örneğin köme/pestil için "kapağını kapatın" değil "vakumlu/hava almayan ambalajında saklayın" yaz!).

Sadece geçerli JSON döndür.`;

      const geminiResult = await callGeminiStructured(apiKey, prompt);
      if (geminiResult) {
        const p = geminiResult.data;
        const safeTitle = smartTrim(sanitizePekefeText(p.seoTitle), 60);
        const safeDesc = smartTrim(sanitizePekefeText(p.seoDesc), 158);
        return NextResponse.json({
          success: true,
          source: "gemini-ai",
          model: geminiResult.model,
          data: {
            seoTitle: safeTitle,
            seoDesc: safeDesc,
            seoKeywords: sanitizePekefeText(p.seoKeywords || `${cleanName.toLowerCase()}, ispir yöresel ürünler, pekefe`),
            badgeText1: smartTrim(sanitizePekefeText(p.badgeText1 || "%100 Katkısız & Doğal"), 24),
            badgeText2: smartTrim(sanitizePekefeText(p.badgeText2 || "İspir Yayla Hasadı"), 24),
            recipeDetails: sanitizePekefeText(p.recipeDetails || ""),
            longDescExtra: sanitizePekefeText(p.longDescExtra || ""),
            usageGuide: sanitizePekefeText(p.usageGuide || ""),
          },
        });
      }
    }

    // ── 2. PEKEFE Marka Anayasası Uyumlu Akıllı Fallback Motoru ──
    const lowerName = cleanName.toLowerCase();
    const lowerCat = cleanCategory.toLowerCase();
    const isPekmez = lowerName.includes("pekmez") || lowerCat.includes("pekmez");
    const isKome = lowerName.includes("köme") || lowerName.includes("kome") || lowerCat.includes("köme");
    const isPestil = lowerName.includes("pestil") || lowerCat.includes("pestil");
    const isSirke = lowerName.includes("sirke") || lowerCat.includes("sirke");

    const keywordsSet = new Set<string>();
    if (isPekmez) {
      ["ispir dut gün pekmezi", "güneşte yapılan dut pekmezi", "katkısız dut pekmezi", "şekersiz dut pekmezi", "erzurum dut pekmezi", "pekefe gün pekmezi"].forEach((k) => keywordsSet.add(k));
    } else if (isKome) {
      ["ispir dut kömesi", "cevizli dut kömesi", "ilave şekersiz köme", "doğal cevizli sucuk", "erzurum ispir köme", "pekefe cevizli köme"].forEach((k) => keywordsSet.add(k));
    } else if (isPestil) {
      ["ispir yaprak dut pestili", "doğal dut pestili", "şekersiz dut pestili", "güneşte kurutulmuş pestil", "erzurum dut pestili", "pekefe pestil"].forEach((k) => keywordsSet.add(k));
    } else if (isSirke) {
      ["doğal dut sirkesi", "fermente ispir dut sirkesi", "sirke analı dut sirkesi", "katkısız ev yapımı sirke", "pekefe dut sirkesi"].forEach((k) => keywordsSet.add(k));
    } else {
      ["ispir yöresel ürünler", "erzurum doğal lezzetler", "katkısız doğal gıda", "ilave şekersiz yöresel", "pekefe ispir"].forEach((k) => keywordsSet.add(k));
    }

    const baseTitleName = cleanName.replace(/^PEKEFE\s+/i, "").trim();
    const seoTitle = smartTrim(`${baseTitleName} | PEKEFE İspir`, 60);
    const seoDesc = smartTrim(
      `${cleanName}: İlave şekersiz, katkısız ve güneşin doğal sıcaklığıyla hazırlanan gerçek İspir lezzeti. PEKEFE güvencesiyle taze teslimat.`,
      158
    );
    const badgeText1 = "%100 Katkısız & Doğal";
    const badgeText2 = isPekmez
      ? "Güneşte Gün Pekmezi"
      : isKome || isPestil
        ? "Güneşte Kurutma"
        : isSirke
          ? "Doğal Fermantasyon"
          : "İspir Yayla Hasadı";

    const recipeDetails = isPekmez
      ? `${cleanName}, Erzurum İspir'in yüksek rakımlı vadilerinden toplanan %100 saf beyaz dutların şırasının yüksek ateşte kaynatılmadan, güneşin doğal sıcaklığıyla sabırla yoğunlaştırılmasıyla üretilir. Hiçbir ilave şeker, glikoz şurubu veya koruyucu içermez.`
      : isKome || isPestil
        ? `${cleanName}, %100 saf İspir dut şırası ve yerli ürünlerle hazırlanarak İspir'in temiz yayla güneşi altında doğal yollarla kurutulur. İlave rafine şeker, glikoz şurubu, yapay aroma ve koruyucu kesinlikle içermez.`
        : `${cleanName}, Erzurum İspir'de seçilmiş %100 doğal hammaddelerle, katkısız ve geleneksel doğal yöntemlerle hijyenik koşullarda üretilmiştir. Koruyucu, renklendirici veya ilave şeker içermez.`;

    const longDescExtra = `${cleanName}, Erzurum İspir'in el değmemiş yüksek yaylalarından elde edilen saf hammaddelerle hazırlanır. PEKEFE güvencesiyle doğrudan İspir'deki üretim tesisimizden sofranıza ulaşan bu lezzet, her yaştan aile bireyi için güvenilir ve besleyici bir doğal tercihtir.`;

    const storageTip = isPekmez || isSirke
      ? "Doğrudan güneş ışığından uzak, serin ve kuru ortamda (+10°C ile +22°C arasında) cam kavanoz/şişe kapağı sıkıca kapalı olarak muhafaza ediniz."
      : "Doğrudan güneş ışığı ve nemden uzak, serin ve kuru ortamda hava almayan paketinde muhafaza ediniz.";

    const serveTip = isPekmez
      ? "Sabah kahvaltılarında sade, tahin ile karıştırarak veya ılık su/süt eşliğinde günde 1-2 tatlı kaşığı tüketilmesi önerilir."
      : isKome || isPestil
        ? "Çay/kahve yanında sağlıklı atıştırmalık olarak, ara öğünlerde veya spor öncesi doğal enerji kaynağı olarak doğrudan tüketebilirsiniz."
        : "Günlük beslenme rutininizde salatalarda, ılık su ile veya tariflerinizde doğal destek olarak güvenle kullanabilirsiniz.";

    const usageGuide = `<div class="space-y-2 text-sm text-slate-700">
  <p><strong>Saklama Koşulları:</strong> ${storageTip}</p>
  <p><strong>Tüketim Önerisi:</strong> ${serveTip}</p>
  <p><strong>Doğallık Notu:</strong> %100 katkısız ve ilave şekersiz olduğundan mevsimsel sıcaklık farklarına göre kıvam değişimi doğaldır.</p>
</div>`;

    return NextResponse.json({
      success: true,
      source: "semantic-rules",
      model: "pekefe-local-rules",
      data: {
        seoTitle,
        seoDesc,
        seoKeywords: Array.from(keywordsSet).slice(0, 8).join(", "),
        badgeText1,
        badgeText2,
        recipeDetails,
        longDescExtra,
        usageGuide,
      },
    });
  } catch (error: any) {
    console.error("AI SEO Generation error:", error);
    return NextResponse.json({ success: false, error: "AI İçerik Oluşturulamadı." }, { status: 500 });
  }
}
