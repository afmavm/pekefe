"use client";

import { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import { ProductCard } from "@/components/ui/ProductCard";
import { Toast } from "@/components/ui/Toast";
import { getProducts, fetchProductsFromApi, parseNumericPrice } from "@/utils/productsStorage";
import { addToCart } from "@/utils/cartStorage";
import { HeroSlider } from "@/components/home/HeroSlider";
import { DealSection } from "@/components/home/DealSection";
import { IspirBundlesSection } from "@/components/home/IspirBundlesSection";

const CATEGORY_ORDER = [
  "Pekmez Çeşitleri",
  "Pestil Çeşitleri",
  "Köme Çeşitleri",
  "Doğal Yöresel Ürünler",
  "Süt Ürünleri",
  "Bal Çeşitleri",
  "Diğer İspir Lezzetleri",
];

const INITIAL_VISIBLE_COUNT = 9;

export default function Home() {
  const [activeRecipe, setActiveRecipe] = useState("tahin");
  const [activeCategory, setActiveCategory] = useState("Tümü");
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [email, setEmail] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [submittingSub, setSubmittingSub] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [activeSeason, setActiveSeason] = useState("yaz");
  const [activeLabCard, setActiveLabCard] = useState(0);
  const [stepImageOverride, setStepImageOverride] = useState(null);

  // Toast States
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email || submittingSub) return;

    setSubmittingSub(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok) {
        setToastMsg(data.error || "Abonelik oluşturulurken bir hata oluştu.");
        setToastOpen(true);
        return;
      }

      setIsSubscribed(true);
      setToastMsg("Aboneliğiniz başarıyla alındı! Teşekkür ederiz.");
      setToastOpen(true);
    } catch (err) {
      console.error("Subscription submit error:", err);
      setToastMsg("Bağlantı hatası oluştu. Lütfen tekrar deneyiniz.");
      setToastOpen(true);
    } finally {
      setSubmittingSub(false);
    }
  };

  useEffect(() => {
    const revealNow = (el) => {
      el.classList.add("opacity-100", "translate-y-0");
      el.classList.remove("opacity-0", "translate-y-8");
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealNow(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01 }
    );

    const animatedElements = document.querySelectorAll(".reveal-element");
    const viewportH = typeof window !== "undefined" ? window.innerHeight || 800 : 800;
    animatedElements.forEach((el) => {
      // Mobilde ekrandan uzun bölümler IntersectionObserver threshold'una takılıp görünmez kalmasın
      const rect = el.getBoundingClientRect();
      if (rect.height > viewportH * 0.75 || rect.top < viewportH) {
        revealNow(el);
        return;
      }
      el.classList.add("transition-all", "duration-700", "opacity-0", "translate-y-8");
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  const [productsState, setProductsState] = useState(() => getProducts());

  useEffect(() => {
    let isMounted = true;

    const refreshLive = () => {
      fetchProductsFromApi().then((live) => {
        if (isMounted && Array.isArray(live)) {
          setProductsState(live);
        }
      });
    };

    refreshLive();

    const handleProductsChanged = () => {
      if (isMounted) {
        setProductsState(getProducts());
        refreshLive();
      }
    };

    window.addEventListener("pekefe_products_changed", handleProductsChanged);
    window.addEventListener("pekefe_products_updated", handleProductsChanged);

    return () => {
      isMounted = false;
      window.removeEventListener("pekefe_products_changed", handleProductsChanged);
      window.removeEventListener("pekefe_products_updated", handleProductsChanged);
    };
  }, []);

  const products = useMemo(() => {
    if (!Array.isArray(productsState)) return [];
    const translateImage = (url) => {
      if (!url || typeof url !== "string") return "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
      if (
        url.includes("/pekefe-dut-pekmezi-kavanoz.jpg") ||
        url.includes("/geleneksel-pekmez.jpg") ||
        url.includes("/geleneksel-pekmez.png")
      ) {
        return "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
      }
      if (url.includes("/premium-pekefe-kavanoz.png")) {
        return "/premium-pekefe-kavanoz-tr.png";
      }
      return url;
    };
    return productsState
      .filter(
        (p) =>
          p &&
          p.active !== false &&
          p.isPublished !== false &&
          p.isDeleted !== true &&
          p.isRawMaterial !== true &&
          p.attributes?.isActive !== false &&
          p.attributes?.isPublished !== false
      )
      .map((p) => {
        const numericPrice = parseNumericPrice(p.price);
        const formattedPrice = numericPrice > 0 ? `₺${numericPrice.toLocaleString("tr-TR")}` : "₺0";
        return {
          ...p,
          numericPrice,
          priceDisplay: formattedPrice,
          priceFormatted: formattedPrice,
          price: formattedPrice,
          image: translateImage(p.image),
          images: Array.isArray(p.images) ? p.images.map(translateImage) : [translateImage(p.image)],
        };
      });
  }, [productsState]);

  const categories = useMemo(() => {
    const counts = new Map();
    for (const p of products) {
      const cat = (p.category || "Diğer İspir Lezzetleri").trim();
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    const ordered = [
      ...CATEGORY_ORDER.filter((c) => counts.has(c)),
      ...Array.from(counts.keys()).filter((c) => !CATEGORY_ORDER.includes(c)),
    ];
    return [
      { name: "Tümü", count: products.length },
      ...ordered.map((name) => ({ name, count: counts.get(name) || 0 })),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === "Tümü") return products;
    return products.filter((p) => (p.category || "Diğer İspir Lezzetleri").trim() === activeCategory);
  }, [products, activeCategory]);

  const visibleProducts = useMemo(() => {
    if (activeCategory !== "Tümü" || showAllProducts) return filteredProducts;
    return filteredProducts.slice(0, INITIAL_VISIBLE_COUNT);
  }, [filteredProducts, activeCategory, showAllProducts]);

  const handleQuickCategoryJump = (categoryName) => {
    setActiveCategory(categoryName);
    setShowAllProducts(false);
    const el = document.getElementById("koleksiyon");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleAddBundleToCart = (bundle) => {
    if (!bundle?.items?.length) return;
    const factor = 1 - (bundle.discountPct || 0) / 100;
    bundle.items.forEach(({ product, unitPrice }) => {
      const discountedUnit = Math.max(1, Math.round((unitPrice || 0) * factor));
      addToCart({
        id: String(product.id),
        productId: String(product.id),
        name: product.name,
        price: discountedUnit,
        stock: product.stock,
        sku: product.sku || String(product.id),
        image: product.image,
        quantity: 1,
      });
    });
    setToastMsg(`${bundle.title} (${bundle.items.length} ürün) paket avantajıyla sepete eklendi!`);
    setToastOpen(true);
  };

  const steps = [
    {
      title: "Hasavan İle Doğal Hasat",
      desc: "İspir vadisindeki asırlık dut ağaçlarından, dört kişinin gergin tuttuğu hasavan (dokuma keten bez) üzerine toprağa değmeden silkelenen en olgun beyaz dutlar seçilir.",
      image: "/uploads/ispir-saf-beyaz-dut-toplama.webp",
    },
    {
      title: "Öz Şıranın Çıkarılması",
      desc: "Toplanan beyaz dutlar temiz kaynak sularıyla yıkanır ve hijyenik tesis koşullarında sıkılarak posasından arındırılmış %100 saf dut şırası elde edilir.",
      image: "/ispir-dut-hasadi.png",
    },
    {
      title: "Güneşte Doğal Yoğunlaştırma (Gün Pekmezi)",
      desc: "Dut şırası yüksek ateşte yakılmaz; İlhan Efe zanaatkar yaklaşımıyla geniş hijyenik kaplarda İspir'in dağ güneşi altında sabırla ideal kıvamına ulaştırılır.",
      image: "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
    },
    {
      title: "Keten Bezlerde Güneşle Kurutma",
      desc: "İncecik keten sergiler üzerine dökülen dut herlesi, İspir'in nemsiz dağ rüzgarı ve bol güneşi altında 2 gün boyunca doğal olarak kurutulur.",
      image: "/ispir-pestil-kurutma-gercek.png",
    },
    {
      title: "Usta Sarımı, Sıfır Atık & Hijyenik Paketleme",
      desc: "Usta ellerden Giresun fındıklı, ballı ve cevizli pestil çeşitleri hazırlanıp nem bariyerli vakumlarda paketlenirken; kalan dut posaları hayvan yemi olarak yöre çiftçilerine kazandırılır.",
      image: "/ispir-pestil-kome-kompozisyon.png",
      gallery: [
        { label: "Vakumlu Cevizli Pestil", src: "/ispir-vakum-cevizli-pestil-beyaz.png" },
        { label: "Vakumlu Sade Pestil", src: "/ispir-vakum-sade-pestil-beyaz.png" },
        { label: "İspir Cevizli Köme", src: "/ispir-kome-beyaz.png" },
      ],
    },
  ];

  const seasons = {
    ilkbahar: {
      label: "İlkbahar",
      name: "İlkbahar (Doğanın Uyanışı)",
      months: "NİSAN - MAYIS",
      climate: "Rakım: 1200m - 1800m | Sıcaklık: 8°C - 18°C",
      story:
        "Erzurum İspir'in karlı zirvelerinden gelen kaynak sularının toprağı beslediği, asırlık dut ağaçlarının uyandığı dönemdir. Toprak doğal olarak beslenir, budama işlemleri el makaslarıyla tamamlanır.",
      image: "/uploads/ispir-kackar-yaylalari-manzara.webp",
      action: "Budama & Toprak Hazırlığı",
    },
    yaz: {
      label: "Yaz",
      name: "Yaz (Altın Hasat & Gün Pekmezi)",
      months: "HAZİRAN - AĞUSTOS",
      climate: "Rakım: 1800m - 2200m | Sıcaklık: 24°C - 32°C",
      story:
        "Dutların en tatlı ve dolgun olduğu dönemdir. Dört kişilik hasavan bezleri gerilerek toprağa değmeden hasat başlar. Sıkılan saf dut şırası ateşte yakılmadan, geniş kaplarda İspir'in parlak güneşi altında sabırla yoğunlaştırılarak Dut Gün Pekmezi'ne dönüştürülür. Pestil harçları ise keten bezler üzerine serilerek yayla rüzgarında kurutulur.",
      image: "/uploads/ispir-dut-bahcesi-hasat-baba-ogul.jpg",
      action: "Hasavan Hasadı & Güneşte Yoğunlaştırma",
    },
    sonbahar: {
      label: "Sonbahar",
      name: "Sonbahar (Hasat Toplama & Köme)",
      months: "EYLÜL - KASIM",
      climate: "Rakım: 1500m - 2000m | Sıcaklık: 12°C - 20°C",
      story:
        "Yerli İspir cevizlerinin kabuklarından ayrılıp ipe dizildiği, dut şırası herlesine kat kat daldırılarak hazırlanan cevizli kömelerin güneş altında dinlendirildiği ve yeni mahsul İspir şeker fasulyesinin hasat edildiği dönem.",
      image: "/ispir-kome-gercek-hasat.jpg",
      action: "Ceviz & Fasulye Hasadı · Köme Yapımı",
    },
    kis: {
      label: "Kış",
      name: "Kış (Dinlenme & Mahzen Olgunlaşması)",
      months: "ARALIK - MART",
      climate: "Rakım: 2000m+ | Sıcaklık: -15°C - 2°C",
      story:
        "Toprağın kar örtüsü altında dinlendiği dönemdir. Depolanan gün pekmezi, köme ve yaprak pestillerimiz iklimlendirmeli mahzenlerimizde nem bariyerli vakumlarla tazeliğini korur.",
      image: "/ispir-modern-tesis.png",
      action: "İklimlendirmeli Mahzen & Kalite Kontrol",
    },
  };

  const qualityStandards = [
    {
      title: "Güneşte Doğal Yoğunlaştırma",
      value: "Yüksek Ateşte Yakılmaz",
      normal: "Geleneksel Gün Pekmezi Yöntemi",
      desc: "Dut şırasının yüksek sıcaklıklarda uzun süre kaynatılmaması ve İspir güneşinin doğal sıcaklığıyla sabırla yoğunlaştırılması, PEKEFE üretim anlayışının temelini oluşturur.",
      icon: "wb_sunny",
    },
    {
      title: "İlave Sakkaroz (Beyaz Şeker)",
      value: "%0 İlave Şeker",
      normal: "Glikoz & Mısır Şurubu İçermez",
      desc: "Dut gün pekmezi ve dut pestili çeşitlerimize hiçbir aşamada rafine şeker, glikoz veya mısır şurubu eklenmez. Tat tamamen dut meyvesinin kendi doğal şekerinden gelir.",
      icon: "check_circle",
    },
    {
      title: "Katkısız & Hijyenik Üretim",
      value: "TKDK & AB Standartları",
      normal: "Türk Gıda Kodeksine Uygun",
      desc: "Erzurum İspir'deki modern üretim tesisimizde koruyucu, renklendirici ve kıvam arttırıcı kullanılmadan; izlenebilir ve hijyenik koşullarda üretim ve cam kavanoz/vakum paketleme yapılır.",
      icon: "verified_user",
    },
    {
      title: "Doğal Meyve Aroması & Renk",
      value: "Açık Kehribar Ton",
      normal: "Yanık ve Kararma Oluşmaz",
      desc: "Güneşte kontrollü yoğunlaştırma sayesinde meyvenin berrak açık kehribar rengi ve taze dut kokusu korunur; boğazda yanık veya acımsı karamelize tat bırakmaz.",
      icon: "science",
    },
  ];

  const recipes = {
    tahin: {
      title: "Dut Gün Pekmezi & Taş Değirmen Tahin Eşleşmesi",
      quote: "Huzurlu bir sabah kahvaltısının en güzel geleneği.",
      description:
        "İspir'in güneşte doğal yoğunlaşan akışkan kıvamlı Dut Gün Pekmezi ile taş değirmende çekilen taze tahinin dengeli birleşimi. Üzerine eklenen hafif kavrulmuş yerli İspir cevizi, pekmezin doğal meyve tatlılığını dengeler ve damakta ipeksi bir lezzet deneyimi sunar.",
      tips: "Karıştırma işlemini seramik veya ahşap kaşık kullanarak dairesel hareketlerle yapabilirsiniz.",
      bg: "/uploads/tahini_pekmez_pair.jpg",
    },
    findik: {
      title: "Çıtır Karadeniz Fındığı & Doğal Bal ile Pestil Sunumu",
      quote: "Rafine şekersiz, %100 saf ham çiçek balı ile hazırlanmış.",
      description:
        "İspir yaylalarının yüksek rakımlı çiçeklerinden elde edilen doğal bal ile hazırlanan incecik dut pestili, özenle kavrulmuş çıtır Giresun fındığı ile buluşuyor. Yapay şeker veya glikoz kullanılmadan çay ve kahve yanına doğal bir ikramlık sunar.",
      tips: "Pestil dilimlerini servis etmeden önce oda sıcaklığında 5 dakika dinlendirerek bal ve taze fındık aromalarının tam açılmasını sağlayabilirsiniz.",
      bg: "/uploads/findik_pestil_pair.jpg",
    },
  };

  return (
    <div className="relative w-full min-h-screen bg-[#FDFBF7] text-on-surface overflow-hidden">
      {/* Subtle warm artisanal parchment backdrop */}
      <div className="absolute inset-0 bg-[#FDFBF7] pointer-events-none opacity-60"></div>

      {/* ─── 1. HERO SECTION (Cinematic Image Slider) ─── */}
      <HeroSlider />

      {/* ─── 2. QUICK CATEGORY & TRUST BAR (Hibrit Huni — Alıma Hazır Ziyaretçi İçin Hızlı Erişim) ─── */}
      <section className="bg-white border-b border-outline-variant/15 relative z-20">
        <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-4 md:py-5 space-y-3">
          {/* Trust micro-bar */}
          <div className="flex flex-wrap items-center justify-center md:justify-between gap-x-6 gap-y-2 text-[11px] sm:text-xs font-semibold text-on-surface-variant">
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-secondary">local_shipping</span>
                Hafta İçi 15:00&apos;e Kadar Aynı Gün Kargo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-secondary">inventory_2</span>
                5.000 TL Üzeri Ücretsiz &amp; Korumalı Kargo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-secondary">wb_sunny</span>
                Doğrudan Erzurum İspir Üreticisinden
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleQuickCategoryJump("Tümü")}
              className="hidden lg:inline-flex items-center gap-1 text-primary font-bold hover:underline cursor-pointer"
            >
              Tüm Ürünlere İn ({products.length})
              <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
            </button>
          </div>

          {/* Quick Category Pills */}
          {categories.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => handleQuickCategoryJump(cat.name)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    activeCategory === cat.name
                      ? "bg-primary text-white border-primary shadow-xs"
                      : "bg-surface-container-low text-on-surface-variant border-outline-variant/25 hover:border-primary/40 hover:text-primary"
                  }`}
                >
                  {cat.name}
                  <span className={`ml-1.5 text-[10px] ${activeCategory === cat.name ? "text-white/80" : "text-on-surface-variant/60"}`}>
                    {cat.count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Fırsat Ürünleri (Deal Products) Section */}
      <DealSection />

      {/* ─── 3. BRAND STORY SECTION (Kısa & Vurucu Güven Katmanı — Hibrit Huni) ─── */}
      <section id="hikaye" className="py-12 md:py-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto reveal-element scroll-mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-20 items-center">
          <div className="lg:col-span-5 space-y-6">
            <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold block">
              Köklere Dönüş · İlhan Efe Mirası
            </span>
            <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold leading-tight">
              Güneşle Yoğunlaşan <br />
              <span className="text-on-surface italic font-serif font-normal">Geleneksel İspir Dut Gün Pekmezi</span>
            </h2>
            <div className="w-12 h-[1px] bg-secondary-container"></div>
            <p className="font-body-md text-on-surface-variant text-base leading-relaxed">
              Bizim hikayemiz, Erzurum&apos;un İspir ilçesinde emekli öğretmen <strong>İlhan Efe</strong>&apos;nin çocukluktan bildiği pekmez zanaatını, TKDK desteği ve Avrupa Birliği hijyen standartlarıyla buluşturmasıyla başlar. Asırlık beyaz dutlarımız, 4 kişinin gergin tuttuğu <strong>hasavan (keten bez)</strong> üzerine toprağa değmeden dökülür.
            </p>
            <p className="font-body-md text-on-surface-variant text-base leading-relaxed">
              PEKEFE&apos;de <strong>dut şırası yüksek ateşte yakılmaz</strong>; İspir&apos;in nemsiz yayla güneşi altında doğal sıcaklıktan yararlanılarak sabırla yoğunlaştırılır. Şıra yanmadığı için dutun canlı meyve aroması ve açık kehribar rengi korunur. Üretim posaları kurutulup hayvan yemi olarak yöre çiftçilerine kazandırılır.
            </p>
          </div>
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
              <div className="relative aspect-[4/5] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all">
                <Image
                  src="/uploads/ispir-kackar-yaylalari-manzara.webp"
                  alt="İspir Kaçkar Yaylaları"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-10"></div>
                <span className="absolute bottom-6 left-6 text-white font-display-lg text-lg font-bold z-20 drop-shadow">İspir Yaylaları</span>
              </div>
              <div className="relative aspect-[4/5] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all sm:mt-12">
                <Image
                  src="/uploads/ispir_hikayemiz_ilhan_efe_beyaz_dut.jpg"
                  alt="İlhan Efe Geleneksel Hasat"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent z-10"></div>
                <span className="absolute bottom-6 left-6 text-white font-display-lg text-lg font-bold z-20 drop-shadow">İlhan Efe Hasadı</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3.5. İSPİR'DEN HAZIR SOFRALAR & PAKETLER (Bundle Satış Kurgusu) ─── */}
      <IspirBundlesSection products={products} onAddBundle={handleAddBundleToCart} />

      {/* ─── 4. FEATURED PRODUCTS SECTION (Kategori Sekmeli — Hikaye Sonrası Doğrudan Dönüşüm) ─── */}
      <section id="koleksiyon" className="py-12 md:py-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto space-y-8 md:space-y-12 scroll-mt-24">
        <div className="text-center space-y-2.5 md:space-y-3 px-2">
          <span className="text-secondary font-label-md text-xs sm:text-sm uppercase tracking-[0.2em] font-semibold block">
            Özel Yöresel Seçki
          </span>
          <h2 className="font-display-lg text-primary text-2xl sm:text-3xl md:text-headline-lg font-bold leading-tight break-words">
            Özel Reçeteli Mahsullerimiz
          </h2>
          <div className="w-12 h-[1px] bg-secondary mx-auto"></div>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-md mx-auto px-2 leading-relaxed">
            Erzurum İspir&apos;den geleneksel, katkısız ve özenle seçilmiş yöresel lezzetler.
          </p>
        </div>

        {/* Category Filter Tabs */}
        {categories.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.name);
                  setShowAllProducts(false);
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                  activeCategory === cat.name
                    ? "bg-primary text-white border-primary shadow-sm"
                    : "bg-white text-on-surface-variant border-outline-variant/30 hover:border-primary/40 hover:text-primary"
                }`}
              >
                {cat.name}
                <span className={`ml-1.5 text-[11px] ${activeCategory === cat.name ? "text-white/80" : "text-on-surface-variant/60"}`}>
                  ({cat.count})
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 items-stretch">
          {visibleProducts.map((p) => (
            <ProductCard
              key={p.id}
              id={p.id}
              name={p.name}
              desc={p.desc}
              shortDesc={p.shortDesc}
              meta={p.meta}
              price={p.price}
              priceMin={p.priceMin}
              priceMax={p.priceMax}
              oldPrice={p.oldPrice || p.list_price}
              list_price={p.list_price}
              b2b_price={p.b2b_price}
              isCampaignActive={p.isCampaignActive}
              discount_end_date={p.discount_end_date}
              discount_start_date={p.discount_start_date}
              badgeText1={p.badgeText1 || p.attributes?.badgeText1}
              badgeText2={p.badgeText2 || p.attributes?.badgeText2}
              attributes={p.attributes}
              variants={p.variants || []}
              image={p.image}
              tag={p.tag}
              stock={p.stock}
              createdAt={p.createdAt}
              onAddToCart={(selectedVar) => {
                const effectivePrice =
                  parseNumericPrice(selectedVar?.price) ||
                  p.numericPrice ||
                  parseNumericPrice(p.sale_price) ||
                  parseNumericPrice(p.list_price) ||
                  parseNumericPrice(p.oldPrice) ||
                  0;
                let vAttrs = selectedVar?.attributes || {};
                if (typeof vAttrs === "string") {
                  try {
                    vAttrs = JSON.parse(vAttrs);
                  } catch {
                    vAttrs = {};
                  }
                }
                const varLabel = String(vAttrs?.size || selectedVar?.size || vAttrs?.name || selectedVar?.name || "").trim();
                const variantId =
                  selectedVar?.id && String(selectedVar.id) !== String(p.id) ? String(selectedVar.id) : undefined;
                const uniqueId = variantId
                  ? `${p.id}__${variantId}`
                  : varLabel
                    ? `${p.id}__${varLabel.toLocaleLowerCase("tr-TR").replace(/[^a-z0-9ğüşıöç]+/gi, "-")}`
                    : String(p.id);
                const itemToAdd = {
                  id: uniqueId,
                  productId: String(p.id),
                  variantId,
                  variantLabel: varLabel,
                  name: p.name,
                  price: effectivePrice,
                  stock: selectedVar?.stock ?? p.stock,
                  sku: selectedVar?.sku || p.sku || uniqueId,
                  image: p.image,
                  quantity: 1,
                };
                addToCart(itemToAdd);
                setToastMsg(`${p.name}${varLabel ? ` (${varLabel})` : ""} sepete eklendi!`);
                setToastOpen(true);
              }}
            />
          ))}
        </div>

        {/* Show More / Less Button on "Tümü" */}
        {activeCategory === "Tümü" && filteredProducts.length > INITIAL_VISIBLE_COUNT && (
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setShowAllProducts((prev) => !prev)}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-primary text-white font-bold text-sm shadow-sm hover:bg-primary/90 transition-all cursor-pointer"
            >
              {showAllProducts ? (
                <>
                  Daha Az Göster
                  <span className="material-symbols-outlined text-[18px]">expand_less</span>
                </>
              ) : (
                <>
                  Tüm Ürünleri Gör ({filteredProducts.length} Ürün)
                  <span className="material-symbols-outlined text-[18px]">expand_more</span>
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* ─── 5. PRODUCTION PROCESS SECTION (Derin İkna Katmanı — Timeline) ─── */}
      <section className="bg-surface-container-low border-y border-outline-variant/10 py-section-gap reveal-element">
        <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto space-y-16">
          <div className="text-center space-y-3">
            <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold">
              Adım Adım Gelenek
            </span>
            <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold">
              Geleneksel El Yapımı Üretim Sürecimiz
            </h2>
            <div className="w-12 h-[1px] bg-secondary mx-auto"></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Timeline Controls */}
            <div className="lg:col-span-4 space-y-3">
              {steps.map((step, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveStep(idx);
                    setStepImageOverride(null);
                  }}
                  className={`w-full text-left p-4 sm:p-5 rounded-xl border transition-all duration-350 cursor-pointer flex items-start gap-4 ${
                    activeStep === idx
                      ? "bg-white border-primary shadow-md text-primary ring-1 ring-primary/20"
                      : "bg-white/50 border-outline-variant/30 text-on-surface-variant hover:bg-white hover:border-primary/40"
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-full font-bold text-xs flex-shrink-0 flex items-center justify-center border transition-colors ${
                      activeStep === idx
                        ? "bg-primary text-white border-primary shadow-sm"
                        : "bg-surface text-on-surface-variant border-outline-variant/60"
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h4 className="font-label-md font-bold text-xs sm:text-sm uppercase tracking-wider text-primary">{step.title}</h4>
                    <p className="text-[11px] text-on-surface-variant/90 mt-1 line-clamp-2 leading-relaxed">{step.desc}</p>
                  </div>
                </button>
              ))}
            </div>

            {/* Timeline Visual Display */}
            <div className="lg:col-span-8">
              <div className="bg-white rounded-2xl overflow-hidden border border-outline-variant/20 shadow-sm grid grid-cols-1 md:grid-cols-2">
                <div className="h-80 md:h-full min-h-[340px] relative">
                  <Image
                    src={stepImageOverride || steps[activeStep].image}
                    alt={steps[activeStep].title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/15 to-transparent z-10"></div>
                </div>
                <div className="p-8 md:p-12 flex flex-col justify-center space-y-5">
                  <span className="text-xs text-secondary uppercase font-label-sm tracking-widest font-bold">Aşama {activeStep + 1}</span>
                  <h3 className="font-display-lg text-primary text-2xl font-bold leading-snug">{steps[activeStep].title}</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                    {steps[activeStep].desc}
                  </p>

                  {/* Interactive Sub-Gallery for Aşama 5 */}
                  {steps[activeStep].gallery && (
                    <div className="space-y-2 pt-2 border-t border-outline-variant/10">
                      <span className="text-[10px] text-secondary font-bold uppercase tracking-wider block">Otantik Ambalaj Çeşitlerimiz</span>
                      <div className="grid grid-cols-3 gap-3">
                        {steps[activeStep].gallery.map((g, gIdx) => (
                          <button
                            key={gIdx}
                            onClick={() => setStepImageOverride(g.src)}
                            className={`relative aspect-square rounded-lg overflow-hidden border transition-all cursor-pointer ${
                              (stepImageOverride || steps[activeStep].image) === g.src
                                ? "border-primary ring-2 ring-primary/20 shadow-sm"
                                : "border-outline-variant/30 opacity-70 hover:opacity-100"
                            }`}
                            title={g.label}
                          >
                            <Image src={g.src} alt={g.label} fill sizes="60px" className="object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-xs text-secondary font-semibold pt-1">
                    <span className="material-symbols-outlined text-[18px]">verified_user</span>
                    Kimyasal Katkı ve Yapay Koruyucu Yoktur
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 6. INTERACTIVE HARVEST CALENDAR & MICRO-CLIMATE EXPLORER ─── */}
      <section className="py-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto reveal-element">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold block">
              Doğal Döngü
            </span>
            <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold">
              İspir Hasat Takvimi <br />
              <span className="text-on-surface italic font-serif font-normal">&amp; Mevsimsel Mikroklima</span>
            </h2>
            <div className="w-12 h-[1px] bg-secondary"></div>
            <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
              Toprağın uyanışından soğuk kış dinlenmesine kadar, PEKEFE mahsullerinin lezzetini oluşturan mevsimsel döngüyü keşfedin. Her mevsim, zanaatkarlarımızın asırlık ritüelleriyle şekillenir.
            </p>

            {/* Season Toggles */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              {Object.keys(seasons).map((key) => (
                <button
                  key={key}
                  onClick={() => setActiveSeason(key)}
                  className={`px-4 py-3 rounded-lg border text-left cursor-pointer transition-all ${
                    activeSeason === key
                      ? "bg-primary border-primary text-white shadow-sm"
                      : "bg-white border-outline-variant/30 text-on-surface-variant hover:bg-surface-container"
                  }`}
                >
                  <span className="block text-[10px] uppercase tracking-wider font-semibold opacity-70">
                    {seasons[key].months}
                  </span>
                  <span className="font-display-lg text-sm font-bold block mt-0.5">
                    {seasons[key].label || key}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-outline-variant/15 p-8 md:p-12 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-6">
              <div className="inline-block px-3 py-1 rounded-full bg-secondary/10 text-secondary font-mono text-[10px] tracking-wider uppercase font-bold">
                {seasons[activeSeason].action}
              </div>
              <h3 className="font-display-lg text-primary text-2xl font-bold leading-tight">
                {seasons[activeSeason].name}
              </h3>
              <p className="text-xs text-on-surface-variant font-mono uppercase tracking-widest border-b border-outline-variant/10 pb-4">
                {seasons[activeSeason].climate}
              </p>
              <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                {seasons[activeSeason].story}
              </p>
            </div>
            <div className="aspect-[4/5] rounded-xl overflow-hidden relative shadow-inner">
              <Image
                src={seasons[activeSeason].image}
                alt={seasons[activeSeason].name}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary/20 via-transparent to-transparent z-10"></div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 7. WHY PEKEFE (Brand Pillars) ─── */}
      <section className="bg-surface-container-lowest border-y border-outline-variant/10 py-section-gap reveal-element">
        <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto space-y-16">
          <div className="text-center space-y-3">
            <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold">
              Karakteristik Özellikler
            </span>
            <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold">
              Neden PEKEFE?
            </h2>
            <div className="w-12 h-[1px] bg-secondary mx-auto"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/5 border border-primary/10 flex items-center justify-center mx-auto text-primary">
                <span className="material-symbols-outlined text-3xl">nature_people</span>
              </div>
              <h4 className="font-display-lg text-primary text-lg font-bold">Glikoz Şurubu İçermez</h4>
              <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                Dut gün pekmezi ve pestil çeşitlerimizde sadece dut meyvesinin kendi doğal şekeri bulunur. İlave beyaz şeker veya glikoz şurubu eklenmez.
              </p>
            </div>
            <div className="text-center p-6 space-y-4 border-y md:border-y-0 md:border-x border-outline-variant/30">
              <div className="w-16 h-16 rounded-full bg-secondary/5 border border-secondary/10 flex items-center justify-center mx-auto text-secondary">
                <span className="material-symbols-outlined text-3xl">wb_sunny</span>
              </div>
              <h4 className="font-display-lg text-primary text-lg font-bold">Güneşte Doğal Kurutma</h4>
              <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                Pestil ve kömelerimiz, fırınlama veya kimyasal şoklama işlemine uğramadan, İspir vadisinin kuru rüzgarlarında doğal güneşle kurutulur.
              </p>
            </div>
            <div className="text-center p-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/5 border border-primary/10 flex items-center justify-center mx-auto text-primary">
                <span className="material-symbols-outlined text-3xl">verified_user</span>
              </div>
              <h4 className="font-display-lg text-primary text-lg font-bold">Katkı ve Koruyucu Yok</h4>
              <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                Güneşte doğal yoğunlaştırma ve hijyenik paketleme standartlarıyla koruyucu ve kıvam arttırıcı içermeyen geleneksel üretim.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 8. PRODUCTION TRANSPARENCY SECTION ─── */}
      <section className="py-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto reveal-element">
        <div className="bg-surface-container-low border border-outline-variant/10 rounded-2xl p-8 md:p-12 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-6">
              <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold block">
                Üretim Standartlarımız
              </span>
              <h2 className="font-display-lg text-primary text-3xl md:text-4xl font-bold leading-tight">
                Şeffaf Üretim <br />
                <span className="text-on-surface italic font-serif font-normal">&amp; Kalite İlkelerimiz</span>
              </h2>
              <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                Hasattan kavanoza kadar her aşamada katkısız, izlenebilir ve hijyenik üretim ilkeleriyle çalışıyoruz. Kartlara tıklayarak PEKEFE üretim standartlarını inceleyebilirsiniz.
              </p>
              <div className="pt-4 flex items-center gap-3">
                <span className="material-symbols-outlined text-green-700 text-3xl">verified</span>
                <div>
                  <h4 className="font-label-md font-bold text-xs text-on-surface uppercase tracking-wider">Hijyenik Tesis &amp; Güvenli Ambalaj</h4>
                  <p className="text-[10px] text-on-surface-variant">T.C. Tarım ve Orman Bakanlığı &amp; Türk Gıda Kodeksi Standartlarına Uygun</p>
                </div>
              </div>
            </div>

            {/* Standards Grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {qualityStandards.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveLabCard(idx)}
                  className={`text-left p-6 rounded-xl border transition-all cursor-pointer space-y-3 ${
                    activeLabCard === idx
                      ? "bg-white border-primary shadow-md"
                      : "bg-white/50 border-outline-variant/20 hover:bg-white"
                  }`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-2xl">{item.icon}</span>
                    <span className="font-mono text-[11px] font-bold text-secondary uppercase bg-secondary/10 px-2 py-0.5 rounded">
                      {item.value}
                    </span>
                  </div>
                  <h4 className="font-display-lg text-primary text-sm font-bold uppercase tracking-wide">
                    {item.title}
                  </h4>
                  <p className="text-[10px] text-on-surface-variant/80 font-mono">
                    {item.normal}
                  </p>
                  {activeLabCard === idx && (
                    <p className="text-xs text-on-surface-variant leading-relaxed mt-2 pt-2 border-t border-outline-variant/10 animate-fade-in font-body-sm">
                      {item.desc}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 9. İSPİR HERITAGE SECTION ─── */}
      <section className="py-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto reveal-element">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="relative rounded-2xl overflow-hidden border border-outline-variant/20 shadow-sm aspect-[16/9]">
              <Image
                src="/uploads/ispir-yedi-goller-kackar-manzara.webp"
                alt="İspir Kaçkar Yedi Göller & Çoruh Vadisi Mikrokliması"
                fill
                sizes="(max-width: 1200px) 100vw, 58vw"
                className="object-cover transition-transform duration-700 hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-primary/35 to-transparent z-10"></div>
            </div>
          </div>
          <div className="lg:col-span-5 space-y-6">
            <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold block">
              Coğrafi Vatan
            </span>
            <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold">
              İspir&apos;in Benzersiz Mikrokliması
            </h2>
            <div className="w-12 h-[1px] bg-secondary"></div>
            <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
              Erzurum&apos;un kuzeyinde yer alan İspir, Çoruh vadisinin korunaklı konumu sayesinde sıra dışı bir mikroklimaya sahiptir. Yüksek rakımdaki yoğun güneş ışığı ve geceleri esen serin dağ esintileri, bölgedeki dut, ceviz ve coğrafi işaretli şeker fasulyesinin karakteristik aromasını oluşturur.
            </p>
            <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
              PEKEFE ürünleri gücünü işte bu sert ama cömert coğrafi koşullardan ve nesillerdir korunan geleneksel üretim tekniklerinden alır.
            </p>
          </div>
        </div>
      </section>

      {/* ─── 10. RECIPES & SERVING SUGGESTIONS SECTION ─── */}
      <section className="bg-surface-container-low border-y border-outline-variant/10 py-section-gap reveal-element">
        <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto space-y-16">
          <div className="text-center space-y-3">
            <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold">
              Geleneksel Lezzet Kültürü
            </span>
            <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold">
              Doğal Sunum ve Servis Önerileri
            </h2>
            <div className="w-12 h-[1px] bg-secondary mx-auto"></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            {/* Toggles Column */}
            <div className="lg:col-span-4 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <button
                  onClick={() => setActiveRecipe("tahin")}
                  className={`w-full text-left p-6 rounded-xl border transition-all cursor-pointer ${
                    activeRecipe === "tahin"
                      ? "bg-white border-primary shadow-sm text-primary"
                      : "bg-white/40 border-outline-variant/30 text-on-surface-variant hover:bg-white"
                  }`}
                >
                  <h4 className="font-label-md font-bold text-sm uppercase tracking-wider">Tahin &amp; Pekmez</h4>
                  <p className="text-xs text-on-surface-variant mt-1 line-clamp-1">Kahvaltının en asil ikilisi.</p>
                </button>
                <button
                  onClick={() => setActiveRecipe("findik")}
                  className={`w-full text-left p-6 rounded-xl border transition-all cursor-pointer ${
                    activeRecipe === "findik"
                      ? "bg-white border-primary shadow-sm text-primary"
                      : "bg-white/40 border-outline-variant/30 text-on-surface-variant hover:bg-white"
                  }`}
                >
                  <h4 className="font-label-md font-bold text-sm uppercase tracking-wider">Fındık &amp; Pestil</h4>
                  <p className="text-xs text-on-surface-variant mt-1 line-clamp-1">Doğal bal ile hazırlanan çıtır fındık dokusu.</p>
                </button>
              </div>
              <div className="p-6 bg-white/50 border border-outline-variant/20 rounded-xl hidden lg:block">
                <span className="text-[10px] font-bold text-secondary uppercase tracking-widest block mb-2">Sunum İpucu</span>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Pekmezli sunumlarda seramik, ahşap veya bambu kaşık kullanarak geleneksel sofra keyfini tamamlayabilirsiniz.
                </p>
              </div>
            </div>

            {/* Display Column */}
            <div className="lg:col-span-8">
              {(() => {
                const currentRecipe = recipes[activeRecipe] || recipes.tahin;
                return (
                  <div className="bg-white rounded-2xl overflow-hidden border border-outline-variant/20 shadow-sm grid grid-cols-1 md:grid-cols-2 h-full">
                    <div className="h-64 md:h-full min-h-[320px] relative">
                      <Image
                        key={currentRecipe.bg}
                        src={currentRecipe.bg}
                        alt={currentRecipe.title}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-primary/15 to-transparent z-10"></div>
                    </div>
                    <div className="p-8 md:p-12 flex flex-col justify-center space-y-6">
                      <span className="text-xs text-secondary uppercase font-label-sm tracking-widest">{currentRecipe.quote}</span>
                      <h3 className="font-display-lg text-primary text-2xl font-bold">{currentRecipe.title}</h3>
                      <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                        {currentRecipe.description}
                      </p>
                      <div className="pt-4 border-t border-outline-variant/10 text-xs text-on-surface-variant italic">
                        <strong>Püf Noktası:</strong> {currentRecipe.tips}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 11. CUSTOMER EXPERIENCES SECTION ─── */}
      <section className="py-section-gap px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto reveal-element">
        <div className="text-center space-y-3 mb-16">
          <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold">
            Güven ve Deneyim
          </span>
          <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold">
            Sofralardan Yansıyanlar
          </h2>
          <div className="w-12 h-[1px] bg-secondary mx-auto"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-2xl p-8 border border-outline-variant/20 shadow-sm hover:shadow-md transition-all space-y-6 flex flex-col justify-between relative overflow-hidden group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className="material-symbols-outlined text-base text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  ))}
                </div>
                <span className="text-[10px] font-mono uppercase bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-200/50">Tadım Notu</span>
              </div>
              <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                “PEKEFE&apos;nin Dut Gün Pekmezini tattıktan sonra market raflarındaki pekmezlerden farkı hemen hissediliyor. Şıranın yanmadığı açık kehribar renginden ve boğazı yakmayan o saf meyve lezzetinden anlaşılıyor. Emeğinize sağlık.”
              </p>
            </div>
            <div className="flex items-center gap-3 pt-5 border-t border-outline-variant/15">
              <div className="w-11 h-11 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm border border-primary/20 shadow-inner">
                A.T
              </div>
              <div>
                <h4 className="font-display-lg font-bold text-primary text-sm">Alperen T.</h4>
                <p className="text-[11px] text-on-surface-variant">Ankara · Dut Gün Pekmezi</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-8 border border-outline-variant/20 shadow-sm hover:shadow-md transition-all space-y-6 flex flex-col justify-between relative overflow-hidden group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className="material-symbols-outlined text-base text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  ))}
                </div>
                <span className="text-[10px] font-mono uppercase bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-200/50">Müşteri Deneyimi</span>
              </div>
              <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                “İlave şekersiz yaprak dut pestili ve cevizli kömesi ailece favorimiz oldu. Keten bezde güneşte kurutulmuş o incecik doku ve paketlemedeki özen gerçekten geleneksel gıdanın en temiz hali.”
              </p>
            </div>
            <div className="flex items-center gap-3 pt-5 border-t border-outline-variant/15">
              <div className="w-11 h-11 rounded-full bg-secondary/10 text-secondary font-bold flex items-center justify-center text-sm border border-secondary/20 shadow-inner">
                S.D
              </div>
              <div>
                <h4 className="font-display-lg font-bold text-primary text-sm">Selin D.</h4>
                <p className="text-[11px] text-on-surface-variant">İstanbul · Sade Pestil &amp; Cevizli Köme</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-8 border border-outline-variant/20 shadow-sm hover:shadow-md transition-all space-y-6 flex flex-col justify-between relative overflow-hidden group">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className="material-symbols-outlined text-base text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  ))}
                </div>
                <span className="text-[10px] font-mono uppercase bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold border border-emerald-200/50">Kurumsal İş Ortağı</span>
              </div>
              <p className="text-sm text-on-surface-variant leading-relaxed font-body-md">
                “İspir Cevizli Dut Kömesi ve Coğrafi İşaretli İspir Şeker Fasulyesi şarküterimizin en çok talep gören ürünleri oldu. Ceviz tazeliği, yumuşaklığı ve TKDK onaylı hijyenik tesis standardı müşterilerimize tam güven veriyor.”
              </p>
            </div>
            <div className="flex items-center gap-3 pt-5 border-t border-outline-variant/15">
              <div className="w-11 h-11 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm border border-primary/20 shadow-inner">
                M.E
              </div>
              <div>
                <h4 className="font-display-lg font-bold text-primary text-sm">Mustafa E.</h4>
                <p className="text-[11px] text-on-surface-variant">İzmir · Gurme Şarküteri İşletmecisi</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 12. GALLERY SECTION (8 Hücrelik Dengeli Masaüstü Grid — Boş Hücre Yok) ─── */}
      <section className="py-section-gap border-t border-outline-variant/15 bg-surface-container-low reveal-element">
        <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto space-y-12">
          <div className="text-center space-y-3">
            <span className="text-secondary font-label-md text-sm uppercase tracking-[0.2em] font-semibold">
              Görsel Hikayeler
            </span>
            <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold">
              Atölyemizden Kareler
            </h2>
            <div className="w-12 h-[1px] bg-secondary mx-auto"></div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="relative aspect-square rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group">
              <Image
                src="/uploads/ispir-dut-bahcesi-hasat-baba-ogul.jpg"
                alt="İspir Dut Hasadı"
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                <span className="text-white text-xs font-label-sm tracking-wider uppercase font-bold">İspir Dut Hasadı</span>
              </div>
            </div>
            <div className="relative aspect-[4/5] md:aspect-auto rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group row-span-2">
              <Image
                src="/ispir-modern-tesis.png"
                alt="Pekefe Hijyenik Üretim Tesisimiz"
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                <span className="text-white text-xs font-label-sm tracking-wider uppercase font-bold">Üretim Tesisimiz</span>
              </div>
            </div>
            <div className="relative aspect-square rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group">
              <Image
                src="/pekefe-dut-pekmezi-kavanoz-tr.jpg"
                alt="Pekefe Cam Kavanoz Dolum"
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                <span className="text-white text-xs font-label-sm tracking-wider uppercase font-bold">Cam Kavanoz Dolum</span>
              </div>
            </div>
            <div className="relative aspect-square rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group">
              <Image
                src="/ispir-pestil-kurutma-gercek.png"
                alt="Güneşte Keten Bez Pestil Sergisi"
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                <span className="text-white text-xs font-label-sm tracking-wider uppercase font-bold">Keten Bez Serimi</span>
              </div>
            </div>
            <div className="relative aspect-square rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group">
              <Image
                src="/uploads/ispir-muska-kome-saray-tatlilari.webp"
                alt="Geleneksel Muska & Cevizli Köme"
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                <span className="text-white text-xs font-label-sm tracking-wider uppercase font-bold">Köme &amp; Muska Seçkisi</span>
              </div>
            </div>
            <div className="relative aspect-[2/1] md:aspect-auto col-span-2 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group">
              <Image
                src="/ispir-paketleme-boutique.png"
                alt="PEKEFE Özenli Korumalı Paketleme"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                <span className="text-white text-xs font-label-sm tracking-wider uppercase font-bold">Özenli Korumalı Paketleme</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 13. NEWSLETTER SIGNUP SECTION ─── */}
      <section className="bg-gradient-to-br from-[#4a1220] via-[#5c1729] to-[#3b0d19] text-white py-24 relative overflow-hidden reveal-element border-t border-white/10">
        {/* Ambient lighting & decorative rings */}
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 border border-amber-400/40 rounded-full"></div>
          <div className="absolute -bottom-32 -right-32 w-[500px] h-[500px] border border-amber-400/30 rounded-full"></div>
        </div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-amber-500/10 blur-[120px] pointer-events-none rounded-full"></div>

        <div className="px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto text-center relative z-10">
          {!isSubscribed ? (
            <div className="max-w-2xl mx-auto space-y-8 bg-white/[0.03] border border-white/15 backdrop-blur-md p-8 sm:p-12 rounded-3xl shadow-2xl">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-300 font-bold text-xs uppercase tracking-[0.25em]">
                <span className="material-symbols-outlined text-sm text-amber-400">mail</span>
                PEKEFE BÜLTEN KULÜBÜ
              </div>

              <h2 className="font-display-lg text-white text-3xl md:text-4xl font-bold leading-tight">
                Sınırlı Rekolte ve Özel Tadımlardan <br />
                <span className="italic font-normal font-serif text-amber-300">İlk Siz Haberdar Olun.</span>
              </h2>

              <p className="text-sm text-white/80 max-w-md mx-auto font-light leading-relaxed">
                İspir yaylalarının en özel rekolte ürünleri ve özel kampanya fırsatlarından haberdar olmak için bültenimize katılın.
              </p>

              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto pt-2">
                <input
                  type="email"
                  required
                  placeholder="E-posta adresinizi giriniz..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-grow bg-white text-slate-900 placeholder:text-slate-400 border border-white/30 rounded-xl px-5 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white shadow-inner transition-all"
                />
                <button
                  type="submit"
                  disabled={submittingSub}
                  className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-bold uppercase tracking-wider px-8 py-4 rounded-xl shadow-lg hover:shadow-amber-400/25 transition-all duration-300 active:scale-95 text-sm whitespace-nowrap cursor-pointer"
                >
                  {submittingSub ? "Kaydediliyor..." : "Abone Ol"}
                </button>
              </form>

              {/* Trust Indicators */}
              <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-center gap-6 text-xs text-white/70">
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-amber-400 text-base">verified</span>
                  %100 Doğal &amp; Şeker İlavesiz
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-amber-400 text-base">lock</span>
                  Spam Gönderilmez
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-amber-400 text-base">card_giftcard</span>
                  Özel Rekolte Ayrıcalıkları
                </span>
              </div>
            </div>
          ) : (
            <div className="animate-fade-in py-8 space-y-4 max-w-md mx-auto bg-white/[0.04] border border-amber-400/30 backdrop-blur-md p-8 rounded-3xl shadow-2xl">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 mb-2">
                <span className="material-symbols-outlined text-amber-300 text-3xl">mark_email_read</span>
              </div>
              <h3 className="font-display-lg text-white text-2xl font-bold">Aboneliğiniz Tamamlandı</h3>
              <p className="font-body-md text-white/85 leading-relaxed text-sm">
                Kaydınız <strong className="text-amber-300 font-bold">{email}</strong> e-posta adresiyle başarıyla gerçekleştirildi. Özel rekolte duyurularımız gelen kutunuza ulaştırılacaktır.
              </p>
            </div>
          )}
        </div>
      </section>
      <Toast message={toastMsg} isOpen={toastOpen} onClose={() => setToastOpen(false)} />
    </div>
  );
}
