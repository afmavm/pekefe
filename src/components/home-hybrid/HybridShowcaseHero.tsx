"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Compass, Sun } from "lucide-react";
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
  canvasBg: string;
  floodHex: string;
  waveHex: string;
  inkHex: string;
  mutedHex: string;
  ctaBgHex: string;
  ctaTextHex: string;
  isDark?: boolean;
  specs: { label: string; value: string }[];
  matchKeywords: string[];
  excludeKeywords?: string[];
}

const HARVEST_STAGES = [
  {
    id: 0,
    code: "01 · HASAVAN",
    title: "Keten Beze Hasat",
    detail: "2000m–2200m İspir yaylalarında olgun dutlar toprağa değmeden 4 kişilik hasavan keten bezine silkelenir.",
    angleDeg: -130,
  },
  {
    id: 1,
    code: "02 · AYNI GÜN PRES",
    title: "Taze Şıra Eldesi",
    detail: "Hasat edilen meyveler bekletilmeden aynı gün preslenerek saf şırası ayrıştırılır.",
    angleDeg: -90,
  },
  {
    id: 2,
    code: "03 · GÜNEŞ OLGUNLAŞMA",
    title: "Sabırla Yoğunlaşma",
    detail: "Yüksek ateşte yakılmadan temiz İspir dağ güneşinin sıcaklığıyla doğal kehribar kıvamına ulaşır.",
    angleDeg: -50,
  },
];

const SCENES: FlavorScene[] = [
  {
    num: "01",
    key: "gun-pekmezi",
    wordmark: "PEKMEZ",
    eyebrow: "PEKMEZ · NO. 01",
    titleTop: "GÜN",
    titleBottom: "PEKMEZİ",
    italicTagline: "Güneşle yoğunlaşan saf tat.",
    desc: "İspir yaylalarında hasavan keten beze toplanan beyaz dutların yüksek ateşte yakılmadan güneşte sabırla yoğunlaşan özü.",
    chips: ["Hasavan Hasadı", "%100 Beyaz Dut", "İlave Şekersiz"],
    cutoutSrc: "/cutouts/pekmez-jar.png",
    canvasBg: "linear-gradient(155deg, #EAE3D2 0%, #DDD3BC 100%)",
    floodHex: "#A86622",
    waveHex: "#C58B32",
    inkHex: "#211912",
    mutedHex: "rgba(33, 25, 18, 0.78)",
    ctaBgHex: "#1E1914",
    ctaTextHex: "#FFFFFF",
    specs: [
      { label: "YÖRE", value: "İspir · 2200m" },
      { label: "YÖNTEM", value: "Güneş Yoğunlaşma" },
      { label: "İÇERİK", value: "%100 Saf Dut" },
    ],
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
    waveHex: "#7A1D35",
    inkHex: "#360C16",
    mutedHex: "rgba(54, 12, 22, 0.8)",
    ctaBgHex: "#360C16",
    ctaTextHex: "#FFFFFF",
    specs: [
      { label: "YÖRE", value: "İspir · Erzurum" },
      { label: "AMBALAJ", value: "Cam Kavanoz" },
      { label: "İÇERİK", value: "İlave Şekersiz" },
    ],
    matchKeywords: ["karadut pekmezi", "karadut"],
  },
  {
    num: "03",
    key: "kome",
    wordmark: "KÖME",
    eyebrow: "TEK ÇEKİM · NO. 03",
    titleTop: "CEVİZLİ",
    titleBottom: "KÖME",
    italicTagline: "İpe dizili yerli İspir cevizi.",
    desc: "Pamuk ipe dizilen yerli İspir cevizlerinin beyaz dut herlesine batırılıp temiz yayla rüzgârında kurutulmasıyla doğar.",
    chips: ["İspir Cevizi", "Doğal Kurutma", "El Emeği"],
    cutoutSrc: "/cutouts/kome-cutout.png",
    canvasBg: "linear-gradient(155deg, #EDE3D6 0%, #DAC7B2 100%)",
    floodHex: "#5C3A24",
    waveHex: "#734B30",
    inkHex: "#2F1D12",
    mutedHex: "rgba(47, 29, 18, 0.8)",
    ctaBgHex: "#2F1D12",
    ctaTextHex: "#FFFFFF",
    specs: [
      { label: "CEVİZ", value: "Yerli İspir" },
      { label: "FORM", value: "Pamuk İp Dizim" },
      { label: "İÇERİK", value: "Dut Herlesi & Bal" },
    ],
    matchKeywords: ["köme", "tek çekim"],
  },
  {
    num: "04",
    key: "tahin-uyum",
    wordmark: "HARMAN",
    eyebrow: "SOFRA RİTÜELİ · NO. 04",
    titleTop: "SAF",
    titleBottom: "HARMAN",
    italicTagline: "Kehribar pekmez, taş baskı tahin.",
    desc: "Sabah sofralarının asırlık eşlikçisi: açık kehribar dut gün pekmezi ile taş baskı susam tahininin ipeksi buluşması.",
    chips: ["Zanaat Sunumu", "Güneş Hasadı", "Saf İçerik"],
    cutoutSrc: "/cutouts/bowl-topdown.png",
    canvasBg: "linear-gradient(155deg, #23211E 0%, #141311 100%)",
    floodHex: "#C58B32",
    waveHex: "#C58B32",
    inkHex: "#F4EFE2",
    mutedHex: "rgba(244, 239, 226, 0.82)",
    ctaBgHex: "#F4EFE2",
    ctaTextHex: "#141311",
    isDark: true,
    specs: [
      { label: "GELENEK", value: "2014'ten Beri" },
      { label: "KAYIT", value: "TR-25-K-006126" },
      { label: "TESİS", value: "Çamlıca · İspir" },
    ],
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
  const [harvestStageIdx, setHarvestStageIdx] = useState(2);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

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
  const activeStage = HARVEST_STAGES[harvestStageIdx] || HARVEST_STAGES[2];

  const cycle = (delta: number) => {
    const n = enrichedScenes.length;
    setActiveIdx((prev) => (prev + delta + n) % n);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ x: nx * 18, y: ny * 14 });
  };

  return (
    <section
      aria-label="PEKEFE Etkileşimli Ana Vitrin"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative min-h-[calc(100svh-5rem)] lg:min-h-[calc(100vh-5.5rem)] w-full overflow-hidden flex flex-col justify-between transition-colors duration-700"
      style={{ background: current.canvasBg, color: current.inkHex }}
    >
      {/* Liquid Glossy Flood Wipe on Flavor Switch (SHIZUKU) */}
      <AnimatePresence mode="sync">
        <motion.div
          key={`flood-${current.key}`}
          initial={{ clipPath: "circle(0% at 52% 45%)", opacity: 0.85 }}
          animate={{ clipPath: "circle(150% at 52% 45%)", opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-10"
          style={{ background: current.floodHex }}
        />
      </AnimatePresence>

      {/* SPRIG-Inspired Layered Liquid Wave Pool Along Lower Stage */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[30%] pointer-events-none z-10 overflow-hidden">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="w-full h-full">
          <path
            d="M0,128 C240,64 480,192 720,128 C960,64 1200,176 1440,112 L1440,320 L0,320 Z"
            fill={current.waveHex}
            fillOpacity={current.isDark ? "0.14" : "0.16"}
          />
          <path
            d="M0,176 C320,240 620,112 960,176 C1180,216 1320,152 1440,168 L1440,320 L0,320 Z"
            fill={current.waveHex}
            fillOpacity={current.isDark ? "0.18" : "0.22"}
          />
        </svg>
      </div>

      {/* Subtle Editorial Coordinate Bar (No duplicate logo/navbar) */}
      <div className="relative z-30 w-full max-w-[1400px] mx-auto px-5 md:px-12 pt-3 xl:pt-4 flex items-center justify-between text-[10px] sm:text-[11px] font-mono tracking-[0.16em] uppercase">
        <span className="inline-flex items-center gap-2" style={{ color: current.mutedHex }}>
          <Compass className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          2014 · İSPİR / ERZURUM · 2200M YAYLA HASADI
        </span>
        <div className="hidden md:flex items-center gap-5" style={{ color: current.mutedHex }}>
          <a href="#koleksiyon" className="hover:opacity-100 opacity-85 transition-opacity">
            Koleksiyon
          </a>
          <a href="#kutu-olustur" className="hover:opacity-100 opacity-85 transition-opacity">
            Seçki Kutusu
          </a>
          <a href="#zanaat" className="hover:opacity-100 opacity-85 transition-opacity">
            Zanaat
          </a>
          <a href="#hikaye" className="hover:opacity-100 opacity-85 transition-opacity">
            Hikâyemiz
          </a>
        </div>
      </div>

      {/* Center Stage: Solid Giant Wordmark + First Crack Circular Harvest Dial + Cutout */}
      <div className="relative flex-1 min-h-[205px] sm:min-h-[260px] lg:min-h-[225px] xl:min-h-[365px] w-full max-w-[1400px] mx-auto px-4 md:px-12 flex items-center justify-center py-1 xl:py-4">
        {/* Giant Solid Display Wordmark BEHIND jar (SHIZUKU) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 overflow-hidden px-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={`wordmark-${current.key}`}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 0.93, scale: 1 }}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden="true"
              className="select-none font-sans font-black uppercase tracking-[-0.045em] leading-[0.88] text-center whitespace-nowrap"
              style={{
                fontSize: "clamp(2.75rem, 14.2vw, 15.2rem)",
                color: current.inkHex,
              }}
            >
              {current.wordmark}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* FIRST CRACK Inspired Circular Orbital Harvest Arc Around Subject (Desktop) */}
        <div
          aria-hidden="true"
          className="hidden lg:flex absolute inset-0 items-center justify-center pointer-events-none z-10"
        >
          <svg viewBox="0 0 540 540" className="w-[290px] h-[290px] xl:w-[440px] xl:h-[440px] opacity-80">
            <circle
              cx="270"
              cy="270"
              r="225"
              fill="none"
              stroke={current.inkHex}
              strokeOpacity="0.16"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <path
              d="M 105 130 A 225 225 0 0 1 435 130"
              fill="none"
              stroke={current.floodHex}
              strokeWidth="2"
              strokeOpacity="0.65"
            />
            {HARVEST_STAGES.map((st, idx) => {
              const rad = (st.angleDeg * Math.PI) / 180;
              const cx = 270 + 225 * Math.cos(rad);
              const cy = 270 + 225 * Math.sin(rad);
              const active = idx === harvestStageIdx;
              return (
                <g key={st.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={active ? 7 : 4}
                    fill={active ? current.floodHex : current.inkHex}
                    fillOpacity={active ? 1 : 0.35}
                  />
                  {active && (
                    <circle cx={cx} cy={cy} r="13" fill="none" stroke={current.floodHex} strokeWidth="1.2" strokeOpacity="0.6" />
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Left Frosted Spec Card (SPRIG Inspired - Anchored Top-Left Clear of Wordmark) */}
        <div
          className="hidden xl:block absolute left-10 top-5 z-30 w-56 rounded-2xl p-3.5 border backdrop-blur-md"
          style={{
            backgroundColor: current.isDark ? "rgba(28,27,25,0.68)" : "rgba(255,252,247,0.72)",
            borderColor: current.isDark ? "rgba(244,239,226,0.18)" : "rgba(33,25,18,0.12)",
          }}
        >
          <p className="text-[10px] font-mono uppercase tracking-[0.18em] mb-2.5" style={{ color: current.mutedHex }}>
            KÜNYE · ÖZELLİKLER
          </p>
          <div className="space-y-2">
            {current.specs.map((sp) => (
              <div
                key={sp.label}
                className="flex items-center justify-between text-xs pb-1.5 border-b last:border-b-0 last:pb-0"
                style={{ borderColor: current.isDark ? "rgba(244,239,226,0.1)" : "rgba(33,25,18,0.08)" }}
              >
                <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: current.mutedHex }}>
                  {sp.label}
                </span>
                <span className="font-semibold" style={{ color: current.inkHex }}>
                  {sp.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Interactive Harvest Dial Card (FIRST CRACK Inspired - Anchored Top-Right Clear of Wordmark) */}
        <div
          className="hidden xl:block absolute right-10 top-5 z-30 w-64 rounded-2xl p-3.5 border backdrop-blur-md"
          style={{
            backgroundColor: current.isDark ? "rgba(28,27,25,0.68)" : "rgba(255,252,247,0.72)",
            borderColor: current.isDark ? "rgba(244,239,226,0.18)" : "rgba(33,25,18,0.12)",
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.18em] inline-flex items-center gap-1" style={{ color: current.mutedHex }}>
              <Sun className="w-3 h-3" aria-hidden="true" />
              HASAT GÜNLÜĞÜ
            </span>
            <span className="text-[10px] font-mono font-bold" style={{ color: current.floodHex }}>
              0{harvestStageIdx + 1} / 03
            </span>
          </div>
          <p className="font-sans font-bold text-sm" style={{ color: current.inkHex }}>
            {activeStage.title}
          </p>
          <p className="text-xs leading-relaxed mt-1" style={{ color: current.mutedHex }}>
            {activeStage.detail}
          </p>
          <div className="flex flex-wrap gap-1.5 mt-3">
            {HARVEST_STAGES.map((st, idx) => {
              const act = idx === harvestStageIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setHarvestStageIdx(idx)}
                  className="px-2 py-1 rounded-full text-[10px] font-mono font-semibold border transition-colors cursor-pointer"
                  style={
                    act
                      ? { backgroundColor: current.ctaBgHex, color: current.ctaTextHex, borderColor: current.ctaBgHex }
                      : {
                          backgroundColor: "transparent",
                          color: current.mutedHex,
                          borderColor: current.isDark ? "rgba(244,239,226,0.2)" : "rgba(33,25,18,0.18)",
                        }
                  }
                >
                  {st.code.split("·")[0].trim()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Orbiting Botanical Props with Cursor Parallax */}
        <motion.div
          aria-hidden="true"
          animate={{ x: tilt.x * -0.7, y: tilt.y * -0.7, rotate: -7 }}
          transition={{ type: "spring", stiffness: 120, damping: 18 }}
          className="hidden md:block absolute top-[10%] left-[21%] w-24 md:w-32 aspect-[4/3] pointer-events-none z-20"
          style={{ filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.22))" }}
        >
          <Image src="/cutouts/prop-mulberries.png" alt="" fill sizes="128px" className="object-contain" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ x: tilt.x * 0.9, y: tilt.y * 0.8, rotate: 12 }}
          transition={{ type: "spring", stiffness: 110, damping: 18 }}
          className="hidden md:block absolute top-[14%] right-[20%] w-28 md:w-40 aspect-[4/3] pointer-events-none z-20"
          style={{ filter: "drop-shadow(0 20px 28px rgba(0,0,0,0.24))" }}
        >
          <Image src="/cutouts/prop-dipper.png" alt="" fill sizes="160px" className="object-contain" />
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ x: tilt.x * -0.5, y: tilt.y * 0.6, rotate: -14 }}
          transition={{ type: "spring", stiffness: 130, damping: 20 }}
          className="hidden lg:block absolute bottom-[12%] right-[27%] w-24 md:w-32 aspect-[4/3] pointer-events-none z-20"
          style={{ filter: "drop-shadow(0 16px 22px rgba(0,0,0,0.25))" }}
        >
          <Image src="/cutouts/prop-walnuts.png" alt="" fill sizes="128px" className="object-contain" />
        </motion.div>

        {/* Borderless Floating Hero Cutout */}
        <div className="relative z-20 flex items-center justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={`cutout-${current.key}`}
              initial={{ opacity: 0, y: 26, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -22, scale: 0.94 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-[175px] h-[230px] sm:w-[225px] sm:h-[290px] lg:w-[205px] lg:h-[250px] xl:w-[290px] xl:h-[410px]"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
                className="relative w-full h-full"
                style={{ filter: "drop-shadow(0 30px 36px rgba(0,0,0,0.34))" }}
              >
                <Image
                  src={current.cutoutSrc}
                  alt={current.product?.name || `${current.titleTop} ${current.titleBottom}`}
                  fill
                  priority
                  sizes="(max-width: 768px) 250px, 320px"
                  className="object-contain"
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Asymmetrical Editorial Block + Safe Floating Offsets */}
      <div className="relative z-30 w-full max-w-[1400px] mx-auto px-5 md:px-12 pb-24 sm:pb-5 lg:pb-4 xl:pb-9 grid grid-cols-1 lg:grid-cols-12 gap-3.5 xl:gap-5 items-end">
        <div className="lg:col-span-6 xl:col-span-5 space-y-1.5 xl:space-y-2.5">
          <p className="font-mono text-[10px] tracking-[0.2em] uppercase" style={{ color: current.mutedHex }}>
            {current.eyebrow}
          </p>

          <h1
            className="font-sans font-black uppercase tracking-[-0.03em] leading-[0.92]"
            style={{ fontSize: "clamp(1.65rem, 3vw, 2.55rem)", color: current.inkHex }}
          >
            {current.titleTop}
            <br />
            {current.titleBottom}
          </h1>

          <p className="font-display italic text-base md:text-lg" style={{ color: current.mutedHex }}>
            {current.italicTagline}
          </p>

          <p className="text-xs sm:text-[13px] leading-relaxed max-w-sm" style={{ color: current.mutedHex }}>
            {current.desc}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {current.chips.map((chip) => (
              <span
                key={chip}
                className="px-2.5 py-1 rounded-full text-[10px] font-medium border"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.32)" : "rgba(33,25,18,0.24)",
                  color: current.inkHex,
                }}
              >
                {chip}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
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
              className="px-4 py-2.5 rounded-full text-xs font-medium border transition-opacity hover:opacity-80 cursor-pointer"
              style={{
                borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.28)",
                color: current.inkHex,
              }}
            >
              Ürün Detayı
            </Link>
          </div>

          <p className="text-[11px] font-mono tracking-wide pt-0.5" style={{ color: current.mutedHex }}>
            15:00&apos;e kadar aynı gün kargo · 5.000 ₺ üzeri ücretsiz gönderim
          </p>

          {/* Compact Harvest Switcher for Laptops < xl & Mobile */}
          <div className="xl:hidden pt-1 flex flex-wrap items-center gap-1.5">
            {HARVEST_STAGES.map((st, idx) => {
              const act = idx === harvestStageIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setHarvestStageIdx(idx)}
                  className="px-2.5 py-1 rounded-full text-[10px] font-mono border transition-colors cursor-pointer"
                  style={
                    act
                      ? { backgroundColor: current.ctaBgHex, color: current.ctaTextHex, borderColor: current.ctaBgHex }
                      : {
                          backgroundColor: "transparent",
                          color: current.mutedHex,
                          borderColor: current.isDark ? "rgba(244,239,226,0.25)" : "rgba(33,25,18,0.2)",
                        }
                  }
                >
                  {st.code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Right Controls with Right Clearance for SupportWidget */}
        <div className="lg:col-span-6 xl:col-span-7 flex flex-col items-start lg:items-end justify-end gap-3 xl:gap-3.5 md:pr-20 lg:pr-24">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => cycle(-1)}
                aria-label="Önceki ürün sahnesi"
                className="w-9 h-9 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.35)" : "rgba(33,25,18,0.28)",
                  color: current.inkHex,
                }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => cycle(1)}
                aria-label="Sonraki ürün sahnesi"
                className="w-9 h-9 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.35)" : "rgba(33,25,18,0.28)",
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
              <span className="text-xs font-mono" style={{ color: current.mutedHex }}>
                / 0{enrichedScenes.length}
              </span>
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
                          borderColor: current.isDark ? "rgba(244,239,226,0.26)" : "rgba(33,25,18,0.22)",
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
