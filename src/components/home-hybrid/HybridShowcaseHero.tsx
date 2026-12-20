"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { slugifyTr } from "@/lib/category-utils";

interface FlavorScene {
  num: string;
  key: string;
  wordmark: string;
  eyebrow: string;
  titleTop: string;
  titleBottom: string;
  italicTagline: string;
  desc: string;
  chips: string[];
  cutoutSrc: string;
  cutoutClass?: string;
  canvasBg: string;
  floodHex: string;
  inkHex: string;
  mutedHex: string;
  ctaBgHex: string;
  ctaTextHex: string;
  isDark?: boolean;
  matchKeywords: string[];
  excludeKeywords?: string[];
}

const SCENES: FlavorScene[] = [
  {
    num: "01",
    key: "gun-pekmezi",
    wordmark: "PEKMEZ",
    eyebrow: "PEKMEZ · NO. 01",
    titleTop: "GÜN",
    titleBottom: "PEKMEZİ",
    italicTagline: "Güneşle yoğunlaşan saf tat.",
    desc: "2200m İspir yaylalarında hasavan keten beze toplanan beyaz dutların yüksek ateşte yakılmadan güneşte sabırla yoğunlaşan özü.",
    chips: ["Hasavan Hasadı", "%100 Beyaz Dut", "İlave Şekersiz"],
    cutoutSrc: "/cutouts/pekmez-jar.png",
    canvasBg: "linear-gradient(155deg, #EAE3D2 0%, #DDD3BC 100%)",
    floodHex: "#A86622",
    inkHex: "#211912",
    mutedHex: "rgba(33, 25, 18, 0.72)",
    ctaBgHex: "#1E1914",
    ctaTextHex: "#FFFFFF",
    matchKeywords: ["dut pekmezi", "gün pekmezi"],
    excludeKeywords: ["karadut"],
  },
  {
    num: "02",
    key: "karadut",
    wordmark: "KARADUT",
    eyebrow: "KARADUT · NO. 02",
    titleTop: "KOYU",
    titleBottom: "YAKUT",
    italicTagline: "Doğadan, katkısız haliyle.",
    desc: "Seçme karadutların yoğun meyve gövdesi ve dengeli aromasıyla cam kavanozlarda korunan geleneksel İspir özü.",
    chips: ["Seçme Karadut", "Cam Kavanoz", "Katkısız"],
    cutoutSrc: "/cutouts/karadut-jar.png",
    canvasBg: "linear-gradient(155deg, #EFE1E3 0%, #DEC3C8 100%)",
    floodHex: "#6B1D2F",
    inkHex: "#360C16",
    mutedHex: "rgba(54, 12, 22, 0.74)",
    ctaBgHex: "#360C16",
    ctaTextHex: "#FFFFFF",
    matchKeywords: ["karadut pekmezi", "karadut"],
  },
  {
    num: "03",
    key: "kome",
    wordmark: "KÖME",
    eyebrow: "CEVİZLİ KÖME · NO. 03",
    titleTop: "TEK",
    titleBottom: "ÇEKİM",
    italicTagline: "İpe dizili yerli İspir cevizi.",
    desc: "Yerli İspir cevizlerinin saf beyaz dut herlesine daldırılıp temiz dağ güneşinde kurutulmasıyla hazırlanan klasik lezzet.",
    chips: ["İspir Cevizi", "Doğal Kurutma", "El Emeği"],
    cutoutSrc: "/cutouts/kome-cutout.png",
    canvasBg: "linear-gradient(155deg, #EDE3D6 0%, #DAC7B2 100%)",
    floodHex: "#5C3A24",
    inkHex: "#2F1D12",
    mutedHex: "rgba(47, 29, 18, 0.74)",
    ctaBgHex: "#2F1D12",
    ctaTextHex: "#FFFFFF",
    matchKeywords: ["köme", "tek çekim"],
  },
  {
    num: "04",
    key: "tahin-uyum",
    wordmark: "ANATOMİ",
    eyebrow: "SOFRA RİTÜELİ · NO. 04",
    titleTop: "SAF",
    titleBottom: "HARMAN",
    italicTagline: "Kehribar pekmez, taş baskı tahin.",
    desc: "Sabah sofralarının asırlık eşlikçisi: açık kehribar dut gün pekmezi ile kavrulmuş susam tahininin ipeksi buluşması.",
    chips: ["Zanaat Sunumu", "Güneş Hasadı", "Saf İçerik"],
    cutoutSrc: "/cutouts/bowl-topdown.png",
    canvasBg: "linear-gradient(155deg, #23211E 0%, #141311 100%)",
    floodHex: "#C58B32",
    inkHex: "#F4EFE2",
    mutedHex: "rgba(244, 239, 226, 0.75)",
    ctaBgHex: "#F4EFE2",
    ctaTextHex: "#141311",
    isDark: true,
    matchKeywords: ["dut pekmezi", "gün pekmezi"],
    excludeKeywords: ["karadut"],
  },
];

interface HybridShowcaseHeroProps {
  products: any[];
  onQuickAdd: (product: any) => void;
}

export function HybridShowcaseHero({ products, onQuickAdd }: HybridShowcaseHeroProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  const enrichedScenes = useMemo(() => {
    return SCENES.map((scene) => {
      const matched = products.find((p) => {
        const name = String(p?.name || "").toLocaleLowerCase("tr-TR");
        const hasMatch = scene.matchKeywords.some((kw) => name.includes(kw));
        const hasExcl = scene.excludeKeywords?.some((kw) => name.includes(kw));
        return hasMatch && !hasExcl;
      });
      return {
        ...scene,
        product: matched || null,
        href: matched ? `/urun/${matched.slug || slugifyTr(matched.name) || matched.id}` : "/kategoriler",
      };
    });
  }, [products]);

  const current = enrichedScenes[activeIdx] || enrichedScenes[0];

  const cycle = (delta: number) => {
    const n = enrichedScenes.length;
    setActiveIdx((prev) => (prev + delta + n) % n);
  };

  return (
    <section
      aria-label="PEKEFE Etkileşimli Ana Vitrin"
      className="relative min-h-[88vh] lg:min-h-[92vh] w-full overflow-hidden flex flex-col justify-between transition-colors duration-700"
      style={{ background: current.canvasBg, color: current.inkHex }}
    >
      {/* Liquid glossy flood wipe on flavor switch */}
      <AnimatePresence mode="sync">
        <motion.div
          key={`flood-${current.key}`}
          initial={{ clipPath: "circle(0% at 54% 48%)", opacity: 0.85 }}
          animate={{ clipPath: "circle(150% at 54% 48%)", opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-10"
          style={{ background: current.floodHex }}
        />
      </AnimatePresence>

      {/* Whisper-clean top hairline bar (FORMA / SHIZUKU minimal top header feel) */}
      <div
        className="relative z-30 w-full border-b px-6 md:px-12 py-3 flex items-center justify-between text-[11px] font-medium tracking-[0.14em] uppercase"
        style={{
          borderColor: current.isDark ? "rgba(255,255,255,0.12)" : "rgba(33,25,18,0.12)",
          color: current.mutedHex,
        }}
      >
        <div className="flex items-center gap-3">
          <span className="font-bold tracking-[0.2em]" style={{ color: current.inkHex }}>
            PEKEFE
          </span>
          <span aria-hidden="true" className="opacity-35">
            |
          </span>
          <span className="hidden sm:inline">2014 · İspir / Erzurum</span>
        </div>

        <div className="flex items-center gap-5">
          <a href="#zanaat" className="hover:opacity-100 opacity-80 transition-opacity">
            Zanaat
          </a>
          <a href="#koleksiyon" className="hover:opacity-100 opacity-80 transition-opacity">
            Koleksiyon
          </a>
          <Link href="/" className="hover:opacity-100 opacity-75 transition-opacity hidden sm:inline">
            Mevcut Vitrin
          </Link>
        </div>
      </div>

      {/* Center Stage: Solid Giant Typography + Borderless Cutout Hero + Orbiting Props */}
      <div className="relative flex-1 min-h-[265px] sm:min-h-[380px] w-full max-w-[1400px] mx-auto px-4 md:px-12 flex items-center justify-center py-4 sm:py-6">
        {/* Giant Solid Display Wordmark BEHIND jar */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`wordmark-${current.key}`}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 0.94, scale: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="select-none pointer-events-none font-sans font-black uppercase tracking-[-0.045em] leading-[0.88] text-center whitespace-nowrap"
            style={{
              fontSize: "clamp(3.3rem, 16.5vw, 15.5rem)",
              color: current.inkHex,
            }}
          >
            {current.wordmark}
          </motion.div>
        </AnimatePresence>

        {/* Orbiting Botanical Props (Borderless Cutouts at Depth Layers) */}
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -10, 0], rotate: [-8, -4, -8] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="hidden sm:block absolute top-[12%] left-[8%] lg:left-[15%] w-28 md:w-40 aspect-[4/3] pointer-events-none z-20"
          style={{ filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.22))" }}
        >
          <Image src="/cutouts/prop-mulberries.png" alt="" fill sizes="160px" className="object-contain" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 11, 0], rotate: [10, 15, 10] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="hidden sm:block absolute top-[16%] right-[8%] lg:right-[14%] w-32 md:w-48 aspect-[4/3] pointer-events-none z-20"
          style={{ filter: "drop-shadow(0 20px 28px rgba(0,0,0,0.24))" }}
        >
          <Image src="/cutouts/prop-dipper.png" alt="" fill sizes="192px" className="object-contain" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -8, 0], rotate: [-14, -18, -14] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="hidden md:block absolute bottom-[18%] right-[16%] lg:right-[22%] w-28 md:w-36 aspect-[4/3] pointer-events-none z-20"
          style={{ filter: "drop-shadow(0 16px 22px rgba(0,0,0,0.25))" }}
        >
          <Image src="/cutouts/prop-walnuts.png" alt="" fill sizes="144px" className="object-contain" />
        </motion.div>

        {/* Hero Borderless Transparent Cutout Sitting IN FRONT OF Giant Letters */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <AnimatePresence mode="wait">
            <motion.div
              key={`cutout-${current.key}`}
              initial={{ opacity: 0, y: 28, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -24, scale: 0.94 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-[178px] h-[250px] sm:w-[270px] sm:h-[410px] md:w-[320px] md:h-[490px]"
            >
              <motion.div
                animate={{ y: [0, -9, 0] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
                className="relative w-full h-full"
                style={{ filter: "drop-shadow(0 32px 36px rgba(0,0,0,0.34))" }}
              >
                <Image
                  src={current.cutoutSrc}
                  alt={current.product?.name || `${current.titleTop} ${current.titleBottom}`}
                  fill
                  priority
                  sizes="(max-width: 768px) 270px, 340px"
                  className="object-contain"
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Corners Anchored Asymmetrically (Identical to SHIZUKU geometry) */}
      <div className="relative z-30 w-full max-w-[1400px] mx-auto px-6 md:px-12 pb-24 sm:pb-10 lg:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        {/* Bottom-Left Block */}
        <div className="lg:col-span-5 space-y-3">
          <p className="font-mono text-[10px] tracking-[0.2em] uppercase" style={{ color: current.mutedHex }}>
            {current.eyebrow}
          </p>

          <h1
            className="font-sans font-black uppercase tracking-[-0.03em] leading-[0.92]"
            style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.75rem)", color: current.inkHex }}
          >
            {current.titleTop}
            <br />
            {current.titleBottom}
          </h1>

          <p className="font-display italic text-base md:text-lg" style={{ color: current.mutedHex }}>
            {current.italicTagline}
          </p>

          <p className="text-xs sm:text-[13px] leading-relaxed max-w-xs" style={{ color: current.mutedHex }}>
            {current.desc}
          </p>

          {/* 3 Ultra-thin Hairline Attribute Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {current.chips.map((chip) => (
              <span
                key={chip}
                className="px-2.5 py-1 rounded-full text-[10px] font-medium border"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.28)" : "rgba(33,25,18,0.22)",
                  color: current.inkHex,
                }}
              >
                {chip}
              </span>
            ))}
          </div>

          {/* Primary Pill CTA + Detail Link */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {current.product ? (
              <button
                type="button"
                onClick={() => onQuickAdd(current.product)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition-transform active:scale-95 cursor-pointer"
                style={{ backgroundColor: current.ctaBgHex, color: current.ctaTextHex }}
              >
                <span>Keşfet · {current.product.price}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Link
                href={current.href}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition-transform active:scale-95 cursor-pointer"
                style={{ backgroundColor: current.ctaBgHex, color: current.ctaTextHex }}
              >
                <span>Koleksiyonu Gör</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}

            <Link
              href={current.href}
              className="px-4 py-2.5 rounded-full text-xs font-medium border transition-opacity hover:opacity-75 cursor-pointer"
              style={{
                borderColor: current.isDark ? "rgba(244,239,226,0.3)" : "rgba(33,25,18,0.28)",
                color: current.inkHex,
              }}
            >
              Ürün Detayı
            </Link>
          </div>
        </div>

        {/* Bottom-Right Large Tabular Index Counter & Minimal Flavor Switcher */}
        <div className="lg:col-span-7 flex flex-col items-start lg:items-end justify-end gap-4 lg:pr-20 xl:pr-24">
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => cycle(-1)}
                aria-label="Önceki ürün sahnesi"
                className="w-9 h-9 rounded-full border flex items-center justify-center transition-opacity hover:opacity-75 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.3)" : "rgba(33,25,18,0.25)",
                  color: current.inkHex,
                }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => cycle(1)}
                aria-label="Sonraki ürün sahnesi"
                className="w-9 h-9 rounded-full border flex items-center justify-center transition-opacity hover:opacity-75 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.3)" : "rgba(33,25,18,0.25)",
                  color: current.inkHex,
                }}
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="font-sans font-semibold tabular-nums leading-none tracking-tight flex items-baseline gap-1.5">
              <span className="text-4xl sm:text-5xl md:text-6xl" style={{ color: current.inkHex }}>
                {current.num}
              </span>
              <span className="text-xs font-mono opacity-50">/ 0{enrichedScenes.length}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {enrichedScenes.map((s, idx) => {
              const isAct = idx === activeIdx;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className="px-3 py-1.5 rounded-full text-[11px] font-semibold tracking-wider uppercase border transition-all cursor-pointer"
                  style={
                    isAct
                      ? { backgroundColor: current.ctaBgHex, color: current.ctaTextHex, borderColor: current.ctaBgHex }
                      : {
                          backgroundColor: "transparent",
                          color: current.mutedHex,
                          borderColor: current.isDark ? "rgba(244,239,226,0.22)" : "rgba(33,25,18,0.18)",
                        }
                  }
                >
                  {s.num} · {s.wordmark}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
