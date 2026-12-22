"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown, ShieldCheck, Sparkles } from "lucide-react";
import { slugifyTr } from "@/lib/category-utils";

interface FormaCraftShowcaseProps {
  products: any[];
  onQuickAdd: (product: any) => void;
}

const CRAFT_CHAPTERS = [
  {
    id: "pekmez",
    tab: "01 · Gün Pekmezi",
    eyebrow: "ZANAAT BÖLÜMÜ · 01 / 03",
    headlineTop: "Gelenek burada",
    headlineBottom: "başlar.",
    copy: "İspir yaylalarında hasavan bezine toplanan beyaz dutlar yüksek ateşte yakılmadan, güneşin doğal sıcaklığında sabırla yoğunlaşır.",
    proofTags: ["Hasavan Hasadı", "%100 Beyaz Dut Şırası", "Güneşte Yoğunlaşma"],
    ctaText: "Gün Pekmezini İncele",
    ctaHref: "/pekmez-cesitleri/dut-gun-pekmezi",
    secondaryText: "Hikâyemiz",
    secondaryHref: "/hikayemiz",
    cutout: "/cutouts/pekmez-jar.webp",
    aspectClass: "w-56 h-[340px] sm:w-64 sm:h-[385px] md:w-72 md:h-[420px]",
    alt: "PEKEFE İspir Dut Gün Pekmezi",
  },
  {
    id: "pestil",
    tab: "02 · Yaprak Pestil",
    eyebrow: "ZANAAT BÖLÜMÜ · 02 / 03",
    headlineTop: "Sabırla serilen",
    headlineBottom: "ince yaprak.",
    copy: "Taze dut şırası, süt ve unla hazırlanan harç keten sergiler üzerine yayılır; İspir'in temiz dağ rüzgârı ve güneşi altında kurutulur.",
    proofTags: ["Keten Sergide Kurutma", "Katkısız Dut Herlesi", "İlave Şekersiz"],
    ctaText: "Pestil Çeşitlerini Gör",
    ctaHref: "/pestil-cesitleri",
    secondaryText: "Sade Dut Pestili",
    secondaryHref: "/pestil-cesitleri/sade-dut-pestili",
    cutout: "/cutouts/pestil-yaprak.webp",
    aspectClass: "w-64 h-[265px] sm:w-72 sm:h-[305px] md:w-[330px] md:h-[345px]",
    alt: "PEKEFE Doğal İspir Sade Yaprak Dut Pestili",
  },
  {
    id: "kome",
    tab: "03 · Çift Çekim Köme",
    eyebrow: "ZANAAT BÖLÜMÜ · 03 / 03",
    headlineTop: "Pamuk ipe",
    headlineBottom: "dizilen ceviz.",
    copy: "Yerli İspir cevizleri pamuk ipe dizilir; beyaz dut şırası, süt ve un harcına iki kez çekilip yayla rüzgârında kıvam alır.",
    proofTags: ["Yerli İspir Cevizi", "Çift Kat Dut Herlesi", "Glikozsuz"],
    ctaText: "Köme Çeşitlerini Gör",
    ctaHref: "/kome-cesitleri",
    secondaryText: "Cevizli Köme",
    secondaryHref: "/kome-cesitleri/cevizli-kome",
    cutout: "/cutouts/kome-cift-cekim.webp",
    aspectClass: "w-[285px] h-[140px] sm:w-[385px] sm:h-[188px] md:w-[465px] md:h-[225px]",
    alt: "PEKEFE İspir Çift Çekim Cevizli Dut Kömesi",
  },
];

interface TransparencyPrinciple {
  id: string;
  num: string;
  title: string;
  short: string;
  badge: string;
  detail: string;
  impact: string;
  mediaSrc: string;
  isPhoto: boolean;
  mediaAlt: string;
}

const TRANSPARENCY_PRINCIPLES: TransparencyPrinciple[] = [
  {
    id: "hasavan",
    num: "01",
    title: "Hasavan Bezine Hasat",
    short: "Toprağa değmeyen beyaz dut",
    badge: "2000m–2200m İspir Yaylası",
    detail:
      "Çoruh Vadisi'ndeki asırlık dut ağaçlarından meyveler yerle temas etmeden, dört kişinin gergin tuttuğu dokuma hasavan bezine silkelenir.",
    impact: "İlk adımdan itibaren tozdan arındırılmış, dolgun ve özlü meyve seçimi.",
    mediaSrc: "/uploads/ispir-saf-beyaz-dut-toplama.webp",
    isPhoto: true,
    mediaAlt: "İspir yaylalarında hasavan bezine beyaz dut hasadı",
  },
  {
    id: "sun",
    num: "02",
    title: "Güneşte Doğal Yoğunlaşma",
    short: "Yüksek ateşte yakılmayan şıra",
    badge: "Açık Kehribar · Doğal Kıvam",
    detail:
      "Dut gün pekmezimiz yüksek alevde uzun süre kaynatılmaz; geniş kaplarda İspir güneşinin doğal sıcaklığıyla sabırla yoğunlaştırılır.",
    impact: "Boğazı yakan acımsı karamel tadı yerine meyvemsi, akışkan bir içim sunar.",
    mediaSrc: "/cutouts/pekmez-jar.webp",
    isPhoto: false,
    mediaAlt: "PEKEFE İspir Dut Gün Pekmezi cam kavanozu",
  },
  {
    id: "clean",
    num: "03",
    title: "Sıfır Glikoz & İlave Şeker",
    short: "Yalnızca meyve ve yerli ceviz",
    badge: "%100 Katkısız Reçete",
    detail:
      "Pekmez, pestil ve köme serilerimizde rafine şeker, glikoz şurubu, kıvam artırıcı veya koruyucu madde hiçbir aşamada kullanılmaz.",
    impact: "Tatlılığını yapay şuruplardan değil, yalnızca İspir dutunun kendi özünden alır.",
    mediaSrc: "/cutouts/kome-cift-cekim.webp",
    isPhoto: false,
    mediaAlt: "PEKEFE Çift Çekim Cevizli Dut Kömesi",
  },
  {
    id: "tkdk",
    num: "04",
    title: "TKDK Standartları & Sıfır Atık",
    short: "İzlenebilir modern tesis",
    badge: "İşletme Kaydı · TR-25-K-006126",
    detail:
      "2014'ten beri Çamlıca'daki TKDK & AB uyumlu tesisimizde hijyenik cam/vakum paketleme yapılır; sıkmadan kalan dut posaları yöre çiftçilerine yem olarak kazandırılır.",
    impact: "Tarladan sofraya kayıtlı gıda güvenliği ve doğaya sıfır atık duyarlılığı.",
    mediaSrc: "/ispir-pestil-kurutma-gercek.png",
    isPhoto: true,
    mediaAlt: "İspir güneşinde keten bezler üzerinde kurutulan dut pestili",
  },
];

export function FormaCraftShowcase({ products, onQuickAdd }: FormaCraftShowcaseProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [activePrincipleId, setActivePrincipleId] = useState<string>("hasavan");
  const [showHorisInfo, setShowHorisInfo] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 60, damping: 18 });
  const smoothY = useSpring(mouseY, { stiffness: 60, damping: 18 });
  const berryX = useTransform(smoothX, (v) => v * 16);
  const berryY = useTransform(smoothY, (v) => v * 14);
  const walnutX = useTransform(smoothX, (v) => v * -18);
  const walnutY = useTransform(smoothY, (v) => v * -12);

  const chapter = CRAFT_CHAPTERS[chapterIdx] || CRAFT_CHAPTERS[0];
  const activePrinciple =
    TRANSPARENCY_PRINCIPLES.find((p) => p.id === activePrincipleId) || TRANSPARENCY_PRINCIPLES[0];

  const handleAtelierMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2);
    mouseY.set(((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2);
  };

  const flagship = useMemo(() => {
    return (
      products.find((p) => {
        const n = String(p?.name || "").toLocaleLowerCase("tr-TR");
        return n.includes("dut pekmezi") && !n.includes("karadut");
      }) ||
      products[0] ||
      null
    );
  }, [products]);

  const flagshipHref = flagship
    ? `/urun/${flagship.slug || slugifyTr(flagship.name) || flagship.id}`
    : "/kategoriler";

  return (
    <div id="zanaat" className="w-full overflow-hidden">
      {/* ─── SECTION 1: CREAM EDITORIAL SPLIT + 3-CHAPTER CRAFT SHOWCASE ─── */}
      <section className="bg-[#F2EDE3] text-[#261E18] py-16 md:py-24 px-6 md:px-14 border-t border-[#8B5E3C]/12">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[#FAF6EE] border border-[#8B5E3C]/18 shadow-xs">
              {CRAFT_CHAPTERS.map((ch, idx) => {
                const act = idx === chapterIdx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChapterIdx(idx)}
                    aria-pressed={act}
                    className={`px-3.5 py-1.5 rounded-xl font-sans text-xs font-semibold transition-all cursor-pointer ${
                      act
                        ? "bg-[#6B1D2F] text-[#FFFDF8] shadow-xs"
                        : "text-[#4A3D36] hover:text-[#6B1D2F] hover:bg-white/80"
                    }`}
                  >
                    {ch.tab}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={chapter.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="space-y-4"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-sans font-bold uppercase tracking-[0.16em] text-[#6B1D2F]">
                  <Sparkles className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" />
                  {chapter.eyebrow}
                </span>

                <h2
                  className="font-display font-bold tracking-[-0.025em] leading-[1.02] text-[#261E18]"
                  style={{ fontSize: "clamp(2.35rem, 4.6vw, 4rem)" }}
                >
                  {chapter.headlineTop}
                  <br />
                  {chapter.headlineBottom}
                </h2>

                <p className="font-sans text-[14.5px] sm:text-base text-[#4A3D36] max-w-[52ch] leading-[1.65] border-l-2 border-[#C58B32] pl-3.5">
                  {chapter.copy}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {chapter.proofTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 rounded-full bg-[#FAF6EE] border border-[#8B5E3C]/18 text-[11px] font-sans font-semibold text-[#4A3D36]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <Link
                    href={chapter.ctaHref}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B1D2F] hover:bg-[#521120] font-sans text-xs font-semibold text-[#FFFDF8] transition-all shadow-[0_6px_18px_rgba(107,29,47,0.16)] cursor-pointer active:scale-[0.98]"
                  >
                    <span>{chapter.ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href={chapter.secondaryHref}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#8B5E3C]/28 font-sans text-xs font-semibold text-[#261E18] hover:border-[#6B1D2F] hover:text-[#6B1D2F] hover:bg-[#FAF6EE] transition-colors cursor-pointer"
                  >
                    <span>{chapter.secondaryText}</span>
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:col-span-6 flex flex-col items-center justify-center relative min-h-[340px] sm:min-h-[410px]">
            {/* Warm Architectural Linen Halo Backdrop behind Product */}
            <div
              aria-hidden="true"
              className="absolute w-72 h-72 sm:w-88 sm:h-88 md:w-[370px] md:h-[370px] rounded-full bg-gradient-to-br from-[#FAF6EE] via-[#EBE2D1] to-[#E2D6C0] border border-[#8B5E3C]/14 shadow-[inset_0_2px_20px_rgba(255,255,255,0.65)]"
            />
            <AnimatePresence mode="wait">
              <motion.div
                key={`cut-${chapter.id}`}
                initial={{ opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: -12 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 flex flex-col items-center"
              >
                <motion.div
                  animate={{ y: [0, -9, 0] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
                  className={`relative ${chapter.aspectClass}`}
                  style={{ filter: "drop-shadow(0 20px 28px rgba(38,30,24,0.22))" }}
                >
                  <Image src={chapter.cutout} alt={chapter.alt} fill sizes="480px" className="object-contain" />
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Interactive Chapter Stepper & Progress Dots */}
        <div className="mt-10 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setChapterIdx((prev) => (prev - 1 + CRAFT_CHAPTERS.length) % CRAFT_CHAPTERS.length)}
            aria-label="Önceki zanaat bölümü"
            className="w-8 h-8 rounded-full border border-[#8B5E3C]/28 flex items-center justify-center text-[#261E18] hover:border-[#6B1D2F] hover:text-[#6B1D2F] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-2">
            {CRAFT_CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChapterIdx(idx)}
                aria-label={`${ch.tab} hikayesini göster`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === chapterIdx ? "w-7 bg-[#6B1D2F]" : "w-2 bg-[#8B5E3C]/30 hover:bg-[#6B1D2F]/60"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setChapterIdx((prev) => (prev + 1) % CRAFT_CHAPTERS.length)}
            aria-label="Sonraki zanaat bölümü"
            className="w-8 h-8 rounded-full border border-[#8B5E3C]/28 flex items-center justify-center text-[#261E18] hover:border-[#6B1D2F] hover:text-[#6B1D2F] transition-colors cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* ─── SECTION 2: HERITAGE BURGUNDY PRODUCTION TRANSPARENCY ATELIER ─── */}
      <section
        onPointerMove={handleAtelierMove}
        onMouseLeave={() => {
          mouseX.set(0);
          mouseY.set(0);
        }}
        className="relative text-[#F6F0E6] py-16 md:py-24 px-5 md:px-14 overflow-hidden"
        style={{ background: "linear-gradient(155deg, #5A1424 0%, #3A0A15 100%)" }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #C58B32 0%, transparent 70%)" }}
        />

        <div className="relative z-10 max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/15 pb-7 mb-10">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-flex items-center gap-2 text-[11px] font-sans font-bold uppercase tracking-[0.18em] text-[#E5BA6D]">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                ÜRETİM ANAYASAMIZ · TR-25-K-006126 · 2014&apos;TEN BERİ
              </span>
              <h2
                className="font-display font-bold tracking-[-0.02em] leading-[1.06] text-[#FFFDF8]"
                style={{ fontSize: "clamp(1.95rem, 3.8vw, 3.1rem)" }}
              >
                Kavanozdaki saflık, tarladaki ilk adımda başlar.
              </h2>
            </div>
            <p className="font-sans text-xs sm:text-sm text-[#F6F0E6]/82 max-w-md leading-relaxed">
              Yüksek ateşte yakmadan, glikoz şurubu katmadan ve kayıtlı TKDK standartlarında; üretim ilkelerimizi kanıtlarıyla inceleyin.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* LEFT STAGE: Authentic Photo / HD Cutout Preview + Mouse-Reactive Botanical Props */}
            <div className="lg:col-span-5 relative flex flex-col">
              <motion.div
                aria-hidden="true"
                style={{ x: berryX, y: berryY, filter: "drop-shadow(0 16px 22px rgba(0,0,0,0.4))" }}
                className="hidden sm:block absolute -top-5 -left-5 w-16 h-16 z-20 pointer-events-none"
              >
                <Image src="/cutouts/prop-mulberries.webp" alt="" fill sizes="64px" className="object-contain" />
              </motion.div>
              <motion.div
                aria-hidden="true"
                style={{ x: walnutX, y: walnutY, filter: "drop-shadow(0 16px 22px rgba(0,0,0,0.4))" }}
                className="hidden sm:block absolute -bottom-5 -right-4 w-16 h-16 z-20 pointer-events-none"
              >
                <Image src="/cutouts/prop-walnuts.webp" alt="" fill sizes="64px" className="object-contain" />
              </motion.div>

              <div className="relative flex-1 rounded-2xl border border-[#E5BA6D]/25 bg-[#2A0710]/70 backdrop-blur-md p-4 sm:p-5 flex flex-col justify-between shadow-[0_24px_48px_rgba(12,2,5,0.4)]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5BA6D]/16 border border-[#E5BA6D]/30 text-[10.5px] font-sans font-bold tracking-wide text-[#E5BA6D]">
                    {activePrinciple.badge}
                  </span>
                  <span className="text-[11px] font-sans font-bold tabular-nums text-[#F6F0E6]/65">
                    {activePrinciple.num} / 04
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePrinciple.id}
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-4 flex-1 flex flex-col justify-between"
                  >
                    <div
                      className={`relative w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-white/10 ${
                        activePrinciple.isPhoto
                          ? "bg-[#1C040A]"
                          : "bg-[radial-gradient(circle_at_center,rgba(229,186,109,0.22)_0%,rgba(28,4,10,0.85)_75%)] p-5"
                      }`}
                    >
                      <Image
                        src={activePrinciple.mediaSrc}
                        alt={activePrinciple.mediaAlt}
                        fill
                        sizes="460px"
                        className={
                          activePrinciple.isPhoto
                            ? "object-cover object-center"
                            : "object-contain p-3 drop-shadow-[0_18px_28px_rgba(0,0,0,0.5)]"
                        }
                      />
                    </div>

                    <div className="rounded-xl bg-black/28 border border-white/10 p-3.5 space-y-1">
                      <p className="text-[10px] font-sans font-bold uppercase tracking-[0.15em] text-[#E5BA6D]">
                        SOFRANIZA YANSIMASI
                      </p>
                      <p className="font-sans text-[13px] font-medium text-[#FFFDF8] leading-relaxed">
                        {activePrinciple.impact}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* RIGHT STAGE: 4 Clean Interactive Principle Cards + Contextual Horis Note */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {TRANSPARENCY_PRINCIPLES.map((item) => {
                  const act = item.id === activePrincipleId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActivePrincipleId(item.id)}
                      onMouseEnter={() => setActivePrincipleId(item.id)}
                      aria-pressed={act}
                      className={`text-left rounded-2xl p-4 sm:p-5 border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-2.5 ${
                        act
                          ? "bg-[#FAF6EE] text-[#261E18] border-[#E5BA6D] border-t-2 border-t-[#C58B32] shadow-[0_16px_36px_rgba(12,2,5,0.32)]"
                          : "bg-white/[0.06] text-[#F6F0E6] border-white/15 hover:bg-white/[0.11] hover:border-white/28"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-xs font-sans font-bold tabular-nums px-2 py-0.5 rounded-md ${
                            act ? "bg-[#6B1D2F] text-[#FFFDF8]" : "bg-white/10 text-[#E5BA6D]"
                          }`}
                        >
                          {item.num}
                        </span>
                        <span
                          className={`text-[10.5px] font-sans font-semibold ${
                            act ? "text-[#8B5E3C]" : "text-[#F6F0E6]/70"
                          }`}
                        >
                          {item.short}
                        </span>
                      </div>

                      <div>
                        <h3
                          className={`font-display font-bold text-lg leading-snug ${
                            act ? "text-[#261E18]" : "text-[#FFFDF8]"
                          }`}
                        >
                          {item.title}
                        </h3>
                        <p
                          className={`font-sans text-[12.5px] leading-relaxed mt-1.5 ${
                            act ? "text-[#4A3D36]" : "text-[#F6F0E6]/80"
                          }`}
                        >
                          {item.detail}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Dedicated Editorial Horis Discovery Callout */}
              <div className="rounded-2xl bg-black/26 border border-[#E5BA6D]/25 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowHorisInfo((prev) => !prev)}
                  aria-expanded={showHorisInfo}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles className="w-4 h-4 text-[#E5BA6D] shrink-0" aria-hidden="true" />
                    <span className="font-sans text-xs sm:text-[13px] font-semibold text-[#FFFDF8] truncate">
                      İspir Kültüründen Özel Not: Her Helva Tatlı Değildir — Horis Nedir?
                    </span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-[#E5BA6D] shrink-0 transition-transform duration-200 ${
                      showHorisInfo ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {showHorisInfo && (
                  <div className="px-5 pb-4 pt-1 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="font-sans text-xs sm:text-[13px] text-[#F6F0E6]/88 leading-relaxed max-w-xl">
                      <strong className="text-[#E5BA6D]">Horis (İspir Peynir Helvası)</strong> tatlı ya da şerbetli bir ürün değildir; civil peyniri ve süt kaymağıyla hazırlanan hafif tuzlu, ılıkken lif lif uzayan geleneksel bir İspir kahvaltılığıdır.
                    </p>
                    <Link
                      href="/yoresel-urunler/diger-ispir-lezzetleri"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF6EE] text-[#6B1D2F] font-sans text-xs font-bold shrink-0 hover:bg-white transition-colors"
                    >
                      <span>Horis&apos;i İncele</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── SECTION 3: MATTE CHARCOAL (#1C1B19) + STRADDLING CREAM FLAGSHIP CARD ─── */}
      <section className="bg-[#1C1B19] text-[#F4EFE2] pt-20 md:pt-24">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-2.5">
          <span className="block text-[11px] font-mono font-semibold uppercase tracking-[0.22em] text-[#F4EFE2]/80">
            BÖLÜM ÜÇ · İSPİR SOFRANIZDA
          </span>
          <h2
            className="font-display font-bold tracking-[-0.025em] leading-[1.02] text-white"
            style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.6rem)" }}
          >
            Bir sonraki hasat sofranızda.
          </h2>
          <p className="text-xs sm:text-sm text-[#F4EFE2]/85">
            Güneşte olgunlaşır. Özenli ambalajla kapınıza ulaşır.
          </p>
        </div>

        <div className="max-w-4xl mx-auto px-6 py-10 md:py-14 flex justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.65 }}
            className="relative w-64 h-64 sm:w-80 sm:h-80 md:w-[350px] md:h-[350px]"
            style={{ filter: "drop-shadow(0 30px 44px rgba(0,0,0,0.65))" }}
          >
            <Image
              src="/cutouts/kome-cutout.webp"
              alt="PEKEFE Geleneksel İspir Cevizli Dut Kömesi"
              fill
              sizes="350px"
              className="object-contain"
            />
          </motion.div>
        </div>

        <div className="relative pt-2">
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-[#F2EDE3]" />

          <div className="relative z-10 max-w-xl mx-auto px-4 pb-8">
            <div className="bg-[#FAF7F0] text-[#1D1A16] rounded-2xl px-5 py-4 sm:px-6 sm:py-5 border border-[#1D1A16]/12 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.28)] flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
              <div className="relative w-16 h-20 shrink-0" style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.18))" }}>
                <Image
                  src="/cutouts/pekmez-jar.webp"
                  alt={flagship?.name || "PEKEFE İspir Dut Gün Pekmezi"}
                  fill
                  sizes="64px"
                  className="object-contain"
                />
              </div>

              <div className="flex-1 min-w-0 text-center sm:text-left space-y-2.5">
                <div>
                  <h3 className="font-sans font-semibold text-sm sm:text-base text-[#1D1A16] truncate">
                    {flagship?.name || "PEKEFE İspir Dut Gün Pekmezi"}
                  </h3>
                  {flagship?.price && <p className="text-xs font-sans font-bold tabular-nums text-[#6B1D2F]">{flagship.price}</p>}
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-2.5">
                  <Link
                    href={flagshipHref}
                    className="px-4 py-2 rounded-xl border border-[#8B5E3C]/30 font-sans text-xs font-semibold text-[#261E18] hover:border-[#6B1D2F] hover:text-[#6B1D2F] hover:bg-[#FAF2E5] transition-colors cursor-pointer"
                  >
                    İncele
                  </Link>
                  {flagship && (
                    <button
                      type="button"
                      onClick={() => onQuickAdd(flagship)}
                      className="px-5 py-2 rounded-xl bg-[#6B1D2F] hover:bg-[#521120] text-[#FFFDF8] font-sans text-xs font-semibold transition-colors cursor-pointer active:scale-95 shadow-sm"
                    >
                      Sipariş Ver · Sepete Ekle
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
