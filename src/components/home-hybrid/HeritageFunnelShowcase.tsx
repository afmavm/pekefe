"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { CraftStepsIcon, SeasonCalendarIcon, MicroclimateIcon } from "@/components/ui/PekefeArtisanIcons";

const STEPS = [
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

const SEASONS: Record<
  string,
  { label: string; name: string; months: string; climate: string; story: string; image: string; action: string }
> = {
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
      "Dutların en tatlı ve dolgun olduğu dönemdir. Dört kişilik hasavan bezleri gerilerek toprağa değmeden hasat başlar. Sıkılan saf dut şırası ateşte yakılmadan İspir güneşi altında sabırla yoğunlaştırılır.",
    image: "/uploads/ispir-dut-bahcesi-hasat-baba-ogul.jpg",
    action: "Hasavan Hasadı & Güneşte Yoğunlaştırma",
  },
  sonbahar: {
    label: "Sonbahar",
    name: "Sonbahar (Hasat Toplama & Köme)",
    months: "EYLÜL - KASIM",
    climate: "Rakım: 1500m - 2000m | Sıcaklık: 12°C - 20°C",
    story:
      "Yerli İspir cevizlerinin kabuklarından ayrılıp ipe dizildiği, dut şırası herlesine daldırılarak hazırlanan kömelerin doğal kurutulduğu ve yeni mahsul İspir şeker fasulyesinin hasat edildiği dönem.",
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

const RECIPES = {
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

const REVIEWS = [
  {
    initials: "A.T",
    badge: "Tadım Notu",
    name: "Alperen T.",
    meta: "Ankara · Dut Gün Pekmezi",
    quote:
      "PEKEFE'nin Dut Gün Pekmezini tattıktan sonra market raflarındaki pekmezlerden farkı hemen hissediliyor. Şıranın yanmadığı açık kehribar renginden ve boğazı yakmayan o saf meyve lezzetinden anlaşılıyor.",
  },
  {
    initials: "S.D",
    badge: "Müşteri Deneyimi",
    name: "Selin D.",
    meta: "İstanbul · Sade Pestil & Cevizli Köme",
    quote:
      "İlave şekersiz yaprak dut pestili ve cevizli kömesi ailece favorimiz oldu. Keten bezde güneşte kurutulmuş o incecik doku ve paketlemedeki özen gerçekten geleneksel gıdanın en temiz hali.",
  },
  {
    initials: "M.E",
    badge: "Kurumsal İş Ortağı",
    name: "Mustafa E.",
    meta: "İzmir · Yöresel Şarküteri İşletmecisi",
    quote:
      "İspir Cevizli Dut Kömesi ve Coğrafi İşaretli İspir Şeker Fasulyesi şarküterimizin en çok talep gören ürünleri oldu. Ceviz tazeliği ve TKDK onaylı hijyenik tesis standardı müşterilerimize tam güven veriyor.",
  },
];

const GALLERY = [
  { src: "/uploads/ispir-dut-bahcesi-hasat-baba-ogul.jpg", label: "İspir Dut Hasadı", span: "" },
  { src: "/ispir-modern-tesis.png", label: "Üretim Tesisimiz", span: "" },
  { src: "/pekefe-dut-pekmezi-kavanoz-tr.jpg", label: "Cam Kavanoz Dolum", span: "" },
  { src: "/ispir-pestil-kurutma-gercek.png", label: "Keten Bez Serimi", span: "" },
];

export function HeritageFunnelShowcase() {
  const [activeTab, setActiveTab] = useState<"uretim" | "hasat" | "mikroklima">("uretim");
  const [activeStep, setActiveStep] = useState(0);
  const [stepImageOverride, setStepImageOverride] = useState<string | null>(null);
  const [activeSeason, setActiveSeason] = useState("yaz");
  const [activeRecipe, setActiveRecipe] = useState<"tahin" | "findik">("tahin");

  const currentSeason = SEASONS[activeSeason] || SEASONS.yaz;
  const currentRecipe = RECIPES[activeRecipe] || RECIPES.tahin;

  return (
    <div id="hikaye" className="w-full bg-[#F2EDE3] text-[#1D1A16] scroll-mt-24">
      {/* ─── 1. FOUNDER HERITAGE: İLHAN EFE MİRASI & REAL PHOTOS ─── */}
      <section className="py-16 md:py-24 px-5 md:px-12 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#9F3524] font-semibold block">
              Köklere Dönüş · İlhan Efe Mirası
            </span>
            <h2
              className="font-display font-bold tracking-[-0.025em] leading-[1.06] text-[#1D1A16]"
              style={{ fontSize: "clamp(2rem, 3.8vw, 3rem)" }}
            >
              Güneşle Yoğunlaşan
              <br />
              <span className="italic font-normal text-[#493326]">İspir Zanaat Geleneği</span>
            </h2>
            <div className="w-12 h-[1px] bg-[#9F3524]/45" />
            <p className="text-sm sm:text-base text-[#1D1A16]/80 leading-relaxed">
              Erzurum&apos;un İspir ilçesinde emekli öğretmen <strong>İlhan Efe</strong>&apos;nin çocukluktan bildiği pekmez zanaatını, 2013 TKDK desteği ve Avrupa Birliği hijyen standartlarıyla buluşturup 2014&apos;te kurduğu PEKEFE&apos;de dutlarımız 4 kişinin gergin tuttuğu <strong>hasavan (keten bez)</strong> üzerine toprağa değmeden dökülür.
            </p>
            <p className="text-sm text-[#1D1A16]/75 leading-relaxed">
              Dut şırası yüksek ateşte yakılmaz; İspir&apos;in nemsiz yayla güneşi altında sabırla yoğunlaştırılır. Üretim posaları ise sıfır atık anlayışıyla kurutulup hayvan yemi olarak yöre çiftçilerine kazandırılır.
            </p>
            <div className="pt-2">
              <Link
                href="/hikayemiz"
                className="inline-flex items-center px-5 py-2.5 rounded-full border border-[#1D1A16]/45 text-xs font-semibold text-[#1D1A16] hover:bg-[#1D1A16] hover:text-[#FAF7F0] transition-colors"
              >
                Kuruluş Hikâyemizin Tamamı
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-3.5 sm:gap-5 items-stretch">
            <div className="relative aspect-[4/5] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#1D1A16]/12 shadow-sm">
              <Image
                src="/uploads/ispir-kackar-yaylalari-manzara.webp"
                alt="İspir Kaçkar Yaylaları"
                fill
                sizes="(max-width: 768px) 50vw, 33vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
              <span className="absolute bottom-3.5 left-3.5 sm:bottom-5 sm:left-5 text-white font-display text-sm sm:text-lg font-bold">
                İspir Yaylaları
              </span>
            </div>

            <div className="relative aspect-[4/5] rounded-2xl sm:rounded-3xl overflow-hidden border border-[#1D1A16]/12 shadow-sm sm:mt-10">
              <Image
                src="/uploads/ispir_hikayemiz_ilhan_efe_beyaz_dut.jpg"
                alt="İlhan Efe Geleneksel Hasat"
                fill
                sizes="(max-width: 768px) 50vw, 33vw"
                className="object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
              <span className="absolute bottom-3.5 left-3.5 sm:bottom-5 sm:left-5 text-white font-display text-sm sm:text-lg font-bold">
                İlhan Efe Hasadı
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 2. 5 STEPS · 4 SEASONS · 2200M MICROCLIMATE (PORTED FROM LIVE /) ─── */}
      <section className="py-16 md:py-22 px-5 md:px-12 bg-[#EAE3D2] border-y border-[#1D1A16]/10">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center space-y-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#9F3524] font-semibold block">
              İspir&apos;den Kavanoza Zanaat
            </span>
            <h2
              className="font-display font-bold tracking-[-0.025em] text-[#1D1A16]"
              style={{ fontSize: "clamp(1.9rem, 3.8vw, 2.9rem)" }}
            >
              Üretimimiz, Hasat Takvimimiz &amp; Mikroklima
            </h2>
          </div>

          {/* 3 Clean Editorial Tabs with Morphing Spring Pill */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {[
              { key: "uretim" as const, label: "5 Adımda Üretim", sub: "Hasattan Kavanoza" },
              { key: "hasat" as const, label: "4 Mevsim Hasat Takvimi", sub: "12 Aylık Döngü" },
              { key: "mikroklima" as const, label: "İspir Mikrokliması", sub: "2200m Rakım" },
            ].map((tab) => {
              const isAct = activeTab === tab.key;
              const stroke = isAct ? "#FAF7F0" : "#493326";
              const accent = isAct ? "rgba(197, 139, 50, 0.35)" : "rgba(159, 53, 36, 0.18)";
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative inline-flex items-center gap-2.5 pl-2.5 pr-5 py-2 rounded-full border transition-colors cursor-pointer ${
                    isAct
                      ? "text-[#FAF7F0] border-[#1D1A16]"
                      : "bg-[#FAF7F0] text-[#1D1A16] border-[#1D1A16]/15 hover:border-[#9F3524]/45"
                  }`}
                >
                  {isAct && (
                    <motion.span
                      layoutId="heritage-tab-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#1D1A16] shadow-sm"
                    />
                  )}
                  <span
                    className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${
                      isAct ? "bg-white/15" : "bg-[#EAE3D2]"
                    }`}
                  >
                    {tab.key === "uretim" && <CraftStepsIcon stroke={stroke} accent={accent} className="w-4 h-4" />}
                    {tab.key === "hasat" && <SeasonCalendarIcon stroke={stroke} accent={accent} className="w-4 h-4" />}
                    {tab.key === "mikroklima" && <MicroclimateIcon stroke={stroke} accent={accent} className="w-4 h-4" />}
                  </span>
                  <span className="relative z-10 text-left">
                    <span className="block text-xs font-bold leading-tight">{tab.label}</span>
                    <span className={`block text-[10px] font-mono ${isAct ? "text-[#C58B32]" : "text-[#9F3524]"}`}>
                      {tab.sub}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
          {activeTab === "uretim" && (
            <motion.div
              key="tab-uretim"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              <div className="lg:col-span-4 space-y-2.5">
                {STEPS.map((st, idx) => {
                  const act = activeStep === idx;
                  return (
                    <button
                      key={st.title}
                      type="button"
                      onClick={() => {
                        setActiveStep(idx);
                        setStepImageOverride(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-[background-color,border-color,transform] duration-200 cursor-pointer flex items-center gap-3 active:scale-[0.99] ${
                        act
                          ? "bg-[#FAF7F0] border-[#9F3524] text-[#1D1A16] shadow-xs"
                          : "bg-[#FAF7F0]/60 border-[#1D1A16]/10 text-[#1D1A16]/75 hover:bg-[#FAF7F0]"
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full font-mono font-bold text-xs shrink-0 flex items-center justify-center transition-colors ${
                          act ? "bg-[#9F3524] text-white" : "bg-[#EAE3D2] text-[#493326]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-xs sm:text-sm leading-snug">{st.title}</span>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-8 bg-[#FAF7F0] rounded-3xl overflow-hidden border border-[#1D1A16]/12 grid grid-cols-1 md:grid-cols-2">
                <div className="relative min-h-[290px] h-72 md:h-full overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={stepImageOverride || STEPS[activeStep].image}
                      initial={{ opacity: 0, scale: 1.03 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0"
                    >
                      <Image
                        src={stepImageOverride || STEPS[activeStep].image}
                        alt={STEPS[activeStep].title}
                        fill
                        sizes="(max-width: 768px) 100vw, 40vw"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                </div>
                <div className="p-7 md:p-9 flex flex-col justify-center space-y-4">
                  <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#9F3524] font-semibold">
                    Aşama 0{activeStep + 1} / 05
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#1D1A16] leading-snug">
                    {STEPS[activeStep].title}
                  </h3>
                  <p className="text-sm text-[#1D1A16]/80 leading-relaxed">{STEPS[activeStep].desc}</p>

                  {STEPS[activeStep].gallery && (
                    <div className="pt-2 border-t border-[#1D1A16]/10 space-y-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#9F3524] font-semibold block">
                        Otantik Ambalaj Çeşitlerimiz
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {STEPS[activeStep].gallery!.map((g) => (
                          <button
                            key={g.src}
                            type="button"
                            onClick={() => setStepImageOverride(g.src)}
                            className="relative aspect-square rounded-xl overflow-hidden border border-[#1D1A16]/15 hover:border-[#9F3524] cursor-pointer"
                            title={g.label}
                          >
                            <Image src={g.src} alt={g.label} fill sizes="72px" className="object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="inline-flex items-center gap-1.5 text-xs text-[#493326] font-semibold pt-1">
                    <ShieldCheck className="w-4 h-4 text-[#9F3524]" />
                    Kimyasal Katkı ve Yapay Koruyucu Yoktur
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "hasat" && (
            <motion.div
              key="tab-hasat"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                {Object.keys(SEASONS).map((k) => {
                  const s = SEASONS[k];
                  const act = activeSeason === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setActiveSeason(k)}
                      className={`p-4 rounded-2xl border text-left transition-[background-color,color,border-color] duration-200 cursor-pointer ${
                        act
                          ? "bg-[#1D1A16] border-[#1D1A16] text-[#FAF7F0]"
                          : "bg-[#FAF7F0] border-[#1D1A16]/15 text-[#1D1A16] hover:border-[#9F3524]/45"
                      }`}
                    >
                      <span className="block text-[10px] font-mono uppercase tracking-wider opacity-75">
                        {s.months}
                      </span>
                      <span className="font-display text-base font-bold block mt-1">{s.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 bg-[#FAF7F0] rounded-3xl border border-[#1D1A16]/12 p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="space-y-3">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#EAE3D2] text-[#9F3524] text-[10px] font-mono font-bold uppercase tracking-wider">
                    {currentSeason.action}
                  </span>
                  <h3 className="font-display text-2xl font-bold text-[#1D1A16] leading-tight">
                    {currentSeason.name}
                  </h3>
                  <p className="text-xs font-mono text-[#9F3524] border-b border-[#1D1A16]/10 pb-2.5">
                    {currentSeason.climate}
                  </p>
                  <p className="text-sm text-[#1D1A16]/80 leading-relaxed">{currentSeason.story}</p>
                </div>
                <div className="relative aspect-[4/5] rounded-2xl overflow-hidden">
                  <Image src={currentSeason.image} alt={currentSeason.name} fill sizes="320px" className="object-cover" />
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "mikroklima" && (
            <motion.div
              key="tab-mikroklima"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#FAF7F0] rounded-3xl border border-[#1D1A16]/12 p-6 md:p-8"
            >
              <div className="lg:col-span-7 relative aspect-[16/9] rounded-2xl overflow-hidden">
                <Image
                  src="/uploads/ispir-yedi-goller-kackar-manzara.webp"
                  alt="İspir Kaçkar Yedi Göller & Çoruh Vadisi Mikrokliması"
                  fill
                  sizes="(max-width: 1200px) 100vw, 55vw"
                  className="object-cover"
                />
              </div>
              <div className="lg:col-span-5 space-y-4">
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#9F3524] font-semibold block">
                  Coğrafi Vatan · 2200m Rakım
                </span>
                <h3 className="font-display text-2xl md:text-3xl font-bold text-[#1D1A16]">
                  İspir&apos;in Benzersiz Mikrokliması
                </h3>
                <p className="text-sm text-[#1D1A16]/80 leading-relaxed">
                  Erzurum&apos;un kuzeyinde yer alan İspir, Çoruh vadisinin korunaklı konumu sayesinde sıra dışı bir mikroklimaya sahiptir. Yüksek rakımdaki yoğun güneş ışığı ve geceleri esen serin dağ esintileri, bölgedeki dut, ceviz ve coğrafi işaretli şeker fasulyesinin karakteristik aromasını oluşturur.
                </p>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </section>

      {/* ─── 3. SERVING SUGGESTIONS + CUSTOMER EXPERIENCES + WORKSHOP GALLERY ─── */}
      <section className="py-16 md:py-24 px-5 md:px-12 max-w-6xl mx-auto space-y-20">
        {/* Pairing / Serving Guide */}
        <div className="space-y-8">
          <div className="text-center space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#9F3524] font-semibold block">
              Geleneksel Lezzet Kültürü
            </span>
            <h2
              className="font-display font-bold tracking-[-0.025em] text-[#1D1A16]"
              style={{ fontSize: "clamp(1.9rem, 3.6vw, 2.8rem)" }}
            >
              Doğal Sunum ve Servis Önerileri
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-4 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                {[
                  { id: "tahin" as const, title: "Tahin & Pekmez", sub: "Kahvaltının en asil ikilisi." },
                  { id: "findik" as const, title: "Fındık & Pestil", sub: "Doğal bal ve çıtır fındık dokusu." },
                ].map((r) => {
                  const act = activeRecipe === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRecipe(r.id)}
                      className={`w-full text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                        act
                          ? "bg-[#FAF7F0] border-[#9F3524] shadow-xs"
                          : "bg-[#FAF7F0]/55 border-[#1D1A16]/12 hover:bg-[#FAF7F0]"
                      }`}
                    >
                      <p className="font-sans font-bold text-sm text-[#1D1A16]">{r.title}</p>
                      <p className="text-xs text-[#1D1A16]/70 mt-1">{r.sub}</p>
                    </button>
                  );
                })}
              </div>
              <div className="p-5 bg-[#EAE3D2]/80 border border-[#1D1A16]/10 rounded-2xl hidden lg:block">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#9F3524] font-bold block mb-1.5">
                  Sunum İpucu
                </span>
                <p className="text-xs text-[#1D1A16]/75 leading-relaxed">
                  Pekmezli sunumlarda seramik, ahşap veya bambu kaşık kullanarak geleneksel sofra keyfini tamamlayabilirsiniz.
                </p>
              </div>
            </div>

            <div className="lg:col-span-8 bg-[#FAF7F0] rounded-3xl overflow-hidden border border-[#1D1A16]/12 grid grid-cols-1 md:grid-cols-2">
              <div className="relative min-h-[260px] h-64 md:h-full">
                <Image
                  key={currentRecipe.bg}
                  src={currentRecipe.bg}
                  alt={currentRecipe.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <div className="p-7 md:p-10 flex flex-col justify-center space-y-4">
                <span className="font-display italic text-xs text-[#9F3524]">{currentRecipe.quote}</span>
                <h3 className="font-display text-2xl font-bold text-[#1D1A16] leading-snug">{currentRecipe.title}</h3>
                <p className="text-sm text-[#1D1A16]/80 leading-relaxed">{currentRecipe.description}</p>
                <p className="pt-3 border-t border-[#1D1A16]/10 text-xs text-[#1D1A16]/70 italic">
                  <strong>Püf Noktası:</strong> {currentRecipe.tips}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Verified Customer & Partner Social Proof */}
        <div className="space-y-8">
          <div className="text-center space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#9F3524] font-semibold block">
              Güven ve Deneyim
            </span>
            <h2
              className="font-display font-bold tracking-[-0.025em] text-[#1D1A16]"
              style={{ fontSize: "clamp(1.9rem, 3.6vw, 2.8rem)" }}
            >
              Sofralardan Yansıyanlar
            </h2>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory md:grid md:grid-cols-3 gap-4 md:gap-6 pb-2 -mx-2 px-2 md:mx-0 md:px-0 no-scrollbar">
            {REVIEWS.map((rev) => (
              <div
                key={rev.name}
                className="min-w-[82vw] sm:min-w-[58vw] md:min-w-0 snap-center bg-[#FAF7F0] rounded-3xl p-6 sm:p-7 border border-[#1D1A16]/12 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-1 text-[#C58B32]" aria-label="5 yıldız">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <svg key={i} viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>
                    <span className="text-[10px] font-mono uppercase bg-[#EAE3D2] text-[#493326] px-2.5 py-0.5 rounded-full font-semibold">
                      {rev.badge}
                    </span>
                  </div>
                  <p className="text-sm text-[#1D1A16]/80 leading-relaxed">“{rev.quote}”</p>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-[#1D1A16]/10">
                  <div className="w-10 h-10 rounded-full bg-[#1D1A16] text-[#FAF7F0] font-bold flex items-center justify-center text-xs">
                    {rev.initials}
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-sm text-[#1D1A16]">{rev.name}</h4>
                    <p className="text-[11px] text-[#1D1A16]/65">{rev.meta}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real Production & Safe Packaging Bento Gallery */}
        <div className="space-y-8">
          <div className="text-center space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#9F3524] font-semibold block">
              Görsel Hikâyeler
            </span>
            <h2
              className="font-display font-bold tracking-[-0.025em] text-[#1D1A16]"
              style={{ fontSize: "clamp(1.9rem, 3.6vw, 2.8rem)" }}
            >
              Atölyemizden Kareler
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {GALLERY.map((item) => (
              <div
                key={item.src}
                className={`relative aspect-[4/3] md:aspect-square rounded-2xl overflow-hidden border border-[#1D1A16]/12 group ${item.span}`}
              >
                <Image
                  src={item.src}
                  alt={item.label}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent md:bg-black/45 md:bg-none md:opacity-0 md:group-hover:opacity-100 transition-opacity flex items-end p-3 sm:p-4">
                  <span className="text-white text-[10px] sm:text-xs font-mono uppercase tracking-wider font-semibold">
                    {item.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
