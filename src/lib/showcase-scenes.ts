export interface ShowcaseHarvestStage {
  id: number;
  code: string;
  shortTab: string;
  title: string;
  detail: string;
}

export interface ShowcaseMediaItem {
  id: string;
  type: "image" | "video";
  url: string;
  caption?: string;
  poster?: string;
}

export interface ShowcasePropItem {
  id: string;
  src: string;
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

export interface ShowcaseScene {
  id?: string;
  num: string;
  key: string;
  wordmark: string;
  eyebrow: string;
  titleTop: string;
  titleBottom: string;
  italicTagline: string;
  desc: string;
  chips: string[];
  harvestStages: ShowcaseHarvestStage[];
  cutoutSrc: string;
  cutoutAspectClass?: string;
  heroVideoSrc?: string;
  heroVideoPoster?: string;
  canvasBg: string;
  floodHex: string;
  waveHex: string;
  inkHex: string;
  mutedHex: string;
  glassBg: string;
  glassBorder: string;
  ctaBgHex: string;
  ctaTextHex: string;
  isDark?: boolean;
  storyImgSrc: string;
  storyImgCaption: string;
  storyMedia?: ShowcaseMediaItem[];
  floatingProps?: ShowcasePropItem[];
  fallbackSpecs: { label: string; value: string }[];
  matchKeywords: string[];
  excludeKeywords?: string[];
  productId?: string;
  fallbackHref?: string;
  fallbackProduct?: any;
  active?: boolean;
}

export interface ShowcaseThemePreset {
  id: string;
  label: string;
  canvasBg: string;
  floodHex: string;
  waveHex: string;
  inkHex: string;
  mutedHex: string;
  glassBg: string;
  glassBorder: string;
  ctaBgHex: string;
  ctaTextHex: string;
  isDark?: boolean;
}

export const SHOWCASE_THEME_PRESETS: ShowcaseThemePreset[] = [
  {
    id: "amber-linen",
    label: "Kehribar & Keten (Açık)",
    canvasBg: "linear-gradient(155deg, #EAE3D2 0%, #DDD3BC 100%)",
    floodHex: "#A86622",
    waveHex: "#C58B32",
    inkHex: "#261E18",
    mutedHex: "rgba(38, 30, 24, 0.80)",
    glassBg: "rgba(252, 249, 243, 0.94)",
    glassBorder: "rgba(38, 30, 24, 0.14)",
    ctaBgHex: "#261E18",
    ctaTextHex: "#FFFFFF",
    isDark: false,
  },
  {
    id: "bordo-ruby",
    label: "Bordo Yakut (Açık Gül)",
    canvasBg: "linear-gradient(155deg, #EFE1E3 0%, #DEC3C8 100%)",
    floodHex: "#6B1D2F",
    waveHex: "#7A1D35",
    inkHex: "#36121A",
    mutedHex: "rgba(54, 18, 26, 0.80)",
    glassBg: "rgba(253, 248, 249, 0.94)",
    glassBorder: "rgba(54, 18, 26, 0.14)",
    ctaBgHex: "#4A1220",
    ctaTextHex: "#FFFFFF",
    isDark: false,
  },
  {
    id: "walnut-craft",
    label: "Ceviz & Toprak (Açık)",
    canvasBg: "linear-gradient(155deg, #EDE3D6 0%, #DAC7B2 100%)",
    floodHex: "#5C3A24",
    waveHex: "#734B30",
    inkHex: "#2F1D12",
    mutedHex: "rgba(47, 29, 18, 0.80)",
    glassBg: "rgba(253, 250, 246, 0.94)",
    glassBorder: "rgba(47, 29, 18, 0.15)",
    ctaBgHex: "#3A2416",
    ctaTextHex: "#FFFFFF",
    isDark: false,
  },
  {
    id: "stone-bean",
    label: "Taş & Mürdüm Benek (Açık)",
    canvasBg: "linear-gradient(155deg, #ECE5D8 0%, #DDD2BE 100%)",
    floodHex: "#6E473B",
    waveHex: "#8C624A",
    inkHex: "#241A15",
    mutedHex: "rgba(36, 26, 21, 0.80)",
    glassBg: "rgba(253, 250, 245, 0.94)",
    glassBorder: "rgba(36, 26, 21, 0.14)",
    ctaBgHex: "#3B231A",
    ctaTextHex: "#FFFFFF",
    isDark: false,
  },
  {
    id: "cream-gold",
    label: "Krem & Altın Kaymak (Açık)",
    canvasBg: "linear-gradient(155deg, #F3EBDC 0%, #E4D4B7 100%)",
    floodHex: "#A8792A",
    waveHex: "#B88635",
    inkHex: "#281E12",
    mutedHex: "rgba(40, 30, 18, 0.80)",
    glassBg: "rgba(254, 251, 246, 0.94)",
    glassBorder: "rgba(40, 30, 18, 0.14)",
    ctaBgHex: "#332414",
    ctaTextHex: "#FFFFFF",
    isDark: false,
  },
  {
    id: "obsidian-gold",
    label: "Gece Abanoz & Altın (Koyu)",
    canvasBg: "linear-gradient(155deg, #251C14 0%, #140F0B 100%)",
    floodHex: "#C98A28",
    waveHex: "#C98A28",
    inkHex: "#F7EFE0",
    mutedHex: "rgba(247, 239, 224, 0.82)",
    glassBg: "rgba(28, 22, 16, 0.90)",
    glassBorder: "rgba(229, 186, 109, 0.24)",
    ctaBgHex: "#F5ECD8",
    ctaTextHex: "#1E160E",
    isDark: true,
  },
];

export const DEFAULT_SHOWCASE_SCENES: ShowcaseScene[] = [
  {
    id: "scene-gun-pekmezi",
    num: "01",
    key: "gun-pekmezi",
    wordmark: "PEKMEZ",
    eyebrow: "ÇORUH VADİSİ · NO. 01",
    titleTop: "İspir Gün",
    titleBottom: "Pekmezi",
    italicTagline: "Gerçek dut pekmezi boğazı yakmaz; ateşi değil, İspir güneşini taşır.",
    desc: "Hasavan bezine toplanan beyaz dutların saf şırası yüksek alevde kaynatılmadan İspir güneşinde sabırla yoğunlaşır; kahvaltı kaşığında kadifemsi bir akış bırakır.",
    chips: ["Hasavan Hasadı", "%100 Beyaz Dut Şırası", "İlave Şekersiz"],
    harvestStages: [
      {
        id: 0,
        code: "01 · Hasavan",
        shortTab: "01 · Hasat",
        title: "Keten Beze Özenli Hasat",
        detail: "İspir'in olgun beyaz dutları toprağa değmeden dokuma hasavan bezine silkelenir.",
      },
      {
        id: 1,
        code: "02 · Öz Şıra",
        shortTab: "02 · Şıra",
        title: "Aynı Gün Saf Şıra",
        detail: "Taze beyaz dutlar bekletilmeden yıkanıp sıkılır; ilave şeker ve koruyucu içermez.",
      },
      {
        id: 2,
        code: "03 · Güneş",
        shortTab: "03 · Kıvam",
        title: "Güneşte Doğal Yoğunlaşma",
        detail: "Yüksek alevde yakılmadan İspir güneşinin doğal sıcaklığında kehribar kıvamına gelir.",
      },
    ],
    cutoutSrc: "/cutouts/pekmez-jar.webp",
    cutoutAspectClass: "w-[116px] h-[218px] sm:w-[230px] sm:h-[450px] xl:w-[250px] xl:h-[485px] 2xl:w-[275px] 2xl:h-[530px]",
    canvasBg: "linear-gradient(155deg, #EAE3D2 0%, #DDD3BC 100%)",
    floodHex: "#A86622",
    waveHex: "#C58B32",
    inkHex: "#261E18",
    mutedHex: "rgba(38, 30, 24, 0.80)",
    glassBg: "rgba(252, 249, 243, 0.94)",
    glassBorder: "rgba(38, 30, 24, 0.14)",
    ctaBgHex: "#261E18",
    ctaTextHex: "#FFFFFF",
    storyImgSrc: "/uploads/ispir-saf-beyaz-dut-toplama.webp",
    storyImgCaption: "2200m İspir Beyaz Dut Hasadı",
    storyMedia: [
      {
        id: "pekmez-media-1",
        type: "image",
        url: "/uploads/ispir-saf-beyaz-dut-toplama.webp",
        caption: "2200m İspir Beyaz Dut Hasadı",
      },
    ],
    fallbackSpecs: [
      { label: "Menşei", value: "İspir / Erzurum" },
      { label: "Yöntem", value: "Güneşte Yoğunlaşma" },
      { label: "İçindekiler", value: "%100 Beyaz Dut Şırası" },
      { label: "Saflık", value: "İlave Şekersiz · Katkısız" },
    ],
    matchKeywords: ["dut pekmezi", "gün pekmezi"],
    excludeKeywords: ["karadut"],
    active: true,
  },
  {
    id: "scene-karadut",
    num: "02",
    key: "karadut",
    wordmark: "KARADUT",
    eyebrow: "YABANİ KARADUT ÖZÜ · NO. 02",
    titleTop: "İspir Karadut",
    titleBottom: "Pekmezi",
    italicTagline: "Rengini boyadan değil, İspir'in yabani dağ karadutunun özünden alır.",
    desc: "Her koyu mor kavanoz gerçek karadut özü sunmaz; ilave şeker, glikoz ve renklendirici eklenmeden meyvenin derin yakut aroması şeffaf cam kavanozda korunur.",
    chips: ["Yabani Karadut", "Cam Kavanoz", "%0 İlave Şeker"],
    harvestStages: [
      {
        id: 0,
        code: "01 · Bahçe",
        shortTab: "01 · Bahçe",
        title: "Temmuz–Ağustos Hasadı",
        detail: "İspir dağ bahçelerinin tam olgunlaşmış yabani karadutları mevsiminde özenle toplanır.",
      },
      {
        id: 1,
        code: "02 · Özüt",
        shortTab: "02 · Özüt",
        title: "İlave Şekersiz Özüt",
        detail: "Glikoz şurubu, kıvam artırıcı veya boya olmadan karadutun kendi doğal özü işlenir.",
      },
      {
        id: 2,
        code: "03 · Sunum",
        shortTab: "03 · Sunum",
        title: "Sofra & Ferah Eşleşme",
        detail: "Kahvaltıda sade, süzme yoğurt üzerinde veya soğuk suyla karadut içeceği olarak sunulur.",
      },
    ],
    cutoutSrc: "/cutouts/karadut-jar.webp",
    cutoutAspectClass: "w-[136px] h-[206px] sm:w-[250px] sm:h-[380px] xl:w-[268px] xl:h-[408px] 2xl:w-[295px] 2xl:h-[450px]",
    canvasBg: "linear-gradient(155deg, #EFE1E3 0%, #DEC3C8 100%)",
    floodHex: "#6B1D2F",
    waveHex: "#7A1D35",
    inkHex: "#36121A",
    mutedHex: "rgba(54, 18, 26, 0.80)",
    glassBg: "rgba(253, 248, 249, 0.94)",
    glassBorder: "rgba(54, 18, 26, 0.14)",
    ctaBgHex: "#4A1220",
    ctaTextHex: "#FFFFFF",
    storyImgSrc: "/uploads/ispir_hikayemiz_ilhan_efe_karadut.jpg",
    storyImgCaption: "Yabani İspir Karadut Bahçesi",
    storyMedia: [
      {
        id: "karadut-media-1",
        type: "image",
        url: "/uploads/ispir_hikayemiz_ilhan_efe_karadut.jpg",
        caption: "Yabani İspir Karadut Bahçesi",
      },
    ],
    fallbackSpecs: [
      { label: "Menşei", value: "İspir / Erzurum" },
      { label: "Sezon", value: "Temmuz – Ağustos" },
      { label: "İçindekiler", value: "Karadut Özü (Katkısız)" },
      { label: "Saflık", value: "İlave Şekersiz · Cam Kavanoz" },
    ],
    matchKeywords: ["karadut pekmezi", "karadut"],
    active: true,
  },
  {
    id: "scene-kome",
    num: "03",
    key: "kome",
    wordmark: "KÖME",
    eyebrow: "ZANAAT SERİSİ · NO. 03",
    titleTop: "Çift Çekim",
    titleBottom: "Cevizli Köme",
    italicTagline: "Glikozla sertleşen sucukları unutun; pamuk ipte çift kat dut herlesi taşır.",
    desc: "İnce kabuklu yerli İspir cevizleri pamuk ipe dizilir; beyaz dut şırası, süt ve un harcına iki kez daldırılıp dağ rüzgârında yumuşak ve dengeli kıvamına kavuşur.",
    chips: ["Çift Çekim Kaplama", "Yerli İspir Cevizi", "İlave Şekersiz"],
    harvestStages: [
      {
        id: 0,
        code: "01 · İp & Ceviz",
        shortTab: "01 · Ceviz",
        title: "İpe Dizili İspir Cevizi",
        detail: "Özenle kırılan tam yerli İspir cevizleri geleneksel yöntemle pamuk ipe tek tek dizilir.",
      },
      {
        id: 1,
        code: "02 · Çift Çekim",
        shortTab: "02 · Kaplama",
        title: "İki Kat Dut Herlesi",
        detail: "Dut şırası, süt ve unla hazırlanan sıcak herleye iki kez çekilerek dolgun doku kazanır.",
      },
      {
        id: 2,
        code: "03 · Kurutma",
        shortTab: "03 · Rüzgâr",
        title: "Doğal Hava Kurutması",
        detail: "Glikoz şurubu eklenmeden İspir'in nemsiz yayla rüzgârında asılarak dinlendirilir.",
      },
    ],
    cutoutSrc: "/cutouts/kome-cift-cekim.webp",
    cutoutAspectClass: "w-[268px] h-[130px] sm:w-[390px] sm:h-[182px] xl:w-[425px] xl:h-[198px] 2xl:w-[480px] 2xl:h-[224px]",
    canvasBg: "linear-gradient(155deg, #EDE3D6 0%, #DAC7B2 100%)",
    floodHex: "#5C3A24",
    waveHex: "#734B30",
    inkHex: "#2F1D12",
    mutedHex: "rgba(47, 29, 18, 0.80)",
    glassBg: "rgba(253, 250, 246, 0.94)",
    glassBorder: "rgba(47, 29, 18, 0.15)",
    ctaBgHex: "#3A2416",
    ctaTextHex: "#FFFFFF",
    storyImgSrc: "/uploads/1795895212428-1l7rrd0ue.webp",
    storyImgCaption: "Çift Çekim Dut Kömesi & Ceviz",
    storyMedia: [
      {
        id: "kome-media-1",
        type: "image",
        url: "/uploads/1795895212428-1l7rrd0ue.webp",
        caption: "Çift Çekim Dut Kömesi & Ceviz",
      },
    ],
    fallbackSpecs: [
      { label: "Menşei", value: "Yerli İspir Cevizi" },
      { label: "Yöntem", value: "Çift Çekim · Doğal Kurutma" },
      { label: "İçindekiler", value: "Dut Şırası · Süt · Un · Ceviz" },
      { label: "Saflık", value: "Glikoz Şurubu İçermez" },
    ],
    matchKeywords: ["çift çekim", "dut kömesi", "köme"],
    active: true,
  },
  {
    id: "scene-sade-yag",
    num: "04",
    key: "sade-yag",
    wordmark: "SADE YAĞ",
    eyebrow: "YAYLA SÜT ÜRÜNÜ · NO. 04",
    titleTop: "İspir Yayla",
    titleBottom: "Sade Yağ",
    italicTagline: "Sadece yağ değil; İspir yaylalarının ağır ateşte arındırılmış saf süt özüdür.",
    desc: "İspir'in 2000–2300 m yaylalarından elde edilen doğal tereyağının ağır ateşte su ve süt tortusundan arındırılmasıyla üretilir; yüksek yanma noktasıyla baklava, pilav ve kahvaltıda eşsiz aroma sunar.",
    chips: ["%100 Saf Süt Yağı", "1 Kg · İspir Yayla", "Tuzsuz & Katkısız"],
    harvestStages: [
      {
        id: 0,
        code: "01 · Yayla",
        shortTab: "01 · Yayla",
        title: "2000–2300 m İspir Yaylaları",
        detail: "Mayıs–Eylül döneminde zengin yayla florasıyla beslenen hayvanların saf sütünden elde edilir.",
      },
      {
        id: 1,
        code: "02 · Arındırma",
        shortTab: "02 · Saflık",
        title: "Ağır Ateşte Süzme & Arındırma",
        detail: "Doğal tereyağı ağır ateşte sabırla eritilip su, laktoz ve süt tortusundan tamamen arındırılır.",
      },
      {
        id: 2,
        code: "03 · Mutfak",
        shortTab: "03 · Kullanım",
        title: "Yüksek Isıda Yanmayan Lezzet",
        detail: "Baklava, künefe, pilav ve sahanda yumurtada yanmadan yoğun altın aroma ve çıtır doku verir.",
      },
    ],
    cutoutSrc: "/cutouts/sade-yag-1kg.webp",
    cutoutAspectClass: "w-[238px] h-[231px] sm:w-[345px] sm:h-[335px] xl:w-[385px] xl:h-[374px] 2xl:w-[425px] 2xl:h-[412px]",
    canvasBg: "linear-gradient(155deg, #251C14 0%, #140F0B 100%)",
    floodHex: "#C98A28",
    waveHex: "#C98A28",
    inkHex: "#F7EFE0",
    mutedHex: "rgba(247, 239, 224, 0.82)",
    glassBg: "rgba(28, 22, 16, 0.90)",
    glassBorder: "rgba(229, 186, 109, 0.24)",
    ctaBgHex: "#F5ECD8",
    ctaTextHex: "#1E160E",
    isDark: true,
    storyImgSrc: "/uploads/sade-yag-yayla-hikaye.webp",
    storyImgCaption: "2000–2300 m İspir Yayla Sade Yağı",
    storyMedia: [
      {
        id: "sadeyag-media-1",
        type: "image",
        url: "/uploads/sade-yag-yayla-hikaye.webp",
        caption: "2000–2300 m İspir Yayla Sade Yağı",
      },
    ],
    fallbackSpecs: [
      { label: "Menşei", value: "İspir / Erzurum" },
      { label: "Rakım", value: "2000 – 2300 Metre" },
      { label: "İçindekiler", value: "%100 Yayla Süt Yağı" },
      { label: "Gramaj", value: "1 Kg · Katkısız & Tuzsuz" },
    ],
    matchKeywords: ["sade yağ", "sade yag", "sadeyağ"],
    fallbackHref: "/urun/pekefe-geleneksel-sade-yag-1-kg",
    fallbackProduct: {
      id: "cmy53laai0000q12t0rsys7ze",
      name: "PEKEFE Geleneksel Sade Yağ 1 Kg",
      slug: "pekefe-geleneksel-sade-yag-1-kg",
      sku: "PKF-337389",
      category: "Süt Ürünleri",
      price: 940,
      oldPrice: 960,
      stock: 1000,
      image: "/cutouts/sade-yag-1kg.webp",
      active: true,
      isPublished: true,
    },
    active: true,
  },
  {
    id: "scene-ispir-fasulye",
    num: "05",
    key: "ispir-fasulye",
    wordmark: "FASULYE",
    eyebrow: "COĞRAFİ İŞARETLİ · NO. 05",
    titleTop: "Hakiki İspir",
    titleBottom: "Şeker Fasulyesi",
    italicTagline: "Kabuk atmaz, hızlı pişer; Çoruh vadisinin mineral sularından gelen kadim mirastır.",
    desc: "Erzurum İspir'in taşlık ve kumlu vadi topraklarında, bölgenin kendi ata tohumlarıyla yetiştirilen Coğrafi İşaretli hakiki şeker fasulyesidir; kabuk bırakmadan lokum kıvamında pişer.",
    chips: ["Coğrafi İşaretli", "Yeni Mahsul İlk Hasat", "Kabuk Atmayan Ata Tohum"],
    harvestStages: [
      {
        id: 0,
        code: "01 · Ata Tohum",
        shortTab: "01 · Tohum",
        title: "Çoruh Vadisi Ata Tohumu",
        detail: "İspir vadisinin kireçsiz mineral sularıyla sulanan tarlalarda yalnızca özgün yerli tohum ekilir.",
      },
      {
        id: 1,
        code: "02 · İlk Hasat",
        shortTab: "02 · Hasat",
        title: "El Seçimi & Doğal Kurutma",
        detail: "Sonbaharda biçilen fasulyeler İspir'in kuru rüzgârında güneşte kurutulup el ile tek tek boylanır.",
      },
      {
        id: 2,
        code: "03 · Pişirme",
        shortTab: "03 · Kıvam",
        title: "Zarsız & Kremamsı Kıvam",
        detail: "İnce zarı sayesinde pişerken dağılmaz; suyuna doğal kıvam ve tereyağlımsı lezzet verir.",
      },
    ],
    cutoutSrc: "/cutouts/ispir-fasulye-bowl.webp",
    cutoutAspectClass: "w-[172px] h-[296px] sm:w-[228px] sm:h-[395px] xl:w-[258px] xl:h-[448px] 2xl:w-[276px] 2xl:h-[478px]",
    heroVideoSrc: "/uploads/ispir-fasulye-vitrin.mp4",
    heroVideoPoster: "/uploads/ispir-fasulye-kase.webp",
    canvasBg: "linear-gradient(155deg, #ECE5D8 0%, #DDD2BE 100%)",
    floodHex: "#6E473B",
    waveHex: "#8C624A",
    inkHex: "#241A15",
    mutedHex: "rgba(36, 26, 21, 0.80)",
    glassBg: "rgba(253, 250, 245, 0.94)",
    glassBorder: "rgba(36, 26, 21, 0.14)",
    ctaBgHex: "#3B231A",
    ctaTextHex: "#FFFFFF",
    storyImgSrc: "/uploads/ispir-fasulye-kase.webp",
    storyImgCaption: "Porselen Kâsede İspir Şeker Fasulyesi",
    storyMedia: [
      {
        id: "fasulye-media-bowl",
        type: "image",
        url: "/uploads/ispir-fasulye-kase.webp",
        caption: "Porselen Kâsede Yeni Mahsul İspir Fasulyesi",
      },
      {
        id: "fasulye-media-tray",
        type: "image",
        url: "/uploads/ispir-fasulye-kalp-tepsi.webp",
        caption: "El Seçimi Benekli Ata Tohum Taneler",
      },
      {
        id: "fasulye-media-video",
        type: "video",
        url: "/uploads/ispir-fasulye-vitrin.mp4",
        poster: "/uploads/ispir-fasulye-kase.webp",
        caption: "İspir Şeker Fasulyesi Tanıtım Videosu",
      },
    ],
    floatingProps: [
      {
        id: "fasulye-prop-1",
        src: "/cutouts/prop-fasulye-single.webp",
        position: "top-left",
      },
      {
        id: "fasulye-prop-2",
        src: "/cutouts/prop-fasulye-trio.webp",
        position: "top-right",
      },
      {
        id: "fasulye-prop-3",
        src: "/cutouts/prop-fasulye-single.webp",
        position: "bottom-right",
      },
      {
        id: "fasulye-prop-4",
        src: "/cutouts/prop-fasulye-single.webp",
        position: "bottom-left",
      },
    ],
    fallbackSpecs: [
      { label: "Menşei", value: "İspir / Erzurum (C. İşaretli)" },
      { label: "Mahsul", value: "Yeni Mahsul · İlk Hasat" },
      { label: "Özellik", value: "İnce Kabuk · Çabuk Pişer" },
      { label: "Gramaj", value: "1 Kg · 2 Kg · 5 Kg" },
    ],
    matchKeywords: ["ispir fasulyesi", "şeker fasulye", "hakiki ispir"],
    fallbackHref: "/urun/pekefe-hakiki-ispir-fasulyesi-cografi-isaretli-seker-fasulyesi-yeni-mahsul-ilk-hasat",
    fallbackProduct: {
      id: "cmx2aipte000fq1z908isu6gj",
      name: "PEKEFE Hakiki İspir Fasulyesi (Coğrafi İşaretli Şeker Fasulyesi) – Yeni Mahsul & İlk Hasat",
      slug: "pekefe-hakiki-ispir-fasulyesi-cografi-isaretli-seker-fasulyesi-yeni-mahsul-ilk-hasat",
      sku: "PKF-737659",
      category: "Doğal Yöresel Ürünler",
      price: 325,
      stock: 500,
      image: "/uploads/ispir-fasulye-kase.webp",
      active: true,
      isPublished: true,
    },
    active: true,
  },
  {
    id: "scene-kuru-kaymak",
    num: "06",
    key: "kuru-kaymak",
    wordmark: "KAYMAK",
    eyebrow: "YAYLA GELENEĞİ · NO. 06",
    titleTop: "İspir Kuru",
    titleBottom: "Yayla Kaymağı",
    italicTagline: "Kaşıkta eriyen çıtır yapraklar; yüzyıllık İspir yaylalarının nadir kış azığıdır.",
    desc: "İspir yaylalarının taze tam yağlı sütünden ağır odun/köz ısısında sabırla kurutularak hazırlanan geleneksel kuru kaymak; katmanlı gözenekli dokusu ve bal ile uyumuyla eşsiz bir kahvaltılık sunar.",
    chips: ["Doğal Yayla Sütü", "Çıtır Katmanlı Doku", "%100 Katkısız"],
    harvestStages: [
      {
        id: 0,
        code: "01 · Süt & Köz",
        shortTab: "01 · Süt",
        title: "Yayla Sütü & Sabırlı Demleme",
        detail: "Yüksek rakımlı İspir yaylalarında sağılan çiğ süt bakır kaplarda hafif ısıda dinlendirilir.",
      },
      {
        id: 1,
        code: "02 · Yaprak",
        shortTab: "02 · Yaprak",
        title: "İnce Gözenekli Katmanlar",
        detail: "Sütün üstünde biriken yağlı kaymak tabakası nemini tamamen kaybedene dek özenle kurutulur.",
      },
      {
        id: 2,
        code: "03 · Bal İle",
        shortTab: "03 · Sunum",
        title: "Petek Bal & Sıcak Çay Eşliği",
        detail: "Karakovan balı veya dut gün pekmezi gezdirilerek kahvaltıda çıtır kıvamıyla servis edilir.",
      },
    ],
    cutoutSrc: "/cutouts/kuru-kaymak.webp",
    cutoutAspectClass: "w-[218px] h-[218px] sm:w-[325px] sm:h-[325px] xl:w-[360px] xl:h-[360px] 2xl:w-[395px] 2xl:h-[395px]",
    canvasBg: "linear-gradient(155deg, #F3EBDC 0%, #E4D4B7 100%)",
    floodHex: "#A8792A",
    waveHex: "#B88635",
    inkHex: "#281E12",
    mutedHex: "rgba(40, 30, 18, 0.80)",
    glassBg: "rgba(254, 251, 246, 0.94)",
    glassBorder: "rgba(40, 30, 18, 0.14)",
    ctaBgHex: "#332414",
    ctaTextHex: "#FFFFFF",
    storyImgSrc: "/uploads/ispir-kuru-kaymak-hikaye.webp",
    storyImgCaption: "Geleneksel İspir Kuru Kaymağı",
    storyMedia: [
      {
        id: "kaymak-media-1",
        type: "image",
        url: "/uploads/ispir-kuru-kaymak-hikaye.webp",
        caption: "Geleneksel İspir Kuru Kaymağı",
      },
    ],
    floatingProps: [
      {
        id: "kaymak-prop-1",
        src: "/cutouts/prop-thyme-sprig.webp",
        position: "top-left",
      },
      {
        id: "kaymak-prop-2",
        src: "/cutouts/prop-kaymak-piece.webp",
        position: "top-right",
      },
      {
        id: "kaymak-prop-3",
        src: "/cutouts/prop-kaymak-piece.webp",
        position: "bottom-left",
      },
      {
        id: "kaymak-prop-4",
        src: "/cutouts/prop-thyme-sprig.webp",
        position: "bottom-right",
      },
    ],
    fallbackSpecs: [
      { label: "Menşei", value: "İspir Yaylaları / Erzurum" },
      { label: "Yöntem", value: "Geleneksel Yaprak Kurutma" },
      { label: "İçindekiler", value: "%100 Doğal İnek Sütü Kaymağı" },
      { label: "Sunum", value: "Bal & Pekmez İle Kahvaltılık" },
    ],
    matchKeywords: ["kuru kaymak", "kaymağı"],
    fallbackHref: "/urun/pekefe-ispir-kuru-kaymak-geleneksel-yayla-sutu-kaymagi-dogal-katkisiz",
    fallbackProduct: {
      id: "cmx2enmdf0000q1gz836grdoz",
      name: "PEKEFE İspir Kuru Kaymak (Geleneksel Yayla Sütü Kaymağı) – Doğal & Katkısız",
      slug: "pekefe-ispir-kuru-kaymak-geleneksel-yayla-sutu-kaymagi-dogal-katkisiz",
      sku: "PKF-810991",
      category: "Süt Ürünleri",
      price: 800,
      stock: 500,
      image: "/cutouts/kuru-kaymak.webp",
      active: true,
      isPublished: true,
    },
    active: true,
  },
];
