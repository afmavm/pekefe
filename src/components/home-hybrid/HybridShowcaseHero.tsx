"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Compass, Pause, Play, Sparkles, Sun } from "lucide-react";
import { slugifyTr } from "@/lib/category-utils";

interface FlavorScene {
  num: string;
  key: "gun-pekmezi" | "karadut" | "kome" | "tahin-uyum";
  wordmark: string;
  eyebrow: string;
  titleTop: string;
  titleBottom: string;
  italicTagline: string;
  desc: string;
  chips: string[];
  cutoutSrc: string;
  cutoutAspectClass: string;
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
  fallbackSpecs: { label: string; value: string }[];
  matchKeywords: string[];
  excludeKeywords?: string[];
}

const HARVEST_STAGES = [
  {
    id: 0,
    code: "01 · HASAVAN",
    title: "Keten Beze Hasat",
    detail: "2000m–2200m İspir yaylalarında olgun dutlar toprağa değmeden hasavan keten bezine silkelenir.",
    angleDeg: -130,
  },
  {
    id: 1,
    code: "02 · AYNI GÜN PRES",
    title: "Taze Şıra & Hamur",
    detail: "Meyveler bekletilmeden aynı gün sıkılır; katkısız dut şırası geleneksel formuna hazırlanır.",
    angleDeg: -90,
  },
  {
    id: 2,
    code: "03 · GÜNEŞ & RÜZGÂR",
    title: "Doğal Kıvam Alma",
    detail: "Yüksek alevde yakılmadan İspir güneşinde yoğunlaşır veya yayla rüzgârında doğal kurutulur.",
    angleDeg: -50,
  },
];

const AUTOPLAY_INTERVAL_MS = 6500;

const SCENES: FlavorScene[] = [
  {
    num: "01",
    key: "gun-pekmezi",
    wordmark: "PEKMEZ",
    eyebrow: "GÜN PEKMEZİ · NO. 01",
    titleTop: "GÜN",
    titleBottom: "PEKMEZİ",
    italicTagline: "Ateşe değil, İspir yaylasının güneşine emanet edildi.",
    desc: "Kaşıktan süzülen koyu kehribar sizi yanıltmasın: yüksek alevde yakılarak değil, 2200m İspir güneşinde sabırla yoğunlaştı. Boğazı yakmayan saf dut özünü ilk kaşıkta hissedin.",
    chips: ["Hasavan Hasadı", "%100 Beyaz Dut Şırası", "İlave Şekersiz"],
    cutoutSrc: "/cutouts/pekmez-jar.png",
    cutoutAspectClass: "w-[138px] h-[168px] sm:w-[215px] sm:h-[275px] lg:w-[210px] lg:h-[245px] xl:w-[275px] xl:h-[375px]",
    canvasBg: "linear-gradient(155deg, #EAE3D2 0%, #DDD3BC 100%)",
    floodHex: "#A86622",
    waveHex: "#C58B32",
    inkHex: "#211912",
    mutedHex: "rgba(33, 25, 18, 0.88)",
    glassBg: "rgba(255, 252, 246, 0.86)",
    glassBorder: "rgba(33, 25, 18, 0.14)",
    ctaBgHex: "#1E1914",
    ctaTextHex: "#FFFFFF",
    storyImgSrc: "/uploads/ispir-saf-beyaz-dut-toplama.webp",
    storyImgCaption: "2200m İspir Beyaz Dut Hasadı",
    fallbackSpecs: [
      { label: "YÖRE", value: "Erzurum / İspir" },
      { label: "YÖNTEM", value: "Güneşte Yoğunlaşma" },
      { label: "İÇERİK", value: "%100 Beyaz Dut Şırası" },
      { label: "KATKI", value: "%0.0 İlave Şeker" },
    ],
    matchKeywords: ["dut pekmezi", "gün pekmezi"],
    excludeKeywords: ["karadut"],
  },
  {
    num: "02",
    key: "karadut",
    wordmark: "KARADUT",
    eyebrow: "KARADUT ÖZÜ · NO. 02",
    titleTop: "KOYU",
    titleBottom: "YAKUT",
    italicTagline: "Rengini boyadan değil, yabani dağ karadutundan alır.",
    desc: "Her koyu mor şişe gerçek karadut özü değildir. Temmuz–Ağustos hasadının seçme İspir karadutları sıfır glikoz ve sıfır ilave şekerle cam kavanozda korundu.",
    chips: ["Yabani Morus Nigra", "Cam Kavanoz", "%0 İlave Şeker"],
    cutoutSrc: "/cutouts/karadut-jar.png",
    cutoutAspectClass: "w-[138px] h-[168px] sm:w-[215px] sm:h-[275px] lg:w-[210px] lg:h-[245px] xl:w-[275px] xl:h-[375px]",
    canvasBg: "linear-gradient(155deg, #EFE1E3 0%, #DEC3C8 100%)",
    floodHex: "#6B1D2F",
    waveHex: "#7A1D35",
    inkHex: "#360C16",
    mutedHex: "rgba(54, 12, 22, 0.90)",
    glassBg: "rgba(255, 249, 250, 0.86)",
    glassBorder: "rgba(54, 12, 22, 0.14)",
    ctaBgHex: "#360C16",
    ctaTextHex: "#FFFFFF",
    storyImgSrc: "/uploads/ispir_hikayemiz_ilhan_efe_karadut.jpg",
    storyImgCaption: "Yabani İspir Karadut Bahçesi",
    fallbackSpecs: [
      { label: "YÖRE", value: "Erzurum / İspir" },
      { label: "SEZON", value: "Temmuz - Ağustos" },
      { label: "İÇERİK", value: "%100 Karadut Şırası" },
      { label: "KATKI", value: "%0.0 İlave Şeker" },
    ],
    matchKeywords: ["karadut pekmezi", "karadut"],
  },
  {
    num: "03",
    key: "kome",
    wordmark: "KÖME",
    eyebrow: "ÇİFT ÇEKİM · NO. 03",
    titleTop: "CEVİZLİ",
    titleBottom: "KÖME",
    italicTagline: "Dışı çift kat dut herlesi, içi bütün yerli İspir cevizi.",
    desc: "Sertleşen glikozlu sucukları unutun: pamuk ipe dizilen yerli İspir cevizi, beyaz dut şırası, süt ve tam buğday unu harcına iki kez çekilip yayla rüzgârında kıvam aldı.",
    chips: ["Çift Çekim Şıra", "Yerli İspir Cevizi", "İlave Şekersiz"],
    cutoutSrc: "/cutouts/kome-cift-cekim.png",
    cutoutAspectClass: "w-[196px] h-[126px] sm:w-[300px] sm:h-[210px] lg:w-[295px] lg:h-[195px] xl:w-[410px] xl:h-[275px]",
    canvasBg: "linear-gradient(155deg, #EDE3D6 0%, #DAC7B2 100%)",
    floodHex: "#5C3A24",
    waveHex: "#734B30",
    inkHex: "#2F1D12",
    mutedHex: "rgba(47, 29, 18, 0.90)",
    glassBg: "rgba(255, 251, 245, 0.88)",
    glassBorder: "rgba(47, 29, 18, 0.16)",
    ctaBgHex: "#2F1D12",
    ctaTextHex: "#FFFFFF",
    storyImgSrc: "/uploads/1795895212428-1l7rrd0ue.webp",
    storyImgCaption: "Çift Çekim Dut Kömesi & Ceviz",
    fallbackSpecs: [
      { label: "CEVİZ", value: "Yerli İspir Cevizi" },
      { label: "YÖNTEM", value: "Çift Çekim · Dağ Rüzgârı" },
      { label: "İÇERİK", value: "Dut Şırası · Süt · Un" },
      { label: "KATKI", value: "%0.0 İlave Şeker" },
    ],
    matchKeywords: ["çift çekim", "dut kömesi", "köme"],
  },
  {
    num: "04",
    key: "tahin-uyum",
    wordmark: "HARMAN",
    eyebrow: "SOFRA RİTÜELİ · NO. 04",
    titleTop: "SAF",
    titleBottom: "HARMAN",
    italicTagline: "Bir kaşık yetmediğinde sebebi alışkanlık değil, saflığın dengesidir.",
    desc: "2014'ten beri Çamlıca'daki TKDK & AB uyumlu tesisimizde hazırlanan gün pekmezi ile taş baskı tahin aynı kâsede buluştu — sıfır rafine şeker, tam yayla enerjisi.",
    chips: ["TKDK & AB Standartları", "Doğal Sabah Ritüeli", "Saf İçerik"],
    cutoutSrc: "/cutouts/bowl-topdown.png",
    cutoutAspectClass: "w-[150px] h-[162px] sm:w-[245px] sm:h-[260px] lg:w-[225px] lg:h-[235px] xl:w-[325px] xl:h-[345px]",
    canvasBg: "linear-gradient(155deg, #23211E 0%, #141311 100%)",
    floodHex: "#C58B32",
    waveHex: "#C58B32",
    inkHex: "#F4EFE2",
    mutedHex: "rgba(244, 239, 226, 0.90)",
    glassBg: "rgba(20, 19, 17, 0.82)",
    glassBorder: "rgba(244, 239, 226, 0.20)",
    ctaBgHex: "#F4EFE2",
    ctaTextHex: "#141311",
    isDark: true,
    storyImgSrc: "/uploads/tahini_pekmez_pair.jpg",
    storyImgCaption: "Güneş Pekmezi & Taş Baskı Tahin",
    fallbackSpecs: [
      { label: "GELENEK", value: "2014'ten Beri" },
      { label: "TESİS", value: "Çamlıca · İspir" },
      { label: "KAYIT", value: "TR-25-K-006126" },
      { label: "STANDART", value: "%0.0 İlave Şeker" },
    ],
    matchKeywords: ["dut pekmezi", "gün pekmezi"],
    excludeKeywords: ["karadut"],
  },
];

function formatCompactIngredient(raw: string): string {
  const clean = String(raw || "").trim();
  if (!clean) return "";
  if (clean.length <= 28) return clean;
  return `${clean.slice(0, 26).trim()}…`;
}

function deriveProductSpecs(scene: FlavorScene, product: any | null): { label: string; value: string }[] {
  if (!product || scene.key === "tahin-uyum") {
    return scene.fallbackSpecs;
  }

  const attrs = product.attributes && typeof product.attributes === "object" ? product.attributes : {};
  const specs: { label: string; value: string }[] = [];

  if (attrs.specsMaterial) {
    specs.push({ label: "YÖRE", value: String(attrs.specsMaterial) });
  } else {
    specs.push(scene.fallbackSpecs[0]);
  }

  if (attrs.altitude) {
    specs.push({ label: "RAKIM", value: String(attrs.altitude) });
  } else if (attrs.harvestSeason) {
    specs.push({ label: "HASAT", value: String(attrs.harvestSeason) });
  } else if (attrs.specsBellows) {
    specs.push({ label: "YÖNTEM", value: formatCompactIngredient(String(attrs.specsBellows)) });
  } else {
    specs.push(scene.fallbackSpecs[1]);
  }

  if (scene.key === "kome") {
    specs.push({
      label: "İÇERİK",
      value: attrs.ingredients
        ? formatCompactIngredient(String(attrs.ingredients).replace(/,\s*/g, " · "))
        : "İspir Cevizi · Dut Şırası · Süt",
    });
  } else if (attrs.ingredients) {
    const shortIng = String(attrs.ingredients).split("(")[0].trim();
    specs.push({ label: "İÇERİK", value: formatCompactIngredient(shortIng) });
  } else {
    specs.push(scene.fallbackSpecs[2]);
  }

  const variantSizes = Array.isArray(product.variants)
    ? product.variants
        .map((v: any) => String(v?.attributes?.size || "").replace(/\s*Cam Kavanoz|\s*Vakumlu Paket/gi, "").trim())
        .filter(Boolean)
    : [];

  if (variantSizes.length > 0) {
    specs.push({ label: "GRAMAJ", value: variantSizes.slice(0, 3).join(" · ") });
  } else if (attrs.specsWeight) {
    specs.push({ label: "SAFLIK", value: formatCompactIngredient(String(attrs.specsWeight)) });
  } else {
    specs.push(scene.fallbackSpecs[3]);
  }

  return specs;
}

const MULBERRY_DROPS = [
  { id: 0, startX: -128, startY: -185, endX: -10, delay: 0, rot: -18 },
  { id: 1, startX: 118, startY: -195, endX: 14, delay: 0.72, rot: 22 },
  { id: 2, startX: -54, startY: -205, endX: -2, delay: 1.44, rot: -8 },
  { id: 3, startX: 48, startY: -175, endX: 8, delay: 2.16, rot: 14 },
];

function formatPriceLabel(rawPrice: unknown): string {
  const s = String(rawPrice ?? "").trim();
  if (!s) return "";
  return s.includes("₺") ? s : `₺${s}`;
}

interface HybridShowcaseHeroProps {
  products: any[];
  onQuickAdd: (product: any) => void;
}

export function HybridShowcaseHero({ products, onQuickAdd }: HybridShowcaseHeroProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [harvestStageIdx, setHarvestStageIdx] = useState(2);
  const [isPaused, setIsPaused] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const enrichedScenes = useMemo(() => {
    return SCENES.map((scene) => {
      let matched: any = null;
      for (const kw of scene.matchKeywords) {
        matched = products.find((p) => {
          const name = String(p?.name || "").toLocaleLowerCase("tr-TR");
          const hasExcl = scene.excludeKeywords?.some((ek) => name.includes(ek));
          return name.includes(kw) && !hasExcl;
        });
        if (matched) break;
      }
      return {
        ...scene,
        product: matched || null,
        href: matched ? `/urun/${matched.slug || slugifyTr(matched.name) || matched.id}` : "/kategoriler",
        specs: deriveProductSpecs(scene, matched || null),
      };
    });
  }, [products]);

  const sceneCount = enrichedScenes.length;

  useEffect(() => {
    if (isPaused || sceneCount <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % sceneCount);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, sceneCount, activeIdx]);

  const current = enrichedScenes[activeIdx] || enrichedScenes[0];
  const activeStage = HARVEST_STAGES[harvestStageIdx] || HARVEST_STAGES[2];

  const cycle = (delta: number) => {
    setActiveIdx((prev) => (prev + delta + sceneCount) % sceneCount);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ x: nx * 18, y: ny * 14 });
  };

  const isPekmezDrop = current.key === "gun-pekmezi";
  const isKaradutDrop = current.key === "karadut";
  const isKomeScene = current.key === "kome";

  return (
    <section
      aria-label="PEKEFE Etkileşimli Ana Vitrin"
      onPointerMove={handlePointerMove}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        setIsPaused(false);
        setTilt({ x: 0, y: 0 });
      }}
      className="relative min-h-[calc(100svh-5rem)] lg:min-h-[calc(100vh-5.5rem)] w-full overflow-hidden flex flex-col justify-between transition-colors duration-700"
      style={{ background: current.canvasBg, color: current.inkHex }}
    >
      {/* Liquid Glossy Flood Wipe on Flavor Switch (SHIZUKU) */}
      <AnimatePresence mode="sync">
        <motion.div
          key={`flood-${current.key}`}
          initial={{ clipPath: "circle(0% at 52% 45%)", opacity: 0.82 }}
          animate={{ clipPath: "circle(150% at 52% 45%)", opacity: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-10"
          style={{ background: current.floodHex }}
        />
      </AnimatePresence>

      {/* SPRIG-Inspired Layered Liquid Wave Pool Along Lower Stage */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[28%] pointer-events-none z-10 overflow-hidden">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="none" className="w-full h-full">
          <path
            d="M0,128 C240,64 480,192 720,128 C960,64 1200,176 1440,112 L1440,320 L0,320 Z"
            fill={current.waveHex}
            fillOpacity={current.isDark ? "0.14" : "0.15"}
          />
          <path
            d="M0,176 C320,240 620,112 960,176 C1180,216 1320,152 1440,168 L1440,320 L0,320 Z"
            fill={current.waveHex}
            fillOpacity={current.isDark ? "0.18" : "0.20"}
          />
        </svg>
      </div>

      {/* Subtle Editorial Coordinate Bar */}
      <div className="relative z-30 w-full max-w-[1400px] mx-auto px-4 sm:px-5 md:px-12 pt-2.5 sm:pt-3 xl:pt-4 flex items-center justify-between text-[10px] sm:text-[11px] font-mono tracking-[0.14em] sm:tracking-[0.16em] uppercase">
        <span className="inline-flex items-center gap-1.5 sm:gap-2 truncate" style={{ color: current.mutedHex }}>
          <Compass className="w-3.5 h-3.5 opacity-80 shrink-0" aria-hidden="true" />
          <span className="truncate">2014 · İSPİR / ERZURUM · 2200M YAYLA HASADI</span>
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

      {/* Center Stage: Zero-Overlap 3-Column Architecture on XL (Left Specs | Center Showcase | Right Harvest Journal) */}
      <div className="relative flex-1 min-h-[168px] sm:min-h-[255px] lg:min-h-[225px] xl:min-h-[370px] w-full max-w-[1400px] mx-auto px-4 md:px-10 xl:px-12 grid grid-cols-1 xl:grid-cols-[262px_minmax(0,1fr)_292px] items-center gap-3 xl:gap-5 py-1 xl:py-3 z-20">
        {/* LEFT RAIL: Dynamic Product Specs Card (0% Wordmark Overlap) */}
        <div
          className="hidden xl:block rounded-2xl p-4 border backdrop-blur-md shadow-[0_12px_32px_rgba(20,16,12,0.06)]"
          style={{
            backgroundColor: current.glassBg,
            borderColor: current.glassBorder,
          }}
        >
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em]" style={{ color: current.mutedHex }}>
              KÜNYE · ÖZELLİKLER
            </p>
            {current.product?.stock > 0 && (
              <span
                className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: current.isDark ? "rgba(197,139,50,0.22)" : "rgba(159,53,36,0.10)",
                  color: current.isDark ? "#E5BA6D" : "#8F2D1D",
                }}
              >
                Taze Stok
              </span>
            )}
          </div>
          <div className="space-y-2">
            {current.specs.map((sp, idx) => (
              <div
                key={`${current.key}-${sp.label}-${idx}`}
                className="flex items-center justify-between gap-2 text-xs pb-1.5 border-b last:border-b-0 last:pb-0"
                style={{ borderColor: current.isDark ? "rgba(244,239,226,0.12)" : "rgba(33,25,18,0.09)" }}
              >
                <span className="font-mono text-[10px] uppercase tracking-wider shrink-0" style={{ color: current.mutedHex }}>
                  {sp.label}
                </span>
                <span className="font-semibold text-right truncate" style={{ color: current.inkHex }} title={sp.value}>
                  {sp.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* CENTER CELL: Wordmark + Orbital Arc + Scene-Specific Animated Transformation + Cutout */}
        <div className="relative flex items-center justify-center min-h-[168px] sm:min-h-[255px] lg:min-h-[230px] xl:min-h-[365px]">
          {/* Giant Solid Display Wordmark BEHIND product (contained inside center column so it never touches side rails) */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 overflow-hidden px-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={`wordmark-${current.key}`}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 0.92, scale: 1 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden="true"
                className="select-none font-sans font-black uppercase tracking-[-0.045em] leading-[0.88] text-center whitespace-nowrap"
                style={{
                  fontSize: "clamp(2.45rem, 10.6vw, 8.6rem)",
                  color: current.inkHex,
                }}
              >
                {current.wordmark}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* FIRST CRACK Circular Orbital Harvest Arc */}
          <div
            aria-hidden="true"
            className="hidden lg:flex absolute inset-0 items-center justify-center pointer-events-none z-10"
          >
            <svg viewBox="0 0 540 540" className="w-[285px] h-[285px] xl:w-[405px] xl:h-[405px] opacity-80">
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
                strokeOpacity="0.68"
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
                      <circle cx={cx} cy={cy} r="13" fill="none" stroke={current.floodHex} strokeWidth="1.2" strokeOpacity="0.65" />
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* SCENE-SPECIFIC PROPS (ZERO Honey Dipper; Visible on Mobile + Desktop) */}
          {(isPekmezDrop || isKaradutDrop) && (
            <>
              {/* Animated Berries Dropping Into Jar Mouth (Mobile < sm compact arc) */}
              <div aria-hidden="true" className="sm:hidden absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                {MULBERRY_DROPS.map((drop) => (
                  <motion.div
                    key={`${current.key}-mob-drop-${drop.id}`}
                    initial={{ x: drop.startX * 0.58, y: -96, scale: 0.9, opacity: 0, rotate: drop.rot }}
                    animate={{
                      x: [drop.startX * 0.58, drop.startX * 0.25, drop.endX * 0.65, drop.endX * 0.65],
                      y: [-96, -74, -52, -40],
                      scale: [0.85, 0.95, 0.65, 0.28],
                      opacity: [0, 1, 0.95, 0],
                      rotate: [drop.rot, drop.rot + 16, drop.rot + 30, drop.rot + 44],
                    }}
                    transition={{
                      duration: 2.7,
                      times: [0, 0.28, 0.78, 1],
                      delay: drop.delay,
                      repeat: Infinity,
                      repeatDelay: 0.25,
                      ease: [0.42, 0, 0.58, 1],
                    }}
                    className="absolute w-6 h-8"
                    style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.22))" }}
                  >
                    <Image
                      src={isKaradutDrop ? "/cutouts/prop-karadut-single.png" : "/cutouts/prop-dut-single.png"}
                      alt=""
                      fill
                      sizes="32px"
                      className="object-contain"
                    />
                  </motion.div>
                ))}
                <motion.div
                  animate={{ scale: [0.8, 1.25, 0.85], opacity: [0.25, 0.65, 0.25] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -translate-y-[44px] w-16 h-5 rounded-full blur-md"
                  style={{
                    background: isKaradutDrop
                      ? "radial-gradient(circle, rgba(160,30,68,0.55), transparent 70%)"
                      : "radial-gradient(circle, rgba(215,148,46,0.6), transparent 70%)",
                  }}
                />
              </div>

              {/* Animated Berries Dropping Into Jar Mouth (Tablet / Desktop) */}
              <div aria-hidden="true" className="hidden sm:flex absolute inset-0 items-center justify-center pointer-events-none z-30">
                {MULBERRY_DROPS.map((drop) => (
                  <motion.div
                    key={`${current.key}-drop-${drop.id}`}
                    initial={{ x: drop.startX, y: drop.startY, scale: 0.92, opacity: 0, rotate: drop.rot }}
                    animate={{
                      x: [drop.startX, (drop.startX + drop.endX) * 0.45, drop.endX, drop.endX],
                      y: [drop.startY, -142, -96, -72],
                      scale: [0.85, 0.98, 0.62, 0.26],
                      opacity: [0, 1, 0.95, 0],
                      rotate: [drop.rot, drop.rot + 16, drop.rot + 30, drop.rot + 44],
                    }}
                    transition={{
                      duration: 2.9,
                      times: [0, 0.28, 0.78, 1],
                      delay: drop.delay,
                      repeat: Infinity,
                      repeatDelay: 0.3,
                      ease: [0.42, 0, 0.58, 1],
                    }}
                    className="absolute w-8 h-11 md:w-10 md:h-14"
                    style={{ filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.22))" }}
                  >
                    <Image
                      src={isKaradutDrop ? "/cutouts/prop-karadut-single.png" : "/cutouts/prop-dut-single.png"}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-contain"
                    />
                  </motion.div>
                ))}

                {/* Golden/Ruby Transformation Ring Pulse at Jar Rim */}
                <motion.div
                  animate={{ scale: [0.8, 1.32, 0.85], opacity: [0.25, 0.65, 0.25] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -translate-y-[82px] xl:-translate-y-[118px] w-24 h-7 rounded-full blur-md"
                  style={{
                    background: isKaradutDrop
                      ? "radial-gradient(circle, rgba(160,30,68,0.55), transparent 70%)"
                      : "radial-gradient(circle, rgba(215,148,46,0.6), transparent 70%)",
                  }}
                />
              </div>

              {/* Left Branch Cluster */}
              <motion.div
                aria-hidden="true"
                animate={{ x: tilt.x * -0.65, y: tilt.y * -0.65, rotate: -7 }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
                className="absolute top-[10%] left-[4%] md:top-[8%] md:left-[10%] xl:left-[8%] w-14 sm:w-20 md:w-28 aspect-[4/3] pointer-events-none z-20"
                style={{ filter: "drop-shadow(0 16px 22px rgba(0,0,0,0.20))" }}
              >
                <Image
                  src={isKaradutDrop ? "/cutouts/prop-karadut-pair.png" : "/cutouts/prop-mulberries.png"}
                  alt=""
                  fill
                  sizes="120px"
                  className="object-contain"
                />
              </motion.div>

              {/* Right Accent Berry / Walnut */}
              <motion.div
                aria-hidden="true"
                animate={{ x: tilt.x * 0.75, y: tilt.y * 0.6, rotate: 14 }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
                className="absolute bottom-[10%] right-[5%] lg:bottom-[12%] lg:right-[12%] xl:right-[10%] w-12 sm:w-16 md:w-24 aspect-square pointer-events-none z-20"
                style={{ filter: "drop-shadow(0 16px 22px rgba(0,0,0,0.22))" }}
              >
                <Image
                  src={isKaradutDrop ? "/cutouts/prop-karadut-single.png" : "/cutouts/prop-walnuts.png"}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-contain"
                />
              </motion.div>
            </>
          )}

          {isKomeScene && (
            <>
              {/* Top-Left Flying Circular Sliced Köme Coin #1 */}
              <motion.div
                aria-hidden="true"
                animate={{
                  x: [tilt.x * -0.8, tilt.x * -0.8 + 8, tilt.x * -0.8],
                  y: [0, -10, 0],
                  rotate: [-16, -6, -16],
                }}
                transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-[4%] left-[4%] sm:top-[6%] sm:left-[12%] xl:left-[10%] w-14 sm:w-20 md:w-24 aspect-square pointer-events-none z-30"
                style={{ filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.28))" }}
              >
                <Image src="/cutouts/prop-kome-coin.png" alt="" fill sizes="110px" className="object-contain" />
              </motion.div>

              {/* Top-Right Flying 3-Piece Sliced Köme Medallions */}
              <motion.div
                aria-hidden="true"
                animate={{
                  x: [tilt.x * 0.85, tilt.x * 0.85 - 10, tilt.x * 0.85],
                  y: [0, 10, 0],
                  rotate: [10, 18, 10],
                }}
                transition={{ duration: 5.1, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-[6%] right-[3%] sm:top-[8%] sm:right-[8%] xl:right-[6%] w-20 sm:w-28 md:w-36 aspect-[16/10] pointer-events-none z-30"
                style={{ filter: "drop-shadow(0 20px 26px rgba(0,0,0,0.26))" }}
              >
                <Image src="/cutouts/prop-kome-slices.png" alt="" fill sizes="150px" className="object-contain" />
              </motion.div>

              {/* Bottom-Right Flying Sliced Köme Coin #2 */}
              <motion.div
                aria-hidden="true"
                animate={{
                  x: [tilt.x * 0.6, tilt.x * 0.6 + 6, tilt.x * 0.6],
                  y: [0, -9, 0],
                  rotate: [22, 34, 22],
                }}
                transition={{ duration: 4.8, delay: 0.6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute bottom-[4%] right-[6%] md:bottom-[8%] md:right-[16%] xl:right-[14%] w-12 sm:w-16 md:w-20 aspect-square pointer-events-none z-30"
                style={{ filter: "drop-shadow(0 14px 20px rgba(0,0,0,0.28))" }}
              >
                <Image src="/cutouts/prop-kome-coin.png" alt="" fill sizes="90px" className="object-contain" />
              </motion.div>

              {/* Bottom-Left Fresh İspir Walnuts */}
              <motion.div
                aria-hidden="true"
                animate={{ x: tilt.x * -0.55, y: tilt.y * 0.55, rotate: -14 }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
                className="absolute bottom-[6%] left-[5%] lg:bottom-[10%] lg:left-[15%] w-12 sm:w-18 md:w-24 aspect-[4/3] pointer-events-none z-20"
                style={{ filter: "drop-shadow(0 14px 20px rgba(0,0,0,0.24))" }}
              >
                <Image src="/cutouts/prop-walnuts.png" alt="" fill sizes="100px" className="object-contain" />
              </motion.div>
            </>
          )}

          {current.key === "tahin-uyum" && (
            <>
              <motion.div
                aria-hidden="true"
                animate={{ x: tilt.x * -0.7, y: tilt.y * -0.7, rotate: -8 }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
                className="hidden md:block absolute top-[10%] left-[12%] w-24 md:w-28 aspect-[4/3] pointer-events-none z-20"
                style={{ filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.35))" }}
              >
                <Image src="/cutouts/prop-mulberries.png" alt="" fill sizes="120px" className="object-contain" />
              </motion.div>
              <motion.div
                aria-hidden="true"
                animate={{ x: tilt.x * 0.65, y: tilt.y * 0.65, rotate: 14 }}
                transition={{ type: "spring", stiffness: 120, damping: 18 }}
                className="hidden lg:block absolute bottom-[12%] right-[14%] w-24 aspect-[4/3] pointer-events-none z-20"
                style={{ filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.38))" }}
              >
                <Image src="/cutouts/prop-walnuts.png" alt="" fill sizes="110px" className="object-contain" />
              </motion.div>
            </>
          )}

          {/* Borderless Floating Hero Cutout */}
          <div className="relative z-20 flex items-center justify-center pointer-events-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={`cutout-${current.key}`}
                initial={{ opacity: 0, y: 24, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.94 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className={`relative ${current.cutoutAspectClass}`}
              >
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
                  className="relative w-full h-full"
                  style={{ filter: "drop-shadow(0 28px 34px rgba(0,0,0,0.32))" }}
                >
                  <Image
                    src={current.cutoutSrc}
                    alt={current.product?.name || `${current.titleTop} ${current.titleBottom}`}
                    fill
                    priority
                    sizes="(max-width: 768px) 240px, 410px"
                    className="object-contain"
                  />
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT RAIL: Redesigned Non-Overlapping Hasat Günlüğü + Authentic Product/Ingredient Preview */}
        <div
          className="hidden xl:block rounded-2xl p-4 border backdrop-blur-md shadow-[0_12px_32px_rgba(20,16,12,0.06)]"
          style={{
            backgroundColor: current.glassBg,
            borderColor: current.glassBorder,
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-1.5" style={{ color: current.mutedHex }}>
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              HASAT GÜNLÜĞÜ
            </span>
            <span className="text-[10px] font-mono font-bold" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }}>
              0{harvestStageIdx + 1} / 03
            </span>
          </div>

          {/* Authentic Scene Ingredient / Product Composition Photo */}
          <div className="relative h-20 w-full rounded-xl overflow-hidden mb-2.5 border" style={{ borderColor: current.glassBorder }}>
            <Image
              src={current.storyImgSrc}
              alt={current.storyImgCaption}
              fill
              sizes="260px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
            <span className="absolute left-2.5 bottom-1.5 text-[10px] font-mono tracking-wider text-white/95 flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
              {current.storyImgCaption}
            </span>
          </div>

          <p className="font-sans font-bold text-sm" style={{ color: current.inkHex }}>
            {activeStage.title}
          </p>
          <p className="text-[12px] leading-relaxed mt-1" style={{ color: current.mutedHex }}>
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
                  className="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold border transition-colors cursor-pointer"
                  style={
                    act
                      ? { backgroundColor: current.ctaBgHex, color: current.ctaTextHex, borderColor: current.ctaBgHex }
                      : {
                          backgroundColor: "transparent",
                          color: current.mutedHex,
                          borderColor: current.isDark ? "rgba(244,239,226,0.22)" : "rgba(33,25,18,0.20)",
                        }
                  }
                >
                  {st.code.split("·")[0].trim()}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Asymmetrical Editorial Block with High-Readability Frosted Backdrop & Mobile Nav Clearance */}
      <div className="relative z-30 w-full max-w-[1400px] mx-auto px-4 sm:px-5 md:px-10 xl:px-12 pb-28 sm:pb-6 lg:pb-4 xl:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 xl:gap-5 items-end">
        <div
          className="order-2 lg:order-1 lg:col-span-6 xl:col-span-5 rounded-3xl p-3.5 sm:p-5 border backdrop-blur-md space-y-1.5 sm:space-y-2 shadow-[0_14px_34px_rgba(20,16,12,0.08)]"
          style={{
            backgroundColor: current.glassBg,
            borderColor: current.glassBorder,
          }}
        >
          <p className="font-mono text-[10px] font-semibold tracking-[0.2em] uppercase" style={{ color: current.mutedHex }}>
            {current.eyebrow}
          </p>

          <h1
            className="font-sans font-black uppercase tracking-[-0.03em] leading-[0.94]"
            style={{ fontSize: "clamp(1.4rem, 2.75vw, 2.4rem)", color: current.inkHex }}
          >
            {current.titleTop} {current.titleBottom}
          </h1>

          <p className="font-display italic text-sm sm:text-base font-medium leading-snug" style={{ color: current.inkHex }}>
            “{current.italicTagline}”
          </p>

          <p className="text-[12px] sm:text-[13px] leading-snug sm:leading-relaxed" style={{ color: current.mutedHex }}>
            {current.desc}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {current.chips.map((chip) => (
              <span
                key={chip}
                className="px-2.5 py-1 rounded-full text-[10px] font-medium border"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.24)",
                  color: current.inkHex,
                }}
              >
                {chip}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
            {current.product ? (
              <button
                type="button"
                onClick={() => onQuickAdd(current.product)}
                className="inline-flex items-center gap-2 min-h-[40px] px-5 py-2.5 rounded-full text-xs font-semibold transition-transform active:scale-95 cursor-pointer"
                style={{ backgroundColor: current.ctaBgHex, color: current.ctaTextHex }}
              >
                <span>Keşfet · {formatPriceLabel(current.product.price)}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Link
                href={current.href}
                className="inline-flex items-center gap-2 min-h-[40px] px-5 py-2.5 rounded-full text-xs font-semibold transition-transform active:scale-95 cursor-pointer"
                style={{ backgroundColor: current.ctaBgHex, color: current.ctaTextHex }}
              >
                <span>Koleksiyonu Gör</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}

            <Link
              href={current.href}
              className="inline-flex items-center min-h-[40px] px-4 py-2.5 rounded-full text-xs font-medium border transition-opacity hover:opacity-80 cursor-pointer"
              style={{
                borderColor: current.isDark ? "rgba(244,239,226,0.36)" : "rgba(33,25,18,0.30)",
                color: current.inkHex,
              }}
            >
              Ürün Detayı
            </Link>
          </div>

          <p className="text-[11px] font-mono tracking-wide pt-0.5" style={{ color: current.mutedHex }}>
            15:00&apos;e kadar aynı gün kargo · 5.000 ₺ üzeri ücretsiz gönderim
          </p>

          {/* Compact Mobile / Laptop Specs & Story Preview Strip (Visible on < xl so mobile never misses KÜNYE or Photo!) */}
          <div
            className="xl:hidden mt-1.5 pt-2 border-t flex items-center gap-3"
            style={{ borderColor: current.isDark ? "rgba(244,239,226,0.12)" : "rgba(33,25,18,0.10)" }}
          >
            <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 border" style={{ borderColor: current.glassBorder }}>
              <Image src={current.storyImgSrc} alt={current.storyImgCaption} fill sizes="44px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-[10px] font-mono font-bold truncate" style={{ color: current.inkHex }}>
                {current.specs.slice(0, 2).map((s) => s.value).join(" · ")}
              </p>
              <p className="text-[10px] truncate" style={{ color: current.mutedHex }}>
                {current.storyImgCaption} · {activeStage.title}
              </p>
            </div>
          </div>

          {/* Compact Harvest Switcher for Laptops < xl & Mobile (36px touch target) */}
          <div className="xl:hidden pt-1 flex flex-wrap items-center gap-1.5">
            {HARVEST_STAGES.map((st, idx) => {
              const act = idx === harvestStageIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setHarvestStageIdx(idx)}
                  className="min-h-[36px] px-3 py-1.5 rounded-full text-[10px] font-mono border transition-colors cursor-pointer"
                  style={
                    act
                      ? { backgroundColor: current.ctaBgHex, color: current.ctaTextHex, borderColor: current.ctaBgHex }
                      : {
                          backgroundColor: "transparent",
                          color: current.mutedHex,
                          borderColor: current.isDark ? "rgba(244,239,226,0.28)" : "rgba(33,25,18,0.22)",
                        }
                  }
                >
                  {st.code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Right Controls + Auto-Play Switcher with Right Clearance for SupportWidget */}
        <div className="order-1 lg:order-2 lg:col-span-6 xl:col-span-7 flex flex-col items-start lg:items-end justify-end gap-2 sm:gap-3 xl:gap-3.5 lg:pr-24">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => cycle(-1)}
                aria-label="Önceki ürün sahnesi"
                className="w-10 h-10 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.38)" : "rgba(33,25,18,0.30)",
                  color: current.inkHex,
                }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => cycle(1)}
                aria-label="Sonraki ürün sahnesi"
                className="w-10 h-10 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.38)" : "rgba(33,25,18,0.30)",
                  color: current.inkHex,
                }}
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? "Otomatik geçişi başlat" : "Otomatik geçişi duraklat"}
                title={isPaused ? "Otomatik geçişi başlat" : "Otomatik geçişi duraklat"}
                className="w-10 h-10 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.38)" : "rgba(33,25,18,0.30)",
                  color: current.inkHex,
                }}
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="font-sans font-semibold tabular-nums leading-none tracking-tight flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-5xl xl:text-6xl" style={{ color: current.inkHex }}>
                {current.num}
              </span>
              <span className="text-xs font-mono" style={{ color: current.mutedHex }}>
                / 0{sceneCount}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {enrichedScenes.map((s, idx) => {
              const isAct = idx === activeIdx;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className="relative overflow-hidden min-h-[36px] px-3 sm:px-3.5 py-2 rounded-full text-[11px] font-mono tracking-[0.08em] sm:tracking-[0.1em] uppercase transition-all cursor-pointer border"
                  style={
                    isAct
                      ? {
                          backgroundColor: current.ctaBgHex,
                          color: current.ctaTextHex,
                          borderColor: current.ctaBgHex,
                        }
                      : {
                          backgroundColor: current.isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.45)",
                          color: current.inkHex,
                          borderColor: current.isDark ? "rgba(244,239,226,0.28)" : "rgba(33,25,18,0.24)",
                        }
                  }
                >
                  <span className="relative z-10">
                    {s.num} · {s.wordmark}
                  </span>
                  {isAct && !isPaused && (
                    <motion.span
                      key={`progress-${current.key}-${activeIdx}`}
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: AUTOPLAY_INTERVAL_MS / 1000, ease: "linear" }}
                      className="absolute bottom-0 left-0 right-0 h-[2px] origin-left opacity-70"
                      style={{ backgroundColor: current.isDark ? "#C58B32" : "#FAF5EB" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
