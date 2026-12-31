export interface ProductPillarCard {
  icon: string;
  title: string;
  desc: string;
  color?: string;
}

export interface ProductMicroPillar {
  icon: string;
  label: string;
  iconWrapClass: string;
}

export interface ProductFaqItem {
  q: string;
  a: string;
}

export interface ProductDetailProfile {
  family: string;
  isHmfApplicable: boolean;
  descBadge: { icon: string; label: string };
  storyBadge: { icon: string; label: string; colorClass: string };
  pillars: [ProductPillarCard, ProductPillarCard, ProductPillarCard];
  microPillars: [ProductMicroPillar, ProductMicroPillar];
  analysisRowLabel: string;
  specMethodLabel: string;
  defaultSpecMethod: string;
  defaultSpecSugar: string;
  defaultSpecPackaging: string;
  defaultIngredients: string;
  defaultStoryFallback: string;
  defaultDescFallback: string;
  storageGuidance?: string;
  servingGuidance?: string;
  trustPackagingLine?: string;
}

/** Parses weight string like "850 g", "1 kg", "500 gr", "2.5 Kg" into kilograms for unit-price comparison. */
export function parseVariantWeightKg(label: unknown): number | null {
  const s = String(label || "").toLocaleLowerCase("tr-TR").replace(",", ".").trim();
  if (!s) return null;
  const kgMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo)\b/i);
  if (kgMatch) {
    const val = parseFloat(kgMatch[1]);
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  const gMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:gr|g|gram)\b/i);
  if (gMatch) {
    const val = parseFloat(gMatch[1]) / 1000;
    return Number.isFinite(val) && val > 0 ? val : null;
  }
  return null;
}

function norm(val: unknown): string {
  return String(val || "")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFC");
}

function getAttr(product: any, key: string): string {
  const raw = product?.attributes?.[key] ?? product?.[key];
  return typeof raw === "string" ? raw.trim() : "";
}

/**
 * Resolves product-specific trust pillars, header badges, micro-pillars,
 * and Brand-Constitution-compliant fallback labels for any PEKEFE product.
 *
 * Uses admin-entered/AI-generated `attributes` (Menşei, Üretim Yöntemi, Rakım, Hasat Sezonu)
 * whenever available so each product card stays 100% consistent with its own data.
 */
export function getProductDetailProfile(product: any): ProductDetailProfile {
  const name = product?.name || "PEKEFE Yöresel Ürün";
  const haystack = `${norm(product?.name)} ${norm(product?.categoryDisplay)} ${norm(product?.category)} ${norm(product?.slug)}`;

  const origin = getAttr(product, "specsMaterial") || "Erzurum / İspir";
  const customMethod = getAttr(product, "specsBellows");
  const altitude = getAttr(product, "altitude");
  const harvestSeason = getAttr(product, "harvestSeason");

  const originLine = altitude
    ? `${origin} yöresinin ${altitude} rakımlı yaylalarından özenle seçilen mahsul.`
    : `${origin} yöresinin temiz ve yüksek rakımlı yaylalarından özenle seçilen mahsul.`;

  // 0. İspir Peynir Helvası (Horis / Hores) — Tatlı değil, tuzlu & lifli geleneksel kahvaltılık
  if (/(horis|hores|peynir helvas|peynir helva)/i.test(haystack)) {
    return {
      family: "horis",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "Geleneksel İspir Horis'i" },
      storyBadge: { icon: "local_dining", label: "Tuzlu & Lifli Yöresel Lezzet", colorClass: "text-amber-600" },
      pillars: [
        {
          icon: "verified",
          title: "Tuzlu Geleneksel Helva",
          desc: "Tatlı değil; civil peyniri, süt kaymağı, un ve tuzla hazırlanan yoğun peynir aromalı kahvaltılık.",
        },
        {
          icon: "terrain",
          title: "İspir Mutfak Mirası",
          desc: `${origin} yöresinin nesilden nesile aktarılan özgün kahvaltı kültüründen gelen geleneksel lezzet.`,
          color: "text-secondary",
        },
        {
          icon: "local_dining",
          title: "Sıcak Serviste Lifli Doku",
          desc: customMethod || "Hafif ısıtıldığında tel tel ayrılan, lif lif uzayan karakteristik civil peyniri dokusu.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "Tuzlu Peynir Helvası", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "local_dining", label: "Isıtıldığında Lifli Doku", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Laboratuvar Analizi",
      specMethodLabel: "Geleneksel Hazırlama",
      defaultSpecMethod: "Süt Kaymağı, Un ve Tel Tel Civil Peyniri ile Geleneksel Pişirme",
      defaultSpecSugar: "Tatlı Değil · Hafif Tuzlu (Alerjen: Süt ve Gluten)",
      defaultSpecPackaging: "Gıdaya Uygun Korumalı Ambalaj (Etiket Talimatına Göre Saklayınız)",
      defaultIngredients: "Civil Peyniri, Süt Kaymağı, Un, Tuz (Alerjen: Süt ve Gluten içerir)",
      defaultStoryFallback: `${name}, Erzurum İspir yöresine özgü, klasik tatlı helvalardan farklı olarak tuzlu karakterde hazırlanan geleneksel bir kahvaltılıktır. Süt kaymağı, un ve tel tel ayrılmış civil peynirinin buluşmasıyla hafif ısıtıldığında lif lif uzayan kendine özgü bir doku kazanır.`,
      defaultDescFallback: `${name}, tatlı değil hafif tuzlu karakteri ve ısıtıldığında lif lif uzayan civil peyniri dokusuyla İspir'in geleneksel kahvaltı sofralarının özel lezzetidir.`,
    };
  }

  // 1. Kuru Kaymak / Süt Ürünleri (Tereyağı, Peynir, Kaymak, Süt)
  if (/(kaymak|tereyağ|tereyag|peynir|çökelek|cokelek|lor|süt\b|sut\b|yoğurt|yogurt|ayran)/i.test(haystack)) {
    return {
      family: "dairy",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "%100 Doğal Yayla Sütü" },
      storyBadge: { icon: "air", label: "Geleneksel Yayla Üretimi", colorClass: "text-emerald-600" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Doğal Yayla Sütü",
          desc: "Katkı maddesi, koruyucu veya bitkisel yağ içermez; saf yayla sütünden üretilir.",
        },
        {
          icon: "terrain",
          title: "İspir Yayla Florası",
          desc: `${origin} yüksek rakımlı yaylalarında doğal otlarla beslenen sürülerin sütünden elde edilir.`,
          color: "text-secondary",
        },
        {
          icon: "air",
          title: "Geleneksel Doğal Kurutma",
          desc: customMethod || "Taze yayla sütü kaymağı geleneksel yöntemle doğal ortamda dinlendirilip kurutulur.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "%100 Saf Yayla Sütü", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "air", label: "Geleneksel Kurutma", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Laboratuvar Analizi",
      specMethodLabel: "Üretim & İşleme Yöntemi",
      defaultSpecMethod: "Geleneksel Yayla Sütü İşleme & Doğal Kurutma",
      defaultSpecSugar: "%0.0 İlave Şeker & Bitkisel Yağ",
      defaultSpecPackaging: "Gıdaya Uygun Hava Almayan Koruyucu Ambalaj",
      defaultIngredients: "%100 Doğal İspir Yayla Sütü",
      defaultStoryFallback: `${name}, ${origin} yüksek rakımlı yaylalarında doğal otlarla beslenen hayvanların saf sütünden geleneksel yöntemlerle ve katkısız olarak hazırlanır.`,
      defaultDescFallback: `${name}, ${origin} yaylalarından elde edilen %100 doğal süt ile katkı maddesi ve koruyucu kullanılmadan geleneksel yöntemlerle üretilir.`,
    };
  }

  // 2. Bal / Arı Ürünleri (Karakovan, Çiçek Balı, Polen, Propolis)
  if (/(bal\b|balı|bali|karakovan|petek|polen|propolis|arı sütü|ari sutu)/i.test(haystack)) {
    return {
      family: "honey",
      isHmfApplicable: true,
      descBadge: { icon: "verified", label: "%100 Ham Yayla Balı" },
      storyBadge: { icon: "hive", label: "Ham & Isıl İşlemsiz Hasat", colorClass: "text-amber-500" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Ham & Katkısız Bal",
          desc: "Şeker şurubu, glikoz veya katkı maddesi içermez; doğal enzim ve polen yapısını korur.",
        },
        {
          icon: "terrain",
          title: "Yüksek Rakım Yayla Florası",
          desc: `${origin} ${altitude || "2200+ Metre"} rakımlı yaylalarının zengin endemik kır çiçeklerinden.`,
          color: "text-secondary",
        },
        {
          icon: "hive",
          title: "Pastörize Edilmeden Dolum",
          desc: customMethod || "Yüksek ısıl işlem uygulanmadan ve filtre edilmeden doğal ham haliyle kavanozlanır.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "%100 Ham & Katkısız", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "hive", label: "Isıl İşlemsiz Hasat", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "HMF & Saflık Analizi",
      specMethodLabel: "Hasat & Üretim Yöntemi",
      defaultSpecMethod: "Geleneksel Yayla Arıcılığı (Isıl İşlemsiz Ham Dolum)",
      defaultSpecSugar: "%0.0 İlave Şeker & Glikoz",
      defaultSpecPackaging: "Gıdaya Uygun Cam Kavanoz & Emniyetli Kapak",
      defaultIngredients: "%100 Doğal İspir Yayla Balı",
      defaultStoryFallback: `${name}, ${origin} yüksek rakımlı yaylalarının endemik kır çiçeklerinden geleneksel arıcılık yöntemleriyle, ısıl işlem uygulanmadan hasat edilir.`,
      defaultDescFallback: `${name}, ${origin} yaylalarının zengin florasından elde edilen, pastörize edilmemiş %100 saf ve ham yöresel baldır.`,
    };
  }

  // 3. İspir Fasulyesi / Bakliyat
  if (/(fasulye|bakliyat|nohut|mercimek|bulgur|buğday|bugday|yarma)/i.test(haystack)) {
    return {
      family: "legume",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "Coğrafi İşaretli İspir Mahsulü" },
      storyBadge: { icon: "agriculture", label: "Geleneksel Doğal Tarım", colorClass: "text-emerald-600" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Yerli Ata Tohumu",
          desc: "GDO'suz, katkısız ve doğal tarım yöntemiyle yetiştirilmiş gerçek İspir mahsulüdür.",
        },
        {
          icon: "terrain",
          title: "İspir Yöresi Hasadı",
          desc: `${origin} kireçsiz toprağı ve Çoruh vadisi sularıyla yetişen ince kabuklu taze mahsul.`,
          color: "text-secondary",
        },
        {
          icon: "agriculture",
          title: "Doğal Kurutma & El Seçimi",
          desc: customMethod || "Mevsiminde hasat edilip doğal ortamda kurutulur, tek tek elenerek paketlenir.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "Yerli Ata Tohumu", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "agriculture", label: "Taze Sezon Hasadı", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Laboratuvar Analizi",
      specMethodLabel: "Hasat & Kurutma Yöntemi",
      defaultSpecMethod: "Geleneksel Tarım, Doğal Kurutma & El Seçimi",
      defaultSpecSugar: "Katkısız & İlaç Kalıntısız",
      defaultSpecPackaging: "Neme Karşı Koruyucu Gıda Ambalajı",
      defaultIngredients: "%100 Doğal İspir Şeker Fasulyesi",
      defaultStoryFallback: `${name}, ${origin} kireçsiz topraklarında ata tohumlarıyla yetiştirilip mevsiminde hasat edilen, kolay pişen ve ince kabuklu taze mahsuldür.`,
      defaultDescFallback: `${name}, ${origin} yöresinde doğal tarım yöntemleriyle yetiştirilen, tek tek elenip paketlenmiş taze sezon mahsulüdür.`,
    };
  }

  // 3b. Yerli İspir Cevizi (İnce Kabuklu & İç Ceviz) — Resmî Coğrafi İşaret veya sağlık iddiası kullanmaz
  if (/\bceviz/i.test(haystack) && !/(pestil|köme|kome|sucuk|muska|sarma)/i.test(haystack)) {
    return {
      family: "walnut",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "%100 Yerli İspir Cevizi" },
      storyBadge: { icon: "park", label: "Gölgede Doğal Kurutma", colorClass: "text-emerald-600" },
      pillars: [
        {
          icon: "verified",
          title: "İnce Kabuk & Kolay Açılım",
          desc: "Zorlamadan açılabilen ince kabuk yapısı sayesinde dolgun kelebek içi bütünlüğünü korur.",
        },
        {
          icon: "terrain",
          title: "Çoruh Vadisi Yayla İklimi",
          desc: `${origin} serin yayla ikliminde yetişen yerli ceviz ağaçlarından mevsiminde hasat edilir.`,
          color: "text-secondary",
        },
        {
          icon: "air",
          title: "Doğal Kurutma & Ayıklama",
          desc: customMethod || "Yeşil kabuktan ayrıldıktan sonra gölge ve havalı ortamda kurutulup özenle elenir.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "İnce Kabuklu Yerli Mahsul", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "air", label: "Dolgun & Yağlı Kelebek İç", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Tazelik Seçimi",
      specMethodLabel: "Hasat & Kurutma Yöntemi",
      defaultSpecMethod: "Mevsiminde Hasat, Yeşil Kabuktan Ayırma & Gölgede Kurutma",
      defaultSpecSugar: "%100 Doğal & Katkısız Yerli Ceviz",
      defaultSpecPackaging: "Neme Karşı Koruyucu Gıda Ambalajı",
      defaultIngredients: "%100 Yerli İspir Cevizi",
      defaultStoryFallback: `${name}, Çoruh Vadisi'nin serin yayla ikliminde yetişip mevsiminde hasat edilen, yeşil kabuktan ayrılarak gölge ortamda doğal kurutulan dolgun ve aromatik İspir cevizidir.`,
      defaultDescFallback: `${name}, ince kabuklu yapısı ve doğal yağlı kelebek içiyle ${origin} yöresinden özenle ayıklanmış taze mahsuldür.`,
      storageGuidance: "Kabuklu hâlde serin, kuru ve nemsiz ortamda; iç ceviz olarak kapalı ambalajda buzdolabında saklanması önerilir.",
      servingGuidance: "Kahvaltılarda sade olarak, yöresel hamur işlerinde veya dut pestili/pekmez eşliğinde tüketilebilir.",
    };
  }

  // 4. Dağ Reyhanı / Baharat & Bitki Çayı
  if (/(reyhan|kekik|nane|sumak|baharat|çay\b|cay\b|ıhlamur|ihlamur|adaçayı|adacayi|kuşburnu|kusburnu|kuru ot)/i.test(haystack)) {
    return {
      family: "herb",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "%100 Doğal Dağ Bitkisi" },
      storyBadge: { icon: "spa", label: "Gölgede Doğal Kurutma", colorClass: "text-emerald-600" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Doğal & Aromatik",
          desc: "Boya, koruyucu veya yapay aroma içermez; yalnızca saf yüksek rakım bitki yaprakları.",
        },
        {
          icon: "terrain",
          title: "İspir Dağ Yamaçları",
          desc: `${origin} ${altitude || "1800+ Metre"} rakımlı temiz dağ yamaçlarından mevsiminde elle toplanır.`,
          color: "text-secondary",
        },
        {
          icon: "spa",
          title: "Gölgede Doğal Kurutma",
          desc: customMethod || "Doğal rengini ve uçucu yağ aromasını koruması için doğrudan güneş yerine gölgede kurutulur.",
          color: "text-emerald-600",
        },
      ],
      microPillars: [
        { icon: "eco", label: "%100 Doğal Bitki", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "spa", label: "Gölgede Kurutma", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Saflık Analizi",
      specMethodLabel: "Kurutma & İşleme Yöntemi",
      defaultSpecMethod: "Elle Hasat & Gölgede Doğal Kurutma",
      defaultSpecSugar: "Katkısız, Boyasız & Saf Bitki",
      defaultSpecPackaging: "Işık & Nem Korumalı Kilitli Ambalaj",
      defaultIngredients: `%100 Doğal ${name}`,
      defaultStoryFallback: `${name}, ${origin} yüksek rakımlı yamaçlarından mevsiminde elle toplanıp rengini ve uçucu yağ aromasını kaybetmeden gölgede doğal olarak kurutulur.`,
      defaultDescFallback: `${name}, ${origin} yöresinin doğal florasından özenle toplanıp gölgede kurutulan katkısız, yoğun aromalı yöresel bitkidir.`,
    };
  }

  // 5. Sirke / Doğal Fermantasyon
  if (/(sirke|turşu|tursu|fermente)/i.test(haystack)) {
    return {
      family: "vinegar",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "%100 Doğal Fermantasyon" },
      storyBadge: { icon: "water_drop", label: "Canlı Sirke Analı Fermantasyon", colorClass: "text-amber-600" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Doğal Fermantasyon",
          desc: "Asetik asit, koruyucu veya yapay renklendirici içermez; tamamen doğal meyveden üretilir.",
        },
        {
          icon: "terrain",
          title: "İspir Yöresi Meyveleri",
          desc: originLine,
          color: "text-secondary",
        },
        {
          icon: "water_drop",
          title: "Sabırlı Doğal Dinlendirme",
          desc: customMethod || "Doğal meyvelerin kendi florasıyla uzun süre fermente edilip pastörize edilmeden şişelenir.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "%100 Doğal & Katkısız", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "water_drop", label: "Doğal Fermantasyon", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Asitlik & Kalite Analizi",
      specMethodLabel: "Fermantasyon Yöntemi",
      defaultSpecMethod: "Geleneksel Uzun Süreli Doğal Fermantasyon",
      defaultSpecSugar: "Katkısız & Asetik Asit İlavesiz",
      defaultSpecPackaging: "Gıdaya Uygun Cam Şişe & Emniyetli Kapak",
      defaultIngredients: "%100 Doğal İspir Meyvesi & Kaynak Suyu",
      defaultStoryFallback: `${name}, ${origin} yöresinde olgunlaşan doğal meyvelerin hiçbir hızlandırıcı veya kimyasal eklenmeden sabırla fermente edilmesiyle hazırlanır.`,
      defaultDescFallback: `${name}, geleneksel yöntemle doğal olarak fermente edilmiş, katkısız ve canlı kültürlü yöresel üründür.`,
    };
  }

  // 6. Ekşi Aşma / Kuru Meyve (Kayısı, Dut Kurusu, Erik, Elma, Armut, Üzüm)
  if (/(aşma|asma|kayısı|kayisi|kuru dut|dut kurusu|kuru meyve|kuru erik|kuru elma|kuru armut|üzüm|uzum|incir|kurusu)/i.test(haystack)) {
    return {
      family: "dried_fruit",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "%100 Doğal & Kükürtsüz" },
      storyBadge: { icon: "wb_sunny", label: "Güneşte Doğal Kurutma", colorClass: "text-amber-500" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Kükürtsüz & Katkısız",
          desc: "Kükürt, koruyucu veya ilave şeker içermez; yalnızca olgun yöresel meyvelerden hazırlanır.",
        },
        {
          icon: "terrain",
          title: "İspir Yöresi Hasadı",
          desc: originLine,
          color: "text-secondary",
        },
        {
          icon: "wb_sunny",
          title: "Güneşte Doğal Kurutma",
          desc: customMethod || "Kimyasal işlem görmeden İspir güneşinin doğal sıcaklığında sabırla kurutulur.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "Kükürtsüz & Katkısız", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "wb_sunny", label: "Güneşte Kurutma", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Laboratuvar Analizi",
      specMethodLabel: "Kurutma Yöntemi",
      defaultSpecMethod: "Geleneksel Güneşte Doğal Kurutma (Kükürtsüz)",
      defaultSpecSugar: "%0.0 İlave Şeker & Kükürt",
      defaultSpecPackaging: "Gıdaya Uygun Hava Almayan Koruyucu Paket",
      defaultIngredients: `%100 Doğal Güneşte Kurutulmuş İspir Meyvesi`,
      defaultStoryFallback: `${name}, ${origin} bahçelerinden mevsiminde toplanan olgun meyvelerin kükürtleme yapılmadan İspir güneşinde doğal olarak kurutulmasıyla hazırlanır.`,
      defaultDescFallback: `${name}, katkı maddesi, kükürt ve ilave şeker içermeden güneşte doğal olarak kurutulmuş geleneksel İspir lezzetidir.`,
    };
  }

  // 7. Köme (Cevizli Sucuk)
  if (/(köme|kome|cevizli sucuk|orcik)/i.test(haystack)) {
    return {
      family: "kome",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "%100 Doğal İspir Kömesi" },
      storyBadge: { icon: "wb_sunny", label: "Geleneksel İpe Dizim & Kurutma", colorClass: "text-amber-500" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Doğal İçerik",
          desc: "Glikoz şurubu, yapay tatlandırıcı veya koruyucu içermez; saf dut şırası ve yerli cevizle hazırlanır.",
        },
        {
          icon: "terrain",
          title: "Yerli İspir Cevizi & Dutu",
          desc: originLine,
          color: "text-secondary",
        },
        {
          icon: "wb_sunny",
          title: "Geleneksel İpe Dizim & Kurutma",
          desc: customMethod || "İpe dizili yerli cevizler doğal dut şırası harcına batırılıp İspir havasında kurutulur.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "Glikozsuz & Katkısız", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "wb_sunny", label: "Doğal Kurutma", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Laboratuvar Analizi",
      specMethodLabel: "Üretim Yöntemi",
      defaultSpecMethod: "Geleneksel İpe Dizim, Dut Şırası Banyosu & Doğal Kurutma",
      defaultSpecSugar: "%0.0 İlave Şeker & Glikoz",
      defaultSpecPackaging: "Tazeliği Koruyan Gıdaya Uygun Ambalaj",
      defaultIngredients: "Doğal İspir Dut Şırası, Yerli İspir Cevizi, Doğal Buğday Unu",
      defaultStoryFallback: `${name}, ipe dizilen yerli İspir cevizlerinin saf dut şırası harcına kat kat batırılıp geleneksel yöntemle doğal olarak kurutulmasıyla üretilir.`,
      defaultDescFallback: `${name}, yerli İspir cevizi ve saf dut şırasıyla glikoz şurubu eklenmeden hazırlanan geleneksel yöresel enerji kaynağıdır.`,
    };
  }

  // 8. Pestil
  if (/(pestil|muska|sarma)/i.test(haystack)) {
    return {
      family: "pestil",
      isHmfApplicable: false,
      descBadge: { icon: "verified", label: "%100 Doğal İspir Pestili" },
      storyBadge: { icon: "wb_sunny", label: "Güneşte Serme Kurutma", colorClass: "text-amber-500" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Doğal Meyve Özü",
          desc: "Glikoz şurubu, koruyucu veya yapay aroma içermez; saf dut şırası ve seçkin kuruyemişlerle hazırlanır.",
        },
        {
          icon: "terrain",
          title: "İspir Yöresi Hasadı",
          desc: originLine,
          color: "text-secondary",
        },
        {
          icon: "wb_sunny",
          title: "Güneşte Doğal Serme Kurutma",
          desc: customMethod || "Doğal meyve harcı geleneksel bezlere serilerek güneşin doğal sıcaklığında kurutulur.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "Glikozsuz & Katkısız", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "wb_sunny", label: "Güneşte Serme Kurutma", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Laboratuvar Analizi",
      specMethodLabel: "Üretim Yöntemi",
      defaultSpecMethod: "Geleneksel Beze Serme & Güneşte Doğal Kurutma",
      defaultSpecSugar: "%0.0 İlave Şeker & Glikoz",
      defaultSpecPackaging: "Tazeliği Koruyan Gıdaya Uygun Ambalaj",
      defaultIngredients: "Doğal İspir Dut Şırası, Seçkin Kuruyemiş, Doğal Buğday Unu",
      defaultStoryFallback: `${name}, İspir dutlarının saf şırasından hazırlanan harcın geleneksel bezlere serilip güneşin doğal sıcaklığında kurutulmasıyla elde edilir.`,
      defaultDescFallback: `${name}, glikoz şurubu ve koruyucu kullanılmadan saf dut şırası ile geleneksel yöntemlerle hazırlanan yöresel pestildir.`,
    };
  }

  // 9. Dut Pekmezi / Gün Pekmezi
  if (/(pekmez|gün pekmezi|gun pekmezi|dut şırası|dut sirasi)/i.test(haystack)) {
    return {
      family: "molasses",
      isHmfApplicable: true,
      descBadge: { icon: "verified", label: "%100 Doğal İspir Hasadı" },
      storyBadge: { icon: "wb_sunny", label: "Güneşte Doğal Yoğunlaştırma", colorClass: "text-amber-500" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Doğal İçerik",
          desc: "Katkı maddesi, koruyucu, glikoz şurubu veya ilave şeker içermez.",
        },
        {
          icon: "terrain",
          title: "İspir Yöresi Hasadı",
          desc: originLine,
          color: "text-secondary",
        },
        {
          icon: "wb_sunny",
          title: "Güneşte Doğal Yoğunlaştırma",
          desc: customMethod || "Dut şırası yakılmadan güneşin doğal sıcaklığında sabırla yoğunlaştırılır.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "%100 Doğal & Katkısız", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "wb_sunny", label: "Güneşte Yoğunlaştırma", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "HMF Değeri (Laboratuvar Analizi)",
      specMethodLabel: "Yoğunlaştırma Yöntemi",
      defaultSpecMethod: "Güneşte Doğal Yoğunlaştırma (Geleneksel Gün Pekmezi)",
      defaultSpecSugar: "%0.0 İlave Şeker (Sadece Doğal Meyve Şekeri)",
      defaultSpecPackaging: "Gıdaya Uygun Cam Kavanoz & Vakumlu Kapak",
      defaultIngredients: "%100 Saf İspir Beyaz Dut Şırası",
      defaultStoryFallback: `${name}, ${origin} yüksek rakımlı yaylalarındaki dut ağaçlarından toplanıp yüksek ateşte yakılmadan, güneşin doğal sıcaklığında sabırla yoğunlaştırılarak üretilir.`,
      defaultDescFallback: `${name}, ${origin} yöresinin doğal beyaz dutlarından güneşin doğal sıcaklığında yoğunlaştırılarak elde edilen %100 katkısız geleneksel pekmezdir.`,
    };
  }

  // 10. Reçel / Marmelat
  if (/(reçel|recel|marmelat|ezme)/i.test(haystack)) {
    return {
      family: "jam",
      isHmfApplicable: true,
      descBadge: { icon: "verified", label: "%100 Doğal Meyve İçeriği" },
      storyBadge: { icon: "local_dining", label: "Geleneksel Ev Yapımı Reçete", colorClass: "text-amber-500" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Doğal Meyve",
          desc: "Koruyucu, renklendirici veya glikoz şurubu içermez; yüksek meyve oranıyla hazırlanır.",
        },
        {
          icon: "terrain",
          title: "İspir Yöresi Hasadı",
          desc: originLine,
          color: "text-secondary",
        },
        {
          icon: "local_dining",
          title: "Kontrollü & Yavaş Pişirme",
          desc: customMethod || "Meyvenin doğal rengini, taneli dokusunu ve aromasını koruyacak şekilde özenle hazırlanır.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "Koruyucusuz & Doğal", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "local_dining", label: "Geleneksel Reçete", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Laboratuvar Analizi",
      specMethodLabel: "Üretim Yöntemi",
      defaultSpecMethod: "Geleneksel Kontrollü Pişirme & Vakumlu Dolum",
      defaultSpecSugar: "Glikoz Şurupsuz & Katkısız",
      defaultSpecPackaging: "Gıdaya Uygun Cam Kavanoz & Vakumlu Kapak",
      defaultIngredients: "%100 Doğal Yöresel Meyve",
      defaultStoryFallback: `${name}, ${origin} yöresinde mevsiminde toplanan taze meyvelerden glikoz şurubu ve koruyucu eklenmeden geleneksel reçeteyle hazırlanır.`,
      defaultDescFallback: `${name}, mevsiminde toplanan doğal meyvelerle koruyucu ve yapay aroma kullanılmadan üretilen yöresel lezzettir.`,
    };
  }

  // 11. Hediyelik / Paket / Set
  if (/(set\b|paket|hediyelik|sepet|kutu|kombin)/i.test(haystack)) {
    return {
      family: "gift_set",
      isHmfApplicable: false,
      descBadge: { icon: "card_giftcard", label: "Özel PEKEFE Yöresel Seçkisi" },
      storyBadge: { icon: "card_giftcard", label: "Özenli Hediye Sunumu", colorClass: "text-amber-500" },
      pillars: [
        {
          icon: "verified",
          title: "%100 Katkısız Seçki",
          desc: "Setteki tüm ürünler katkı maddesi, koruyucu ve glikoz şurubu içermeden hazırlanır.",
        },
        {
          icon: "terrain",
          title: "İspir Yöresi Hasadı",
          desc: originLine,
          color: "text-secondary",
        },
        {
          icon: "card_giftcard",
          title: "Özenli Yöresel Sunum",
          desc: customMethod || "Taze mahsuller darbeye dayanıklı şık koruyucu ambalajıyla özenle paketlenir.",
          color: "text-amber-500",
        },
      ],
      microPillars: [
        { icon: "eco", label: "%100 Katkısız Seçki", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
        { icon: "card_giftcard", label: "Özel Hediye Kutusu", iconWrapClass: "bg-amber-500/10 text-amber-600" },
      ],
      analysisRowLabel: "Kalite & Laboratuvar Analizi",
      specMethodLabel: "Hazırlama & Paketleme",
      defaultSpecMethod: "Taze Sezon Seçkisi & Özel Koruyucu Paketleme",
      defaultSpecSugar: "%0.0 İlave Şeker & Glikoz",
      defaultSpecPackaging: "Özel PEKEFE Hediye Kutusu & Koruyucu Ambalaj",
      defaultIngredients: "İspir Yöresi %100 Doğal & Katkısız Seçkin Ürünler",
      defaultStoryFallback: `${name}, ${origin} yöresinin en seçkin doğal lezzetlerini bir araya getiren katkısız ve taze sezon PEKEFE özel seçkisidir.`,
      defaultDescFallback: `${name}, sevdikleriniz veya sofranız için İspir'in katkısız doğal ürünlerinden özenle hazırlanmış özel pakettir.`,
    };
  }

  // 12. Genel İspir Yöresel Ürün (default — never mentions dut şırası!)
  return {
    family: "general",
    isHmfApplicable: false,
    descBadge: { icon: "verified", label: "%100 Doğal İspir Mahsulü" },
    storyBadge: { icon: "eco", label: "Geleneksel Yöresel Üretim", colorClass: "text-emerald-600" },
    pillars: [
      {
        icon: "verified",
        title: "%100 Doğal İçerik",
        desc: "Katkı maddesi, koruyucu veya yapay aroma içermez; saf yöresel hammaddelerden hazırlanır.",
      },
      {
        icon: "terrain",
        title: "İspir Yöresi Hasadı",
        desc: harvestSeason
          ? `${origin} yöresinden ${harvestSeason} sezonunda özenle hazırlanan doğal mahsul.`
          : originLine,
        color: "text-secondary",
      },
      {
        icon: "eco",
        title: "Geleneksel Yöresel Üretim",
        desc: customMethod || "Doğal dokusu, besin değeri ve özgün aroması korunarak geleneksel yöntemlerle hazırlanır.",
        color: "text-amber-500",
      },
    ],
    microPillars: [
      { icon: "eco", label: "%100 Doğal & Katkısız", iconWrapClass: "bg-emerald-500/10 text-emerald-600" },
      { icon: "terrain", label: "İspir Yöresel Üretim", iconWrapClass: "bg-amber-500/10 text-amber-600" },
    ],
    analysisRowLabel: "Kalite & Laboratuvar Analizi",
    specMethodLabel: "Üretim & İşleme Yöntemi",
    defaultSpecMethod: "Geleneksel Yöresel Doğal Üretim",
    defaultSpecSugar: "Katkısız & Doğal İçerik",
    defaultSpecPackaging: "Gıdaya Uygun Koruyucu Ambalaj",
    defaultIngredients: "%100 Doğal İspir Yöresel Hammaddeleri",
    defaultStoryFallback: `${name}, ${origin} yöresinin doğal ve katkısız hammaddelerinden geleneksel yöntemlerle özenle hazırlanarak sofranıza ulaştırılır.`,
    defaultDescFallback: `${name}, ${origin} yöresinden katkı maddesi ve koruyucu kullanılmadan hazırlanan %100 doğal PEKEFE lezzetidir.`,
  };
}

/**
 * Returns objection-handling FAQs tailored to the resolved product family,
 * strictly grounded in PEKEFE Brand Constitution & Product Truth guidelines.
 */
export function getProductFaqList(product: any): ProductFaqItem[] {
  const profile = getProductDetailProfile(product);
  const commonShipping: ProductFaqItem = {
    q: "Siparişim kaç günde ve nasıl kargolanır?",
    a: "Saat 15:00'e kadar verilen siparişler aynı iş günü özenle darbe ve sızmaya karşı korumalı ambalajlarla hazırlanarak kargoya teslim edilir.",
  };

  switch (profile.family) {
    case "molasses":
      return [
        {
          q: "Gerçek dut pekmezi neden boğazı yakmaz?",
          a: "PEKEFE İspir Dut Gün Pekmezi yüksek alevde yakılmadan İspir güneşinin doğal sıcaklığında sabırla yoğunlaştırıldığı için yanık tat bırakmaz; akışkan ve kadifemsi bir aroma sunar.",
        },
        {
          q: "Pekmeze ilave şeker veya glikoz şurubu ekleniyor mu?",
          a: "Hayır. Yalnızca İspir beyaz dutlarının doğal öz şırasından hazırlanır; ilave şeker, glikoz şurubu, kıvam artırıcı veya koruyucu içermez.",
        },
        {
          q: "Kavanozu açtıktan sonra nerede saklamalıyım?",
          a: "Doğrudan güneş ışığı almayan, serin ve kuru bir mutfak dolabında oda sıcaklığında muhafaza edilmesi; servis sırasında kuru ve temiz (tercihen ahşap/seramik) kaşık kullanılması önerilir.",
        },
        commonShipping,
      ];

    case "pestil":
      return [
        {
          q: "İspir Dut Pestili içinde ilave şeker, glikoz şurubu veya boya var mı?",
          a: "Hayır. Yalnızca doğal İspir beyaz dut şırası, süt ve doğal buğday unu ile (cevizli çeşitlerde yerli ceviz içi ilavesiyle) hazırlanır; rafine şeker, glikoz şurubu veya yapay renklendirici içermez.",
        },
        {
          q: "Dut pestili nasıl kurutulur ve alerjen içeriği nedir?",
          a: "Dut şırası geleneksel bezler üzerine ince katman halinde serilerek İspir'in temiz dağ havasında güneş ışığıyla kurutulur. Kıvam için süt ve doğal buğday unu (glüten), cevizli çeşitlerde ise ceviz içi içerir.",
        },
        {
          q: "Pestili tazeliğini koruyarak nasıl saklamalıyım?",
          a: "Doğrudan güneş ışığı almayan, serin ve kuru bir ortamda kendi ambalajında veya hava almayan kapalı bir kapta muhafaza etmeniz önerilir.",
        },
        commonShipping,
      ];

    case "kome":
      return [
        {
          q: "Cevizli Dut Kömesi glikoz şurubu veya rafine şeker içerir mi?",
          a: "Hayır. İpe dizilen yerli İspir cevizlerinin, doğal İspir beyaz dut şırası, süt ve doğal buğday unundan oluşan geleneksel herle harcına batırılmasıyla hazırlanır; ilave şeker veya glikoz şurubu kullanılmaz.",
        },
        {
          q: "Tek Çekim ve Çift Çekim Köme arasındaki fark nedir?",
          a: "Çift çekim kömede ipe dizili cevizler geleneksel dut herlesine iki aşamalı batırılarak kurutulur; böylece dış meyve katmanı daha dolgun ve yoğun dut aromalı bir yapı kazanır.",
        },
        {
          q: "Kömede alerjen bulunur mu ve nasıl saklanmalıdır?",
          a: "Yerli ceviz, süt ve doğal buğday unu (glüten) içerir. Serin, kuru ve doğrudan güneş görmeyen bir ortamda ağzı kapalı ambalajında saklanmalıdır.",
        },
        commonShipping,
      ];

    case "legume":
      return [
        {
          q: "İspir Şeker Fasulyesi pişerken neden kabuk atmaz?",
          a: "Çoruh Vadisi'nin kireçsiz mineral suları ve kumlu vadi topraklarında yetişen yerli ata tohumlarının zarı son derece incedir; dağılmadan kısa sürede kremamsı kıvamda pişer.",
        },
        {
          q: "Pişirmeden önce ıslatmak gerekir mi?",
          a: "Klasik bakliyatlara kıyasla çok hızlı pişer; dilerseniz birkaç saat önceden soğuk suda bekleterek pişirme süresini daha da kısaltabilir ve tanelerin bütünlüğünü koruyabilirsiniz.",
        },
        {
          q: "Yeni mahsul fasulyeyi nasıl muhafaza etmeliyim?",
          a: "Doğrudan güneş görmeyen, serin, kuru ve nemsiz bir ortamda ağzı kapalı cam kavanoz veya bez torbada uzun süre tazeliğini koruyarak saklayabilirsiniz.",
        },
        commonShipping,
      ];

    case "walnut":
      return [
        {
          q: "İspir cevizi kıracak olmadan gerçekten açılır mı?",
          a: "Evet. İnce dış kabuğu ve kolay ayrılan iç zar yapısı sayesinde çoğu tanede ek kırma aletine gerek kalmadan yalnızca el baskısıyla kelebek iç bütünlüğünü bozmadan açılabilir.",
        },
        {
          q: "İspir cevizi neden dolgun ve açık renklidir?",
          a: "Çoruh Vadisi'nin serin yayla ikliminde olgunlaşan mahsul, yeşil kabuktan ayrıldıktan sonra yakıcı güneşte karartılmadan havalı gölge ortamda kurutulur ve özenle elenir.",
        },
        {
          q: "Cevizin acılaşmaması için saklama koşulu nedir?",
          a: "Kabuklu cevizi serin, kuru ve nemsiz ortamda muhafaza edebilir; kabuğundan ayıkladığınız iç cevizi hava almayan kapalı kapta buzdolabında uzun süre taze tutabilirsiniz.",
        },
        commonShipping,
      ];

    case "horis":
      return [
        {
          q: "İspir Peynir Helvası (Horis) tatlı mı yoksa tuzlu mu?",
          a: "Tatlı değildir. Klasik tatlı helvalardan tamamen farklı olarak civil peyniri, süt kaymağı, un ve tuz ile hazırlanan; hafif tuzlu, yoğun peynir aromalı geleneksel bir İspir kahvaltılığıdır.",
        },
        {
          q: "Sofrada en ideal nasıl servis edilir?",
          a: "Tavada kısık ateşte hafifçe ısıtıldığında içindeki tel tel civil peyniri eriyerek lif lif uzar; yanında sıcak kete veya taze ekmekle servis edilmesi tavsiye edilir.",
        },
        commonShipping,
      ];

    case "dairy":
      return [
        {
          q: "Kuru Kaymak nedir, kahvaltıda nasıl tüketilir?",
          a: "İspir yayla sütünden hazırlanan taze kaymağın geleneksel yöntemle dinlendirilip kurutulmuş katmanlı halidir; bal, dut pekmezi veya sıcak ekmek üzerinde gevrek ve yoğun süt aromasıyla tüketilir.",
        },
        {
          q: "İçeriğinde bitkisel yağ veya koruyucu bulunur mu?",
          a: "Hayır. Yalnızca yayla sütünden elde edilen doğal süt yağı ve kaymağı içerir; katkı maddesi, koruyucu veya bitkisel yağ ilavesi yapılmaz.",
        },
        commonShipping,
      ];

    case "honey":
      return [
        {
          q: "Doğal ham bal zamanla neden donar (kristalleşir)?",
          a: "Isıl işlem görmemiş ve filtre edilmemiş gerçek çiçek balının doğal glukoz/fruktoz dengesi soğuk ortamlarda zamanla kristalleşebilir; bu saflığının doğal göstergesidir. Ilık su banyosunda (40°C'yi aşmadan) tekrar akışkan hâle gelebilir.",
        },
        {
          q: "Pastörize ediliyor mu?",
          a: "Hayır. İspir yüksek rakım yaylalarından sağılan ham bal yüksek ısıl işleme tabi tutulmadan doğal haliyle kavanozlanır.",
        },
        commonShipping,
      ];

    default:
      return [
        {
          q: "Ürünlerde katkı maddesi, glikoz şurubu veya boya var mı?",
          a: "Hayır. PEKEFE ürünlerinin tamamı doğrulanmış geleneksel yöntemlerle, koruyucu, renklendirici ve glikoz şurubu eklenmeden hazırlanır.",
        },
        {
          q: "En uygun saklama koşulları nelerdir?",
          a: "Ürünün ambalajındaki talimatlara uygun olarak serin, kuru ve doğrudan güneş ışığı almayan ortamda muhafaza edilmesi önerilir.",
        },
        commonShipping,
      ];
  }
}
