import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

const GEMINI_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
  "gemini-3.8-flash",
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
    .replace(/meşe\s+odunu\s+ateşinde/gi, "İspir güneşinin doğal sıcaklığında")
    .replace(/odun\s+ateşinde\s+bakır\s+kazanlarda/gi, "İspir güneşinin doğal sıcaklığında")
    .replace(/bakır\s+kazanlarda\s+odun\s+ateşinde/gi, "İspir güneşinin doğal sıcaklığında")
    .replace(/geleneksel\s+bakır\s+kazanlarda/gi, "güneşin doğal sıcaklığında")
    .replace(/odun\s+ateşi(nde)?/gi, "İspir güneşiyle doğal yoğunlaştırma")
    .replace(/bakır\s+kazan(larda|da)?/gi, "geleneksel doğal yöntemle")
    .trim();
}

const SEO_RESPONSE_SCHEMA = {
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

const STORY_ANALYSIS_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    harvestStory: { type: "STRING" },
    altitude: { type: "STRING" },
    harvestSeason: { type: "STRING" },
    ingredients: { type: "STRING" },
    nutrients_energy: { type: "STRING" },
    nutrients_carb: { type: "STRING" },
    nutrients_protein: { type: "STRING" },
    nutrients_calcium: { type: "STRING" },
    nutrients_iron: { type: "STRING" },
    hmfLevel: { type: "STRING" },
    ritual: { type: "STRING" },
    specsMaterial: { type: "STRING" },
    specsBellows: { type: "STRING" },
    specsWeight: { type: "STRING" },
    specsDimensions: { type: "STRING" },
  },
  required: [
    "harvestStory",
    "altitude",
    "harvestSeason",
    "ingredients",
    "nutrients_energy",
    "nutrients_carb",
    "nutrients_protein",
    "nutrients_calcium",
    "nutrients_iron",
    "hmfLevel",
    "ritual",
    "specsMaterial",
    "specsBellows",
    "specsWeight",
    "specsDimensions",
  ],
};

async function callGeminiStructured(
  apiKey: string,
  prompt: string,
  responseSchema: Record<string, any>
): Promise<{ data: Record<string, any>; model: string; error?: string } | { data: null; model: null; error: string }> {
  let lastError = "Gemini yanıt vermedi";
  for (const modelName of GEMINI_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const isLiteModel = modelName.includes("lite");

      const generationConfig: Record<string, any> = {
        temperature: 0.45,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
        responseSchema,
      };
      if (!isLiteModel && (modelName.startsWith("gemini-2.5") || modelName.startsWith("gemini-3"))) {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig,
        }),
        signal: AbortSignal.timeout(18000),
      });

      if (!res.ok) {
        const errTxt = await res.text().catch(() => "");
        let shortReason = `HTTP ${res.status}`;
        try {
          const ej = JSON.parse(errTxt);
          const apiReason = ej?.error?.details?.[0]?.reason || ej?.error?.status || "";
          const apiMsg = ej?.error?.message ? String(ej.error.message).slice(0, 70) : "";
          if (apiReason) shortReason = `HTTP ${res.status} (${apiReason})`;
          else if (apiMsg) shortReason = `HTTP ${res.status} (${apiMsg})`;
        } catch {}
        lastError = `${modelName} ${shortReason}`;
        console.warn(`[AI SEO] ${modelName} HTTP ${res.status}:`, errTxt.slice(0, 200));
        continue;
      }

      const json = await res.json();
      const text =
        json?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text || "")
          .join("") || "";

      const parsed = extractJsonObject(text);
      if (parsed && Object.keys(parsed).length > 0) {
        return { data: parsed, model: modelName };
      }
      lastError = `${modelName} boş JSON döndü`;
    } catch (err: any) {
      lastError = `${modelName}: ${err?.name === "TimeoutError" ? "zaman aşımı" : err?.message || "bağlantı hatası"}`;
      console.warn(`[AI SEO] ${modelName} çağrısı başarısız:`, err);
    }
  }
  return { data: null, model: null, error: lastError };
}

const STORY_TARGETS = new Set(["story_analysis", "story", "nutrition", "specs"]);

function buildStoryAnalysisFallback(cleanName: string, cleanCategory: string) {
  const lower = `${cleanName} ${cleanCategory}`.toLowerCase();
  const isHoris = lower.includes("horis") || lower.includes("hores") || lower.includes("peynir helva");
  const isPekmez = lower.includes("pekmez");
  const isKome = lower.includes("köme") || lower.includes("kome") || lower.includes("sucuk");
  const isPestil = lower.includes("pestil");
  const isSirke = lower.includes("sirke");
  const isFasulye = lower.includes("fasulye") || lower.includes("bakliyat");

  if (isHoris) {
    return {
      harvestStory: `Erzurum'un İspir yöresine özgü Horis (İspir Peynir Helvası), klasik tatlı helvalardan tamamen farklı olarak hafif tuzlu, yoğun süt ve peynir aromalı geleneksel bir kahvaltılıktır. Geleneksel tarifinde süt kaymağı ve unun özenle kavrulmasının ardından tel tel ayrılmış civil peyniri ve tuz eklenerek karakteristik kıvamına ulaştırılır.\n\nHafifçe ısıtıldığında civil peynirinin etkisiyle lif lif ayrılan ve uzayan eşsiz dokusuyla Horis, İspir'in nesilden nesile aktarılan kahvaltı kültürünün en ayırt edici lezzetlerinden biridir.`,
      altitude: "1800 - 2200 Metre",
      harvestSeason: "Yıl Boyu (Taze Üretim)",
      ingredients: "Civil Peyniri, Süt Kaymağı, Buğday Unu, Tuz (Alerjen: Süt ve Gluten içerir)",
      nutrients_energy: "365 kcal",
      nutrients_carb: "18.5 g",
      nutrients_protein: "15.2 g",
      nutrients_calcium: "310 mg",
      nutrients_iron: "0.8 mg",
      hmfLevel: "Geleneksel Yöresel Reçete • Katkısız & Koruyucusuz",
      ritual: "Tüketmeden önce tavada veya benmari usulü hafifçe ısıtılması önerilir; ısındığında lif lif uzayan dokusuyla sıcak ekmek veya kete eşliğinde kahvaltıda servis edilir.",
      specsMaterial: "Erzurum / İspir",
      specsBellows: "Süt Kaymağı, Un ve Tel Tel Civil Peyniri ile Geleneksel Hazırlama",
      specsWeight: "Tatlı Değil · Hafif Tuzlu (İlave Şeker & Koruyucu İçermez)",
      specsDimensions: "Gıdaya Uygun Koruyucu Ambalaj (Süt & Gluten Alerjeni İçerir)",
    };
  }

  if (isPekmez) {
    return {
      harvestStory: `Erzurum İspir'in 2000 metre rakımlı serin vadilerinde asırlık beyaz dut ağaçlarından özenle hasat edilen dutlar, hiçbir katkı eklenmeden sıkılır. Elde edilen saf dut şırası yüksek ateşte kaynatılmadan, İspir güneşinin doğal sıcaklığıyla günler süren sabırlı bir süreçte yoğunlaştırılarak gerçek Gün Pekmezi kıvamına ulaşır.\n\nDoğal meyve şekerinden başka hiçbir tatlandırıcı içermeyen bu zanaatkar mahsul, düşük HMF değeri ve yüksek mineral zenginliğiyle sofralarınıza şifa taşır.`,
      altitude: "2000 - 2200 Metre",
      harvestSeason: "Temmuz - Ağustos",
      ingredients: "%100 İspir Beyaz Dut Şırası (İlave Şeker ve Koruyucu İçermez)",
      nutrients_energy: "293 kcal",
      nutrients_carb: "71.5 g",
      nutrients_protein: "1.4 g",
      nutrients_calcium: "380 mg",
      nutrients_iron: "9.8 mg",
      hmfLevel: "< 10 mg/kg (Güneşte Yoğunlaştırma - Düşük HMF)",
      ritual: "Oda sıcaklığında (18°C - 22°C), sabah kahvaltılarında sade veya taş değirmen tahin ile karıştırılarak 1-2 tatlı kaşığı tüketilmesi önerilir.",
      specsMaterial: "Erzurum / İspir",
      specsBellows: "Güneşin Doğal Sıcaklığıyla Yoğunlaştırma (Yüksek Ateşte Kaynatılmadan)",
      specsWeight: "%0.0 İlave Şeker (Sadece Doğal Meyve Şekeri)",
      specsDimensions: "Gıdaya Uygun Cam Kavanoz & Vakumlu Emniyet Kapağı",
    };
  }

  if (isKome) {
    const isDouble = lower.includes("çift") || lower.includes("cift");
    return {
      harvestStory: `Erzurum İspir'in yüksek rakımlı bahçelerinden toplanan yerli kelebek İspir cevizleri pamuk iplerine özenle dizilir. Saf İspir beyaz dut şırası ile hazırlanan ilave şekersiz doğal herle harcına ${isDouble ? "çift çekim (iki kat)" : "tek çekim"} olarak batırılan kömeler, İspir'in nemsiz dağ güneşi ve yayla rüzgarında askılarda kurutulur.\n\nDışı ipeksi ve esnek, içi bol yerli cevizli bu geleneksel lezzet; glikoz şurubu, rafine şeker veya koruyucu içermeyen %100 doğal bir enerji kaynağıdır.`,
      altitude: "2000 Metre",
      harvestSeason: "Ağustos - Eylül",
      ingredients: "Yerli İspir Cevizi, %100 İspir Beyaz Dut Şırası, Süt, Doğal Buğday Unu",
      nutrients_energy: isDouble ? "435 kcal" : "420 kcal",
      nutrients_carb: "64.5 g",
      nutrients_protein: "7.8 g",
      nutrients_calcium: "155 mg",
      nutrients_iron: "4.6 mg",
      hmfLevel: "< 10 mg/kg (Gıda Güvenliği Analiz Raporlu)",
      ritual: "Oda sıcaklığında dilimlenerek çay ve Türk kahvesi yanında veya ara öğünlerde doğal enerji atıştırmalığı olarak ikram edilir.",
      specsMaterial: "Erzurum / İspir",
      specsBellows: "İspir Dağ Güneşi ve Yayla Rüzgarında Doğal Kurutma",
      specsWeight: "%0.0 İlave Şeker & Glikoz (Sadece Doğal Dut Şırası)",
      specsDimensions: "Gıdaya Uygun Vakumlu Koruyucu Ambalaj",
    };
  }

  if (isPestil) {
    return {
      harvestStory: `İspir'in berrak yayla güneşi altında yetişen beyaz dutların taze şırası, ilave şeker veya glikoz kullanılmadan doğal herle kıvamına getirilir ve geleneksel keten bezlere incecik serilir. İspir'in temiz ve nemsiz dağ havasında güneşte kurutulan yaprak pestiller, özenle rulo yapılarak tazeliğini koruyacak şekilde paketlenir.\n\nİnce dokusu, yoğun dut aroması ve yüksek demir-lif oranıyla çocuklardan sporculara kadar herkes için sağlıklı ve doğal bir geleneksel atıştırmalıktır.`,
      altitude: "2000 Metre",
      harvestSeason: "Ağustos - Eylül",
      ingredients: "%100 İspir Beyaz Dut Şırası, Süt, Doğal Buğday Unu (İlave Şekersiz)",
      nutrients_energy: "332 kcal",
      nutrients_carb: "74.0 g",
      nutrients_protein: "4.2 g",
      nutrients_calcium: "185 mg",
      nutrients_iron: "5.4 mg",
      hmfLevel: "< 10 mg/kg (Katkısız & Analiz Raporlu)",
      ritual: "Çay ve kahve eşliğinde sade olarak ya da içine yerli İspir cevizi sararak ara öğünlerde tüketilmesi önerilir.",
      specsMaterial: "Erzurum / İspir",
      specsBellows: "Keten Bez Sergide İspir Güneşiyle Doğal Kurutma",
      specsWeight: "%0.0 İlave Şeker & Glikoz (Sadece Doğal Meyve Şekeri)",
      specsDimensions: "Gıdaya Uygun Vakumlu Paketleme",
    };
  }

  if (isSirke) {
    return {
      harvestStory: `Erzurum İspir'in yüksek rakımlı bahçelerinden toplanan olgun beyaz dutlar, hiçbir kimyasal hızlandırıcı veya pastörizasyon işlemi uygulanmadan doğal sirke anası ile uzun süreli geleneksel fermantasyona bırakılır.\n\nAylar süren doğal olgunlaşmanın ardından filtresiz ve canlı enzimlerini koruyarak cam şişelere doldurulan PEKEFE İspir Dut Sirkesi, yumuşak içimi ve probiyotik zenginliğiyle sofralarınıza doğal denge getirir.`,
      altitude: "2000 Metre",
      harvestSeason: "Temmuz - Ağustos",
      ingredients: "%100 İspir Beyaz Dutu, Doğal Kaynak Suyu, Canlı Sirke Anası",
      nutrients_energy: "22 kcal",
      nutrients_carb: "1.1 g",
      nutrients_protein: "0.1 g",
      nutrients_calcium: "18 mg",
      nutrients_iron: "0.4 mg",
      hmfLevel: "Filtresiz & Pastörize Edilmemiş (Doğal Fermantasyon)",
      ritual: "Salata ve soslarda doğrudan kullanılabilir; sabahları bir bardak ılık suya 1 yemek kaşığı eklenerek içilmesi önerilir.",
      specsMaterial: "Erzurum / İspir",
      specsBellows: "Doğal Sirke Anası ile Uzun Süreli Geleneksel Fermantasyon",
      specsWeight: "%0.0 İlave Şeker, Asit veya Koruyucu",
      specsDimensions: "Gıdaya Uygun Koyu Cam Şişe & Emniyetli Kapak",
    };
  }

  if (isFasulye) {
    return {
      harvestStory: `Erzurum İspir'in Çoruh Vadisi çevresindeki mineral zengini topraklarında ve yüksek rakımlı serin ikliminde yetişen coğrafi işaretli İspir Kuru Fasulyesi, ince kabuklu ve çabuk pişen eşsiz dokusuyla Türkiye'nin en seçkin bakliyatıdır.\n\nMevsiminde el ile seçilip güneşte doğal olarak kurutulan taneler, pişerken kabuk atmaz ve kremsi kıvamıyla geleneksel Anadolu mutfağının en özel lezzetini sunar.`,
      altitude: "1400 - 2000 Metre",
      harvestSeason: "Eylül - Ekim",
      ingredients: "%100 Coğrafi İşaretli Erzurum İspir Kuru Fasulyesi",
      nutrients_energy: "333 kcal",
      nutrients_carb: "60.3 g",
      nutrients_protein: "22.5 g",
      nutrients_calcium: "143 mg",
      nutrients_iron: "6.7 mg",
      hmfLevel: "Coğrafi İşaretli • Katkısız & İlaç Kalıntısız",
      ritual: "Pişirmeden bir gece önce soğuk suda bekletilip kısık ateşte yavaşça pişirilmesi önerilir.",
      specsMaterial: "Erzurum / İspir (Coğrafi İşaretli)",
      specsBellows: "Doğal Güneş Kurutması & Eleme Seçimi",
      specsWeight: "%0.0 Katkı ve Koruyucu",
      specsDimensions: "Gıdaya Uygun Kilitli / Vakumlu Paket",
    };
  }

  const isReyhanBaharat =
    lower.includes("reyhan") ||
    lower.includes("kekik") ||
    lower.includes("nane") ||
    lower.includes("baharat") ||
    lower.includes("ıhlamur") ||
    lower.includes("ihlamur") ||
    lower.includes("adaçay") ||
    lower.includes("kuşburnu") ||
    lower.includes("kusburnu") ||
    lower.includes("bitki çay");

  if (isReyhanBaharat) {
    const isReyhan = lower.includes("reyhan");
    return {
      harvestStory: isReyhan
        ? `Erzurum İspir'in serin ve temiz dağ yaylalarında, kimyasal gübre veya ilaç kullanılmadan yetişen mor dağ reyhanları en yoğun aroma döneminde el ile hasat edilir. Yaprakların doğal mor rengini ve uçucu yağlarını kaybetmemesi için doğrudan yakıcı güneşe maruz bırakılmadan, havadar gölgede doğal yöntemle kurutulur.\n\nYüksek antioksidan zenginliği ve keskin ferahlatıcı kokusuyla hem Anadolu mutfağının vazgeçilmez baharatı hem de geleneksel reyhan şerbetinin baş tacıdır.`
        : `Erzurum İspir'in yüksek rakımlı temiz yaylalarında doğal olarak yetişen aromatik dağ bitkileri, en yüksek uçucu yağ döneminde toplanarak renk ve kokusunu koruyacak şekilde havadar gölgede kurutulur.`,
      altitude: "1800 - 2200 Metre",
      harvestSeason: "Temmuz - Ağustos",
      ingredients: isReyhan
        ? "%100 Doğal Kurutulmuş İspir Dağ Reyhanı (Mor Reyhan Yaprağı)"
        : `%100 Doğal Kurutulmuş ${cleanName}`,
      nutrients_energy: "233 kcal",
      nutrients_carb: "47.8 g",
      nutrients_protein: "22.9 g",
      nutrients_calcium: "2240 mg",
      nutrients_iron: "89.8 mg",
      hmfLevel: "Gölgede Doğal Kurutma • %100 Katkısız & İlaç Kalıntısız",
      ritual: isReyhan
        ? "Yemek, çorba ve salatalara el ile ovalanarak serpilebilir; 1 litre kaynar suya 1 yemek kaşığı reyhan ve birkaç damla limonla demlenerek doğal Reyhan Şerbeti hazırlanabilir."
        : "Yemek ve çorbalarda baharat olarak veya kaynar suda 8-10 dakika demlenerek doğal bitki çayı şeklinde tüketilebilir.",
      specsMaterial: "Erzurum / İspir Yaylaları",
      specsBellows: "Renk ve Aromayı Koruyan Havadar Gölgede Doğal Kurutma",
      specsWeight: "%0.0 Katkı, Boya ve Koruyucu",
      specsDimensions: "Işık ve Nem Geçirmeyen Kilitli / Cam Ambalaj",
    };
  }

  const isSutKaymak =
    lower.includes("kaymak") ||
    lower.includes("tereyağ") ||
    lower.includes("tereyag") ||
    lower.includes("peynir") ||
    lower.includes("kaşar") ||
    lower.includes("kasar");

  if (isSutKaymak) {
    const isKaymak = lower.includes("kaymak");
    return {
      harvestStory: isKaymak
        ? `Erzurum İspir'in 2000 metre üzerindeki temiz ve zengin floralı yaylalarında serbest otlayan ineklerin taze sütlerinden geleneksel yöntemlerle elde edilen kuru kaymak, hiçbir katkı, bitkisel yağ veya koruyucu eklenmeden hazırlanır.\n\nYoğun kıvamı, doğal yayla sütü aroması ve besleyici yapısıyla geleneksel Erzurum kahvaltılarının ve yöresel sofraların en özel lezzetlerinden biridir.`
        : `Erzurum İspir'in yüksek yaylalarında doğal otlarla beslenen hayvanların taze sütünden geleneksel mandıra/yayık yöntemleriyle, hiçbir katkı maddesi veya koruyucu eklenmeden üretilir.`,
      altitude: "2000 - 2200 Metre",
      harvestSeason: "Mayıs - Eylül (Yayla Sezonu)",
      ingredients: isKaymak
        ? "%100 Doğal İspir Yayla İnek Sütü Kaymağı (Katkısız & Koruyucusuz)"
        : "%100 Doğal İspir Yayla Sütü (Katkısız & Koruyucusuz)",
      nutrients_energy: isKaymak ? "620 kcal" : "715 kcal",
      nutrients_carb: isKaymak ? "2.1 g" : "0.6 g",
      nutrients_protein: isKaymak ? "4.5 g" : "1.2 g",
      nutrients_calcium: isKaymak ? "95 mg" : "24 mg",
      nutrients_iron: "0.2 mg",
      hmfLevel: "Katkısız & Doğal Yayla Sütü (Soğuk Zincir Analizli)",
      ritual: "Kahvaltı sofralarında bal, pekmez veya taze ekmek eşliğinde tüketilmesi; tüketim öncesinde oda sıcaklığında 10 dakika bekletilmesi önerilir.",
      specsMaterial: "Erzurum / İspir Yaylaları",
      specsBellows: isKaymak ? "Geleneksel Yayla Sütü Kaymak & Doğal Kurutma Yöntemi" : "Geleneksel Yayık / Mandıra Üretimi",
      specsWeight: "%0.0 İlave Şeker, Bitkisel Yağ & Koruyucu",
      specsDimensions: "Gıdaya Uygun Kapalı Kutu (+2°C / +4°C Buzdolabında Saklayınız)",
    };
  }

  const isKuruMeyve =
    lower.includes("aşma") ||
    lower.includes("asma") ||
    lower.includes("kayısı") ||
    lower.includes("kayisi") ||
    lower.includes("dut kurusu") ||
    lower.includes("kuru dut") ||
    lower.includes("erik") ||
    lower.includes("kuru meyve");

  if (isKuruMeyve) {
    return {
      harvestStory: `Erzurum İspir'in yüksek rakımlı bahçelerinden tam olgunluk döneminde toplanan meyveler, hiçbir kükürtleme veya kimyasal işlem uygulanmadan İspir'in berrak yayla güneşinde doğal olarak kurutulur.\n\nDoğal meyve asidi, yoğun aroması ve yüksek lif-potasyum içeriğiyle hem tek başına sağlıklı atıştırmalık hem de geleneksel komposto ve hoşaf tariflerinin vazgeçilmezidir.`,
      altitude: "1800 - 2100 Metre",
      harvestSeason: "Temmuz - Ağustos",
      ingredients: `%100 Doğal Güneş Kurusu ${cleanName} (Kükürtsüz & İlave Şekersiz)`,
      nutrients_energy: "241 kcal",
      nutrients_carb: "62.6 g",
      nutrients_protein: "3.4 g",
      nutrients_calcium: "55 mg",
      nutrients_iron: "2.7 mg",
      hmfLevel: "Kükürtsüz • %100 Doğal Güneş Kurusu",
      ritual: "Gün içi sağlıklı atıştırmalık olarak sade tüketilebilir veya şekersiz doğal komposto/hoşaf ve yöresel etli yemek tariflerinde kullanılabilir.",
      specsMaterial: "Erzurum / İspir",
      specsBellows: "Kükürtsüz Doğal Yayla Güneşi Kurutması",
      specsWeight: "%0.0 İlave Şeker, Glikoz & Kükürt",
      specsDimensions: "Işık ve Nem Geçirmeyen Kilitli Koruyucu Paket",
    };
  }

  const isBal =
    (lower.includes(" bal") || lower.startsWith("bal") || lower.includes("karakovan") || lower.includes("petek")) &&
    !isPestil &&
    !isKome;

  if (isBal) {
    return {
      harvestStory: `Erzurum İspir ve Kaçkar yüksek yaylalarının 2000 metre üzerindeki zengin endemik çiçek florasından elde edilen ham bal, ısıl işlem görmeden ve polenleri süzülmeden doğal haliyle kavanozlanır.`,
      altitude: "2000 - 2500 Metre",
      harvestSeason: "Ağustos - Eylül",
      ingredients: "%100 Ham Süzme İspir Yayla Çiçek Balı (Katkısız & Şekersiz)",
      nutrients_energy: "304 kcal",
      nutrients_carb: "82.4 g",
      nutrients_protein: "0.3 g",
      nutrients_calcium: "6 mg",
      nutrients_iron: "0.4 mg",
      hmfLevel: "< 10 mg/kg (Ham & Isıl İşlemsiz Analiz Raporlu)",
      ritual: "Sabah kahvaltılarında kaymak veya tereyağı eşliğinde tahta kaşıkla tüketilmesi; 45°C üzerindeki kaynar içeceklere karıştırılmaması önerilir.",
      specsMaterial: "Erzurum / İspir Yaylaları",
      specsBellows: "Isıl İşlemsiz Ham Süzme & Doğal Kavanozlama",
      specsWeight: "%0.0 İlave Şeker & Glikoz",
      specsDimensions: "Gıdaya Uygun Cam Kavanoz & Emniyetli Kapak",
    };
  }

  return {
    harvestStory: `${cleanName}, Erzurum İspir'in yüksek rakımlı temiz yaylalarında yetişen %100 doğal hammaddelerden geleneksel yöntemlerle ve güneşin doğal sıcaklığından yararlanılarak özenle üretilir.\n\nİlave şeker, glikoz şurubu veya yapay koruyucu içermeyen bu yöresel lezzet, PEKEFE güvencesiyle doğrudan İspir'den sofranıza ulaştırılır.`,
    altitude: "2000 Metre",
    harvestSeason: "Temmuz - Eylül",
    ingredients: "%100 Doğal İspir Yöresel Hammaddeleri (Katkısız & İlave Şekersiz)",
    nutrients_energy: "310 kcal",
    nutrients_carb: "65.0 g",
    nutrients_protein: "4.5 g",
    nutrients_calcium: "160 mg",
    nutrients_iron: "4.8 mg",
    hmfLevel: "< 10 mg/kg (Katkısız & Analiz Raporlu)",
    ritual: "Oda sıcaklığında taze olarak kahvaltılarda veya ara öğünlerde doğrudan tüketilmesi önerilir.",
    specsMaterial: "Erzurum / İspir",
    specsBellows: "Güneşin Doğal Sıcaklığıyla Geleneksel Kurutma / Yoğunlaştırma",
    specsWeight: "%0.0 İlave Şeker & Glikoz",
    specsDimensions: "Gıdaya Uygun Koruyucu Ambalaj",
  };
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
    )
      .trim()
      .replace(/^["']|["']$/g, "")
      .trim();

    // ── MOD A: MAHSUL HİKAYESİ, BESİN ANALİZİ & TEKNİK SPESİFİKASYON ÜRETİMİ ──
    if (STORY_TARGETS.has(String(targetField))) {
      let storyGeminiError = apiKey.length <= 10 ? "GEMINI_API_KEY tanımlı değil" : "";
      if (apiKey.length > 10) {
        const storyPrompt = `Sen "PEKEFE İspir Yöresel Ürünler" (pekefe.com) markasının Gıda Mühendisi, Gastronomi Hikayecisi ve Ürün Analiz Uzmanısın.

PEKEFE MARKA ANAYASASI (KESİN KURALLAR - ASLA İHLAL ETME):
- PEKEFE ürünleri Erzurum İspir'in yüksek rakımlı (2000m+) temiz vadilerinde ve yaylalarında üretilir.
- Pekmezler yüksek ateşte kaynatılmadan, GÜNEŞİN DOĞAL SICAKLIĞIYLA yoğunlaştırılan %100 doğal İspir dut gün pekmezidir (bu sayede HMF değeri çok düşüktür: < 10 mg/kg).
- Pestil ve kömeler İspir'in temiz dağ havasında ve güneşte kurutulur; ilave şeker, glikoz şurubu veya koruyucu kesinlikle içermez.
- YASAKLI İFADELER: Asla "odun ateşi", "meşe odunu", "bakır kazan", "arı körüğü", "yüksek ateşte kaynatılan" ifadelerini KULLANMA!

ÜRÜN BİLGİLERİ:
- Ürün Adı: ${cleanName}
- Kategori: ${cleanCategory}
- Ürün Açıklaması: ${cleanDesc}
${ingredients ? `- Mevcut İçindekiler Notu: ${String(ingredients).slice(0, 200)}` : ""}
${unit ? `- Birim: ${unit}` : ""}
${variantList ? `- Gramaj / Varyantlar: ${variantList}` : ""}

GÖREV: Bu ürüne özel, TürKomp / gıda bilimi standartlarına uygun GERÇEKÇİ 100g besin değerleri, ikna edici mahsul hikayesi ve teknik spesifikasyon tablosu üret:
- "harvestStory": 2 paragraflık (\\n\\n ile ayrılmış) etkileyici, İspir coğrafyasını ve PEKEFE'nin güneş kurutması/yoğunlaştırması zanaatkarlığını anlatan özgün hikaye.
- "altitude": Gerçekçi İspir rakımı (örn: "2000 - 2200 Metre").
- "harvestSeason": Ürünün gerçek hasat dönemi (örn: "Temmuz - Ağustos" veya "Ağustos - Eylül").
- "ingredients": Ürünün gerçek, sade ve katkısız içindekiler listesi (tek satır).
- "nutrients_energy": 100g için bilimsel gerçekçi enerji (örn: "293 kcal" pekmez, "425 kcal" cevizli köme, "330 kcal" pestil, "22 kcal" sirke).
- "nutrients_carb": 100g için gerçekçi karbonhidrat (örn: "68.0 g").
- "nutrients_protein": 100g için gerçekçi protein (örn: "6.8 g").
- "nutrients_calcium": 100g için gerçekçi kalsiyum (örn: "155 mg").
- "nutrients_iron": 100g için gerçekçi demir (örn: "5.2 mg").
- "hmfLevel": Ürüne uygun analiz/saflık bilgisi (örn: "< 10 mg/kg (Güneşte Yoğunlaştırma - Analiz Raporlu)" veya "Filtresiz & Canlı Sirke Anası ile").
- "ritual": 1-2 cümlelik SADECE bu ürüne özgü gerçekçi tüketim/pişirme/demleme ritüeli önerisi (kuru meyve/aşma için komposto/atıştırmalık, reyhan için şerbet/baharat, fasulye için ıslatma/pişirme, tereyağı için soğuk servis, pekmez için tahin/kahvaltı vb.).
- "specsMaterial": Menşei (örn: "Erzurum / İspir").
- "specsBellows": Ürünün kendi gıda grubuna uygun gerçek üretim/kurutma/işleme yöntemi (PEKEFE anayasasına uygun; pekmezse güneşte doğal yoğunlaştırma, pestil/aşma/kuru meyveyse doğal güneş kurutması, reyhan/bitkiyse gölgede doğal kurutma, sirkese doğal fermantasyon, balsa ham süzme vb.).
- "specsWeight": Ürüne uygun Şeker & Katkı Oranı (örn: "%0.0 İlave Şeker & Koruyucu").
- "specsDimensions": Ürüne uygun Ambalaj & Saklama Özelliği (pekmez/bal/sirke için cam kavanoz/şişe, kuru meyve/pestil/reyhan için ışık ve nem geçirmeyen kilitli/vakumlu ambalaj, tereyağı/peynir için +4°C soğuk zincir ambalaj).
- ÖZEL ÜRÜN KURALI (HORİS / HORES / İSPİR PEYNİR HELVASI): Eğer ürün Horis / Hores / Peynir Helvası ise ASLA tatlı olarak yazma! Horis hafif TUZLU, civil peyniri + süt kaymağı + un + tuz ile hazırlanan, hafif ısıtıldığında lif lif uzayan geleneksel İspir kahvaltılığıdır; süt ve gluten (buğday) alerjeni içerdiğini belirt ve PEKEFE ürününü otomatik "resmî coğrafi işaretli" olarak etiketleme.

Sadece geçerli JSON döndür.`;

        const geminiResult = await callGeminiStructured(apiKey, storyPrompt, STORY_ANALYSIS_RESPONSE_SCHEMA);
        if (geminiResult.data) {
          const p = geminiResult.data;
          return NextResponse.json({
            success: true,
            source: "gemini-ai",
            model: geminiResult.model,
            data: {
              harvestStory: sanitizePekefeText(p.harvestStory || ""),
              altitude: sanitizePekefeText(p.altitude || "2000 Metre"),
              harvestSeason: sanitizePekefeText(p.harvestSeason || "Temmuz - Eylül"),
              ingredients: sanitizePekefeText(p.ingredients || ""),
              nutrients_energy: String(p.nutrients_energy || "").trim(),
              nutrients_carb: String(p.nutrients_carb || "").trim(),
              nutrients_protein: String(p.nutrients_protein || "").trim(),
              nutrients_calcium: String(p.nutrients_calcium || "").trim(),
              nutrients_iron: String(p.nutrients_iron || "").trim(),
              hmfLevel: sanitizePekefeText(p.hmfLevel || ""),
              ritual: sanitizePekefeText(p.ritual || ""),
              specsMaterial: sanitizePekefeText(p.specsMaterial || "Erzurum / İspir"),
              specsBellows: sanitizePekefeText(p.specsBellows || ""),
              specsWeight: sanitizePekefeText(p.specsWeight || "%0.0 İlave Şeker (Sadece Doğal Meyve Şekeri)"),
              specsDimensions: sanitizePekefeText(p.specsDimensions || ""),
            },
          });
        }
        storyGeminiError = geminiResult.error || "Gemini yanıt vermedi";
      }

      return NextResponse.json({
        success: true,
        source: "semantic-rules",
        model: "pekefe-local-rules",
        fallbackReason: storyGeminiError,
        data: buildStoryAnalysisFallback(cleanName, cleanCategory),
      });
    }

    // ── MOD B: GOOGLE SEO, ROZETLER, REÇETE & TÜKETİM REHBERİ ÜRETİMİ ──
    let seoGeminiError = apiKey.length <= 10 ? "GEMINI_API_KEY tanımlı değil" : "";
    if (apiKey.length > 10) {
      const prompt = `Sen "PEKEFE İspir Yöresel Ürünler" (pekefe.com) markasının kıdemli Google SEO, Google Merchant Center ve Gastronomi İçerik Uzmanısın.

PEKEFE MARKA ANAYASASI (KESİN KURALLAR - ASLA İHLAL ETME):
- PEKEFE ürünleri Erzurum İspir'in yüksek rakımlı yaylalarında doğal yollarla üretilir.
- Pekmezler yüksek ateşte kaynatılmadan, GÜNEŞİN DOĞAL SICAKLIĞIYLA yoğunlaştırılan %100 doğal İspir dut gün pekmezidir.
- Pestil ve kömeler İspir'in temiz dağ havasında ve güneşte kurutulur; ilave şeker, glikoz şurubu veya koruyucu kesinlikle içermez.
- HORİS / PEYNİR HELVASI KURALI: Horis (Hores / İspir Peynir Helvası) tatlı DEĞİLDİR; civil peyniri, süt kaymağı, un ve tuzla hazırlanan, hafif ısıtıldığında lif lif uzayan tuzlu geleneksel kahvaltılıktır ("Her helva tatlı değildir!"). Süt ve gluten alerjeni içerir; otomatik "resmî coğrafi işaretli" iddiası KULLANMA.
- YASAKLI İFADELER: Asla "odun ateşi", "meşe odunu", "bakır kazan", "arı körüğü", "yüksek ateşte kaynatılan" ifadelerini KULLANMA!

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
6. "recipeDetails": SADECE bu ürüne ve içindekilerine (örn. karadut, beyaz dut, ceviz, Giresun fındığı, bal, İspir fasulyesi, sirke, tereyağı vb.) ÖZGÜN 2-3 cümlelik imalat reçetesi notu yaz. Ürün pekmezse güneşte doğal yoğunlaştırmayı, pestil/kömeyse güneşte kurutma ve sarım/çekim tekniğini, sirkese doğal fermantasyonu, fasulyeyse hasat/eleme sürecini, balsa yüksek yayla hasadını anlat. Tüm ürünlere aynı kalıp cümleyi YAZMA!
7. "longDescExtra": Erzurum İspir yayla coğrafyası, bu ürünün kendine özgü besin değeri, doku/aroma farkı ve PEKEFE güvencesini anlatan 2-3 cümlelik akıcı ürün detay paragrafı.
8. "usageGuide": Temiz HTML formatında <div> bloğu: <div class="space-y-2 text-sm text-slate-700"><p><strong>Saklama Koşulları:</strong> ...</p><p><strong>Tüketim Önerisi:</strong> ...</p><p><strong>Doğallık & Tazelik Notu:</strong> ...</p></div> — KESİNLİKLE bu ürünün türüne uygun gerçekçi saklama ve tüketim/pişirme önerisi yaz (ör. pestil/köme/fasulye/bal için asla "salatalarda veya ılık su ile" yazma; tereyağı/peynir için +4°C buzdolabı saklama yaz; fasulye için suda bekletme ve kısık ateş pişirme önerisi yaz!).

Sadece geçerli JSON döndür.`;

      const geminiResult = await callGeminiStructured(apiKey, prompt, SEO_RESPONSE_SCHEMA);
      if (geminiResult.data) {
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
      seoGeminiError = geminiResult.error || "Gemini yanıt vermedi";
    }

    // ── PEKEFE Marka Anayasası Uyumlu Ürüne Özel Akıllı SEO Fallback Motoru ──
    const lowerAll = `${cleanName} ${cleanCategory} ${cleanDesc}`.toLowerCase();
    const isKaradut = lowerAll.includes("karadut");
    const isPekmez = lowerAll.includes("pekmez") || lowerAll.includes("özü") || lowerAll.includes("ozu");
    const isKome = lowerAll.includes("köme") || lowerAll.includes("kome") || lowerAll.includes("sucuk");
    const isPestilTatli =
      lowerAll.includes("sarma") ||
      lowerAll.includes("muska") ||
      lowerAll.includes("karışık") ||
      lowerAll.includes("karisik") ||
      lowerAll.includes("fındıklı") ||
      lowerAll.includes("findikli");
    const isPestil = lowerAll.includes("pestil") || isPestilTatli;
    const isSirke = lowerAll.includes("sirke");
    const isFasulye = lowerAll.includes("fasulye") || lowerAll.includes("bakliyat");
    const isBal =
      (lowerAll.includes(" bal") || lowerAll.startsWith("bal") || lowerAll.includes("karakovan") || lowerAll.includes("petek")) &&
      !isPestil &&
      !isKome;
    const isSutUrunu =
      lowerAll.includes("tereyağ") ||
      lowerAll.includes("tereyag") ||
      lowerAll.includes("peynir") ||
      lowerAll.includes("kaymak") ||
      lowerAll.includes("kaşar") ||
      lowerAll.includes("kasar");
    const isDutKurusu =
      lowerAll.includes("dut kurusu") ||
      lowerAll.includes("kuru dut") ||
      lowerAll.includes("kuruyemiş") ||
      lowerAll.includes("ceviz içi") ||
      lowerAll.includes("fındık içi") ||
      lowerAll.includes("aşma") ||
      lowerAll.includes("asma") ||
      lowerAll.includes("kayısı") ||
      lowerAll.includes("kayisi") ||
      lowerAll.includes("erik kurusu") ||
      lowerAll.includes("kuru meyve") ||
      lowerAll.includes("kuru üzüm") ||
      lowerAll.includes("incir kurusu");
    const isTahinRecel =
      lowerAll.includes("tahin") || lowerAll.includes("reçel") || lowerAll.includes("recel") || lowerAll.includes("marmelat");
    const isReyhanBaharat =
      lowerAll.includes("reyhan") ||
      lowerAll.includes("kekik") ||
      lowerAll.includes("nane") ||
      lowerAll.includes("baharat") ||
      lowerAll.includes("ıhlamur") ||
      lowerAll.includes("ihlamur") ||
      lowerAll.includes("adaçay") ||
      lowerAll.includes("kuşburnu") ||
      lowerAll.includes("kusburnu") ||
      lowerAll.includes("bitki çay");
    const isHediyelik =
      lowerAll.includes("hediye") || lowerAll.includes("set") || lowerAll.includes("paket") || lowerAll.includes("kutu");

    const keywordsSet = new Set<string>();
    if (isPekmez) {
      (isKaradut
        ? ["ispir karadut pekmezi", "güneşte karadut gün pekmezi", "katkısız karadut pekmezi", "şekersiz karadut pekmezi", "erzurum karadut pekmezi", "pekefe karadut"]
        : ["ispir dut gün pekmezi", "güneşte yapılan dut pekmezi", "katkısız dut pekmezi", "şekersiz dut pekmezi", "erzurum dut pekmezi", "pekefe gün pekmezi"]
      ).forEach((k) => keywordsSet.add(k));
    } else if (isKome) {
      ["ispir dut kömesi", "cevizli dut kömesi", "ilave şekersiz köme", "doğal cevizli sucuk", "erzurum ispir köme", "pekefe cevizli köme"].forEach((k) => keywordsSet.add(k));
    } else if (isPestil) {
      (isPestilTatli
        ? ["ispir dut pestil sarma", "fındıklı ballı pestil tatlısı", "muska pestil tatlısı", "şekersiz pestil tatlısı", "erzurum pestil çeşitleri", "pekefe pestil"]
        : ["ispir yaprak dut pestili", "doğal dut pestili", "şekersiz dut pestili", "güneşte kurutulmuş pestil", "erzurum dut pestili", "pekefe pestil"]
      ).forEach((k) => keywordsSet.add(k));
    } else if (isSirke) {
      ["doğal dut sirkesi", "fermente ispir dut sirkesi", "sirke analı dut sirkesi", "katkısız ev yapımı sirke", "pekefe dut sirkesi"].forEach((k) => keywordsSet.add(k));
    } else if (isFasulye) {
      ["coğrafi işaretli ispir fasulyesi", "erzurum ispir kuru fasulye", "şeker fasulyesi", "ince kabuklu ispir fasulyesi", "pekefe ispir fasulyesi"].forEach((k) => keywordsSet.add(k));
    } else if (isBal) {
      ["ispir yayla çiçek balı", "ham süzme yayla balı", "katkısız karakovan balı", "erzurum yüksek rakım balı", "pekefe bal"].forEach((k) => keywordsSet.add(k));
    } else if (isSutUrunu) {
      ["erzurum köy tereyağı", "ispir yayla tereyağı", "doğal yöresel peynir", "katkısız yayla süt ürünleri", "pekefe yöresel"].forEach((k) => keywordsSet.add(k));
    } else if (isDutKurusu) {
      ["ispir güneş kurusu beyaz dut", "doğal dut kurusu", "şekersiz kuru meyve", "erzurum dut kurusu", "pekefe dut kurusu"].forEach((k) => keywordsSet.add(k));
    } else if (isReyhanBaharat) {
      (lowerAll.includes("reyhan")
        ? ["ispir dağ reyhanı", "kuru mor reyhan", "doğal reyhan şerbeti", "erzurum dağ reyhanı", "gölgede kurutulmuş reyhan", "pekefe reyhan"]
        : ["ispir yayla baharatları", "doğal kuru dağ bitkileri", "katkısız yöresel baharat", "erzurum bitki çayı", "pekefe yöresel"]
      ).forEach((k) => keywordsSet.add(k));
    } else if (isHediyelik) {
      ["ispir yöresel hediye paketi", "gurme yöresel lezzet seti", "doğal kurumsal hediye kutusu", "pekefe hediyelik lezzetler", "erzurum yöresel set"].forEach((k) => keywordsSet.add(k));
    } else {
      ["ispir yöresel ürünler", "erzurum doğal lezzetler", "katkısız doğal gıda", "ilave şekersiz yöresel", "pekefe ispir"].forEach((k) => keywordsSet.add(k));
    }

    const baseTitleName = cleanName.replace(/^PEKEFE\s+/i, "").trim();
    const seoTitle = smartTrim(`${baseTitleName} | PEKEFE İspir`, 60);
    const seoDesc = smartTrim(
      `${cleanName}: İlave şekersiz, katkısız ve doğal yöntemlerle hazırlanan gerçek Erzurum İspir lezzeti. PEKEFE güvencesiyle taze teslimat.`,
      158
    );
    const badgeText1 = "%100 Katkısız & Doğal";
    const badgeText2 = isPekmez
      ? "Güneşte Gün Pekmezi"
      : isKome || isPestil
        ? "Güneşte Kurutma"
        : isSirke
          ? "Doğal Fermantasyon"
          : isFasulye
            ? "Coğrafi İşaretli"
            : isBal
              ? "Yüksek Rakım Ham Bal"
              : isSutUrunu
                ? "Soğuk Zincir Tazelik"
                : "İspir Yayla Hasadı";

    let recipeDetails = "";
    let storageTip = "";
    let serveTip = "";
    let freshnessNote = "";

    if (isPekmez) {
      recipeDetails = isKaradut
        ? `${cleanName}, Erzurum İspir'in yüksek rakımlı bahçelerinden olgun döneminde toplanan %100 saf karadutların şırasının yüksek ateşte kaynatılmadan, güneşin doğal sıcaklığıyla sabırla yoğunlaştırılmasıyla hazırlanır. İlave şeker, glikoz şurubu veya koruyucu kesinlikle içermez.`
        : `${cleanName}, Erzurum İspir'in yüksek rakımlı vadilerinden toplanan %100 saf beyaz dutların şırasının yüksek ateşte kaynatılmadan, güneşin doğal sıcaklığıyla yoğunlaştırılmasıyla üretilir. Düşük HMF değerini koruyan saf ve katkısız bir gün pekmezidir.`;
      storageTip = "Doğrudan güneş ışığından uzak, serin ve kuru ortamda (+10°C ile +22°C arasında) cam kavanoz kapağı sıkıca kapalı olarak muhafaza ediniz. Kavanozdan alırken temiz ve kuru kaşık kullanınız.";
      serveTip = isKaradut
        ? "Sabah kahvaltılarında sade olarak 1-2 tatlı kaşığı tüketebilir, yoğurt/yulaf kaselerinize ekleyebilir veya çocukların günlük beslenme rutinine doğal destek olarak dahil edebilirsiniz."
        : "Sabah kahvaltılarında sade, taş değirmen tahin ile karıştırarak veya ılık süt/yoğurt eşliğinde günde 1-2 tatlı kaşığı tüketilmesi önerilir.";
      freshnessNote = "%100 katkısız ve ilave şekersiz olduğundan soğuk havalarda doğal kıvam artışı görülebilir; oda sıcaklığında bekletildiğinde akışkanlığını geri kazanır.";
    } else if (isKome) {
      const isDouble = lowerAll.includes("çift") || lowerAll.includes("cift");
      recipeDetails = `${cleanName}, yerli İspir kelebek cevizlerinin pamuk iplere dizilip %100 saf İspir dut şırası ile hazırlanan ilave şekersiz doğal herleye ${isDouble ? "çift çekim (iki kat)" : "tek çekim"} batırılması ve İspir dağ güneşinde doğal kurutulmasıyla üretilir.`;
      storageTip = "Serin, kuru ve güneş görmeyen ortamda, hava almayan ambalajında saklayınız. Yaz aylarında aşırı sıcakta yumuşamaması için serin bir dolapta (+12°C - +18°C) muhafaza edilebilir.";
      serveTip = "Oda sıcaklığında verev dilimleyerek Türk kahvesi ve demli çay yanında ikram edebilir; spor öncesi, yolculukta veya ara öğünlerde doğal enerji atıştırmalığı olarak tüketebilirsiniz.";
      freshnessNote = "Glikoz şurubu ve koruyucu içermez; açıldıktan sonra kurumasını önlemek için paketi sıkıca kapatarak 2-3 hafta içinde tüketilmesi tavsiye edilir.";
    } else if (isPestil) {
      recipeDetails = isPestilTatli
        ? `${cleanName}, güneşte kurutulmuş incecik %100 İspir dut pestilinin içine seçilmiş Giresun fındığı/yerli ceviz ve doğal çiçek balı eklenerek el emeğiyle sarılmasıyla hazırlanır. Rafine şeker, glikoz ve yapay aroma içermez.`
        : `${cleanName}, %100 saf İspir beyaz dut şırasından hazırlanan ilave şekersiz herlenin keten bezlere incecik serilip İspir'in temiz yayla güneşi altında doğal yollarla kurutulmasıyla üretilir.`;
      storageTip = "Nem ve doğrudan güneş ışığından uzak, serin ve kuru ortamda hava almayan paketinde muhafaza ediniz. Açıldıktan sonra ambalaj ağzını kapalı tutarak esnek dokusunu koruyabilirsiniz.";
      serveTip = isPestilTatli
        ? "Oda sıcaklığında Türk kahvesi, çay veya süt yanında sağlıklı tatlı alternatifi olarak ikram edilebilir; misafir sunumları ve gün içi enerji molaları için idealdir."
        : "Sade olarak atıştırmalık tüketebilir ya da içine yerli İspir cevizi, fındık veya kaymak sararak geleneksel yöresel tatlı sunumu hazırlayabilirsiniz.";
      freshnessNote = "Hiçbir koruyucu ve nem tutucu kimyasal içermez; tamamen doğal dut meyvesi yapısından dolayı oda sıcaklığında en ideal yumuşaklıkta servis edilir.";
    } else if (isSirke) {
      recipeDetails = `${cleanName}, olgun İspir dutlarının hiçbir kimyasal hızlandırıcı veya pastörizasyon uygulanmadan, canlı sirke anası ile uzun süreli geleneksel doğal fermantasyon sürecinden geçirilmesiyle üretilir.`;
      storageTip = "Serin, karanlık ve doğrudan güneş ışığı almayan bir yerde cam şişe kapağı sıkıca kapalı olarak saklayınız. Buzdolabında saklanması zorunlu değildir.";
      serveTip = "Salata, meze ve soslarda doğal lezzet verici olarak kullanabilir; isteğe bağlı olarak sabahları bir bardak ılık suya 1 yemek kaşığı ekleyerek tüketebilirsiniz.";
      freshnessNote = "Filtresiz ve pastörize edilmemiş canlı bir üründür; şişe dibinde zamanla tortu veya yeni sirke anası oluşması tamamen doğal fermantasyon göstergesidir.";
    } else if (isFasulye) {
      recipeDetails = `${cleanName}, Erzurum İspir'in mineral zengini Çoruh Vadisi topraklarında yetişen coğrafi işaretli fasulyelerin mevsiminde hasat edilip el ile seçilmesi ve güneşte doğal kurutulmasıyla hazırlanır.`;
      storageTip = "Rutubetsiz, serin, güneş görmeyen bir kilerde bez torba veya hava almayan cam kavanozda muhafaza ediniz. Sıcak ortamlarda uzun süre bekletmeyiniz.";
      serveTip = "Pişirmeden bir gece önce (8-10 saat) oda sıcaklığındaki bol suda ıslatınız. Suyunu süzüp kısık ateşte pişirdiğinizde kabuk atmadan kremsi ve lokum kıvamında pişer.";
      freshnessNote = "Yeni mahsul, ilaçsız ve doğal kurutma bakliyattır; ince kabuklu yapısı sayesinde klasik fasulyelere göre çok daha kısa sürede pişer.";
    } else if (isBal) {
      recipeDetails = `${cleanName}, Erzurum İspir'in 2000 metre üzerindeki zengin endemik flora ve yayla çiçeklerinden arıların doğal olarak topladığı nektarın ısıl işlem görmeden, ham haliyle süzülüp kavanozlanmasıyla elde edilir.`;
      storageTip = "Oda sıcaklığında (+18°C - +24°C), doğrudan güneş ışığından uzak ve kuru bir dolapta kapağı sıkıca kapalı olarak muhafaza ediniz. Buzdolabında saklamayınız.";
      serveTip = "Sabah kahvaltılarında tereyağı veya kaymak eşliğinde tahta kaşıkla tüketilmesi önerilir. Besin enzimlerini korumak için 45°C üzerindeki kaynar içeceklere karıştırmayınız.";
      freshnessNote = "Ham ve pastörize edilmemiş gerçek yayla balı zamanla doğal olarak kristalize (şekerlenme) olabilir; bu durum balın saflığının göstergesidir ve ılık benmari yöntemiyle çözülebilir.";
    } else if (isSutUrunu) {
      recipeDetails = `${cleanName}, İspir'in yüksek yaylalarında doğal otlarla beslenen hayvanların taze sütünden, hiçbir bitkisel yağ, koruyucu veya renklendirici eklenmeden geleneksel yayık/mandıra yöntemleriyle üretilir.`;
      storageTip = "Buzdolabında (+2°C ile +4°C arasında) hava almayan saklama kabında muhafaza ediniz. Uzun süreli saklama için porsiyonlayarak derin dondurucuda (-18°C) saklayabilirsiniz.";
      serveTip = "Kahvaltı sofralarında oda sıcaklığında 10-15 dakika bekleterek aromasını ortaya çıkarabilir; yöresel yemeklerde ve hamur işlerinde eşsiz lezzet için kullanabilirsiniz.";
      freshnessNote = "Katkı maddesi ve koruyucu içermez; üretim tarihinden itibaren soğuk zincir koşullarında taze olarak tüketilmesi önerilir.";
    } else if (isDutKurusu) {
      recipeDetails = `${cleanName}, Erzurum İspir bahçelerinden tam olgunlukta silkelenerek toplanan meyvelerin kükürtleme veya kimyasal işlem görmeden, yayla güneşinde doğal olarak kurutulmasıyla elde edilir.`;
      storageTip = "Serin, kuru ve güneş almayan bir ortamda ağzı kilitli paketinde veya cam kavanozda saklayınız. Nemli ortamlardan uzak tutunuz.";
      serveTip = "Çay ve kahve yanında sağlıklı atıştırmalık olarak sade tüketebilir; yoğurt, yulaf, granola, kek ve kurabiye tariflerinize doğal tatlandırıcı olarak ekleyebilirsiniz.";
      freshnessNote = "Koruyucu ve ilave şeker içermez; mevsiminde doğal kurutulduğu için çıtır dokusunu koruması adına paketi kapalı muhafaza ediniz.";
    } else if (isTahinRecel) {
      recipeDetails = `${cleanName}, özenle seçilmiş doğal hammaddelerin katkısız, glikoz şurupsuz ve koruyucusuz geleneksel yöntemlerle işlenerek cam kavanozlara doldurulmasıyla hazırlanır.`;
      storageTip = "Serin, kuru ve güneş ışığından uzak bir yerde kapağı sıkıca kapalı olarak muhafaza ediniz. Açıldıktan sonra serin ortamda veya buzdolabında saklayınız.";
      serveTip = "Kahvaltı sofralarında sade, İspir gün pekmezi ile karıştırarak veya hamur işi/tatlı tariflerinizde doğal lezzet katmanı olarak tüketebilirsiniz.";
      freshnessNote = "Emülgatör ve koruyucu içermez; doğal yağ ayrışması oluşursa tüketmeden önce temiz bir kaşıkla karıştırmanız yeterlidir.";
    } else if (isReyhanBaharat) {
      const isReyhan = lowerAll.includes("reyhan");
      recipeDetails = isReyhan
        ? `${cleanName}, Erzurum İspir'in temiz dağ yaylalarından en yoğun aroma döneminde toplanan mor reyhan yapraklarının doğal rengini ve uçucu yağlarını kaybetmemesi için havadar gölgede kurutulmasıyla hazırlanır. Boya, aroma veya koruyucu içermez.`
        : `${cleanName}, Erzurum İspir'in yüksek rakımlı yaylalarında doğal olarak yetişen aromatik bitkilerin havadar gölgede kurutulup elenmesiyle katkısız olarak hazırlanır.`;
      storageTip = "Aromasını ve doğal rengini koruması için doğrudan güneş ışığından ve nemden uzak, serin ve kuru ortamda ağzı sıkıca kapalı cam kavanozda veya kilitli ambalajında saklayınız.";
      serveTip = isReyhan
        ? "Çorbalarda, salatalarda, et/tavuk ve yöresel yemeklerde el ile ovalayarak doğal baharat olarak kullanabilir; ayrıca 1 litre kaynar suya 1 yemek kaşığı kuru mor reyhan ve birkaç damla limon ekleyip 10-15 dakika demleyerek ferahlatıcı geleneksel Reyhan Şerbeti veya bitki çayı hazırlayabilirsiniz."
        : "Çorba, salata ve sıcak yemeklerde doğal baharat olarak kullanabilir veya kaynar suda 8-10 dakika demleyerek aromatik bitki çayı şeklinde tüketebilirsiniz.";
      freshnessNote = "%100 doğal ve gölgede kurutulmuş olduğundan yaprakları kullanmadan hemen önce el ile hafifçe ovaladığınızda taze yayla aroması anında açığa çıkar.";
    } else if (isHediyelik) {
      recipeDetails = `${cleanName}, Erzurum İspir'in en seçkin katkısız ve ilave şekersiz yöresel lezzetlerinin PEKEFE ustaları tarafından özenle seçilip şık koruyucu ambalajlarda bir araya getirilmesiyle hazırlanır.`;
      storageTip = "Paket içerisindeki ürünleri doğrudan güneş ışığından uzak, serin ve kuru bir ortamda (+12°C - +22°C) kendi koruyucu ambalajlarında muhafaza ediniz.";
      serveTip = "Bayram, özel gün ve kurumsal hediye sunumlarının yanı sıra çay/kahve saatlerinde ve kahvaltı sofralarında tüm aileyle birlikte keyifle paylaşabilirsiniz.";
      freshnessNote = "Set içindeki tüm ürünler %100 doğal, katkısız ve yeni hasat taze üretimdir; açılan paketlerin hava almayacak şekilde kapatılması önerilir.";
    } else {
      recipeDetails = `${cleanName}, Erzurum İspir'de seçilmiş %100 doğal hammaddelerle, katkısız ve geleneksel yöntemlerle hijyenik koşullarda üretilmiştir. İlave rafine şeker, renklendirici veya koruyucu içermez.`;
      storageTip = "Doğrudan güneş ışığı ve nemden uzak, serin ve kuru ortamda ambalajı sıkıca kapalı olarak muhafaza ediniz.";
      serveTip = "Kahvaltı sofralarında, çay/kahve eşliğinde veya gün içi sağlıklı ara öğünlerinizde güvenle ve keyifle tüketebilirsiniz.";
      freshnessNote = "%100 katkısız ve doğal içerikli olduğundan paketi açıldıktan sonra tazeliğini korumak için hava almayan kapta saklanması tavsiye edilir.";
    }

    const longDescExtra = `${cleanName}, Erzurum İspir'in el değmemiş yüksek yaylalarından elde edilen saf hammaddelerle hazırlanır. PEKEFE güvencesiyle doğrudan İspir'deki üretim tesisimizden sofranıza ulaşan bu lezzet, her yaştan aile bireyi için güvenilir ve besleyici bir doğal tercihtir.`;

    const usageGuide = `<div class="space-y-2 text-sm text-slate-700">
  <p><strong>Saklama Koşulları:</strong> ${storageTip}</p>
  <p><strong>Tüketim Önerisi:</strong> ${serveTip}</p>
  <p><strong>Doğallık & Tazelik Notu:</strong> ${freshnessNote}</p>
</div>`;

    return NextResponse.json({
      success: true,
      source: "semantic-rules",
      model: "pekefe-local-rules",
      fallbackReason: seoGeminiError,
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
