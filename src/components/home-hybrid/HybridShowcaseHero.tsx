"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpen, Compass, Gift, Layers, Pause, Play, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { slugifyTr } from "@/lib/category-utils";

interface HarvestStage {
  id: number;
  code: string;
  shortTab: string;
  title: string;
  detail: string;
}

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
  harvestStages: HarvestStage[];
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

const AUTOPLAY_INTERVAL_MS = 9500;

const HERO_NAV_LINKS = [
  { href: "#koleksiyon", label: "Koleksiyon", Icon: Layers },
  { href: "#kutu-olustur", label: "Seçki Kutusu", Icon: Gift },
  { href: "#zanaat", label: "Zanaat", Icon: Sun },
  { href: "#hikaye", label: "Hikâyemiz", Icon: BookOpen },
] as const;

const STAGE_ARC_ANGLES = [-130, -90, -50];

const SCENES: FlavorScene[] = [
  {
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
    cutoutAspectClass: "w-[172px] h-[344px] sm:w-[235px] sm:h-[470px] lg:w-[225px] lg:h-[450px] xl:w-[265px] xl:h-[530px]",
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
    fallbackSpecs: [
      { label: "Menşei", value: "İspir / Erzurum" },
      { label: "Yöntem", value: "Güneşte Yoğunlaşma" },
      { label: "İçindekiler", value: "%100 Beyaz Dut Şırası" },
      { label: "Saflık", value: "İlave Şekersiz · Katkısız" },
    ],
    matchKeywords: ["dut pekmezi", "gün pekmezi"],
    excludeKeywords: ["karadut"],
  },
  {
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
    cutoutAspectClass: "w-[192px] h-[294px] sm:w-[262px] sm:h-[402px] lg:w-[252px] lg:h-[386px] xl:w-[310px] xl:h-[475px]",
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
    fallbackSpecs: [
      { label: "Menşei", value: "İspir / Erzurum" },
      { label: "Sezon", value: "Temmuz – Ağustos" },
      { label: "İçindekiler", value: "Karadut Özü (Katkısız)" },
      { label: "Saflık", value: "İlave Şekersiz · Cam Kavanoz" },
    ],
    matchKeywords: ["karadut pekmezi", "karadut"],
  },
  {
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
    cutoutAspectClass: "w-[268px] h-[124px] sm:w-[400px] sm:h-[185px] lg:w-[415px] lg:h-[192px] xl:w-[540px] xl:h-[250px]",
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
    fallbackSpecs: [
      { label: "Menşei", value: "Yerli İspir Cevizi" },
      { label: "Yöntem", value: "Çift Çekim · Doğal Kurutma" },
      { label: "İçindekiler", value: "Dut Şırası · Süt · Un · Ceviz" },
      { label: "Saflık", value: "Glikoz Şurubu İçermez" },
    ],
    matchKeywords: ["çift çekim", "dut kömesi", "köme"],
  },
  {
    num: "04",
    key: "tahin-uyum",
    wordmark: "HARMAN",
    eyebrow: "SOFRA RİTÜELİ · NO. 04",
    titleTop: "Saf Harman",
    titleBottom: "Ritüeli",
    italicTagline: "Bir kaşıkla yetinmeyenlerin sırrı alışkanlık değil, iki doğanın dengesidir.",
    desc: "2014'ten beri Çamlıca'daki TKDK & AB uyumlu tesisimizde hazırlanan gün pekmezi ile taş değirmen tahinin uyumu; kahvaltıda seramik veya ahşap kaşıkla servis önerilir.",
    chips: ["TKDK & AB Standartları", "Doğal Kahvaltı Eşleşmesi", "Katkısız"],
    harvestStages: [
      {
        id: 0,
        code: "01 · Tesis",
        shortTab: "01 · Güvence",
        title: "2014 · Çamlıca İspir Tesisi",
        detail: "TR-25-K-006126 işletme kaydıyla TKDK ve AB hijyen standartlarında izlenebilir üretim.",
      },
      {
        id: 1,
        code: "02 · Harman",
        shortTab: "02 · Denge",
        title: "Güneş Pekmezi & Tahin",
        detail: "Akışkan beyaz dut gün pekmezi ile taş baskı tahinin ilave şekersiz doğal dengesi.",
      },
      {
        id: 2,
        code: "03 · Muhafaza",
        shortTab: "03 · Bakım",
        title: "Doğal Saklama & Servis",
        detail: "Doğrudan güneş görmeyen serin yerde korunur; ahşap kaşıkla dairesel harmanlanır.",
      },
    ],
    cutoutSrc: "/cutouts/bowl-topdown.webp",
    cutoutAspectClass: "w-[198px] h-[187px] sm:w-[296px] sm:h-[280px] lg:w-[292px] lg:h-[276px] xl:w-[395px] xl:h-[373px]",
    canvasBg: "linear-gradient(155deg, #23211E 0%, #141311 100%)",
    floodHex: "#C58B32",
    waveHex: "#C58B32",
    inkHex: "#F4EFE2",
    mutedHex: "rgba(244, 239, 226, 0.82)",
    glassBg: "rgba(26, 24, 21, 0.90)",
    glassBorder: "rgba(244, 239, 226, 0.18)",
    ctaBgHex: "#F4EFE2",
    ctaTextHex: "#141311",
    isDark: true,
    storyImgSrc: "/uploads/tahini_pekmez_pair.jpg",
    storyImgCaption: "Güneş Pekmezi & Taş Baskı Tahin",
    fallbackSpecs: [
      { label: "Gelenek", value: "2014'ten Beri · İspir" },
      { label: "Tesis", value: "TKDK & AB Standartları" },
      { label: "Kayıt No", value: "TR-25-K-006126" },
      { label: "Saflık", value: "İlave Şekersiz · Katkısız" },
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

function normalizeWeightLabel(raw: string): { label: string; grams: number } {
  const clean = raw
    .replace(/\s*Cam Kavanoz|\s*Vakumlu Paket/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const m = clean.match(/^(\d+(?:[.,]\d+)?)\s*(kg|gr|g)\b/i);
  if (!m) return { label: clean, grams: 999999 };
  const num = Number(m[1].replace(",", "."));
  const unit = m[2].toLowerCase();
  const grams = unit === "kg" ? num * 1000 : num;
  const displayUnit = unit === "kg" ? "kg" : "g";
  return { label: `${m[1]} ${displayUnit}`, grams };
}

function deriveProductSpecs(scene: FlavorScene, product: any | null): { label: string; value: string }[] {
  if (!product || scene.key === "tahin-uyum") {
    return scene.fallbackSpecs;
  }

  const attrs = product.attributes && typeof product.attributes === "object" ? product.attributes : {};
  const specs: { label: string; value: string }[] = [];

  if (attrs.specsMaterial) {
    specs.push({ label: "Menşei", value: String(attrs.specsMaterial) });
  } else {
    specs.push(scene.fallbackSpecs[0]);
  }

  if (scene.key !== "karadut" && attrs.altitude) {
    specs.push({ label: "Rakım", value: String(attrs.altitude) });
  } else if (attrs.harvestSeason) {
    specs.push({ label: "Sezon", value: String(attrs.harvestSeason) });
  } else if (attrs.specsBellows) {
    specs.push({ label: "Yöntem", value: formatCompactIngredient(String(attrs.specsBellows)) });
  } else {
    specs.push(scene.fallbackSpecs[1]);
  }

  if (scene.key === "kome") {
    specs.push({
      label: "İçindekiler",
      value: attrs.ingredients
        ? formatCompactIngredient(String(attrs.ingredients).replace(/,\s*/g, " · "))
        : "İspir Cevizi · Dut Şırası · Süt",
    });
  } else if (attrs.ingredients) {
    const shortIng = String(attrs.ingredients).split("(")[0].trim();
    specs.push({ label: "İçindekiler", value: formatCompactIngredient(shortIng) });
  } else {
    specs.push(scene.fallbackSpecs[2]);
  }

  const rawSizes: { label: string; grams: number }[] = Array.isArray(product.variants)
    ? product.variants
        .map((v: any) => normalizeWeightLabel(String(v?.attributes?.size || "")))
        .filter((item: { label: string; grams: number }) => item.label.length > 0)
    : [];

  const uniqueSortedSizes = Array.from(
    new Map(rawSizes.map((item) => [item.label.toLowerCase(), item])).values()
  )
    .sort((a, b) => a.grams - b.grams)
    .map((item) => item.label);

  if (uniqueSortedSizes.length > 0) {
    specs.push({ label: "Gramaj", value: uniqueSortedSizes.slice(0, 3).join(" · ") });
  } else if (attrs.specsWeight) {
    specs.push({ label: "Saflık", value: formatCompactIngredient(String(attrs.specsWeight)) });
  } else {
    specs.push(scene.fallbackSpecs[3]);
  }

  return specs;
}

interface JarDropSpec {
  id: number;
  startLeft: string;
  midLeft: string;
  endLeft: string;
  startTop: string;
  midTop: string;
  impactTop: string;
  submergeTop: string;
  delay: number;
  rot: number;
  splashDx: number;
}

const PEKMEZ_DROPS: JarDropSpec[] = [
  { id: 0, startLeft: "-26%", midLeft: "18%", endLeft: "36%", startTop: "-14%", midTop: "5%", impactTop: "23.8%", submergeTop: "32%", delay: 0, rot: -22, splashDx: -10 },
  { id: 1, startLeft: "106%", midLeft: "68%", endLeft: "49%", startTop: "-16%", midTop: "4%", impactTop: "24.2%", submergeTop: "32%", delay: 0.85, rot: 20, splashDx: 10 },
  { id: 2, startLeft: "6%", midLeft: "26%", endLeft: "41%", startTop: "-20%", midTop: "3%", impactTop: "24.0%", submergeTop: "32%", delay: 1.7, rot: -10, splashDx: -4 },
  { id: 3, startLeft: "82%", midLeft: "56%", endLeft: "45%", startTop: "-12%", midTop: "6%", impactTop: "24.4%", submergeTop: "32%", delay: 2.55, rot: 14, splashDx: 4 },
];

const KARADUT_DROPS: JarDropSpec[] = [
  { id: 0, startLeft: "-24%", midLeft: "22%", endLeft: "44%", startTop: "-26%", midTop: "-7%", impactTop: "5.8%", submergeTop: "14%", delay: 0, rot: -20, splashDx: -16 },
  { id: 1, startLeft: "112%", midLeft: "82%", endLeft: "64%", startTop: "-28%", midTop: "-8%", impactTop: "6.6%", submergeTop: "14.5%", delay: 0.85, rot: 24, splashDx: 14 },
  { id: 2, startLeft: "12%", midLeft: "38%", endLeft: "52%", startTop: "-30%", midTop: "-9%", impactTop: "6.2%", submergeTop: "14%", delay: 1.7, rot: -8, splashDx: -5 },
  { id: 3, startLeft: "94%", midLeft: "68%", endLeft: "58%", startTop: "-22%", midTop: "-6%", impactTop: "6.5%", submergeTop: "14.2%", delay: 2.55, rot: 16, splashDx: 7 },
];

interface CloudDriftConfig {
  x: number[];
  y: number[];
  rotate: number[];
  duration: number;
  delay?: number;
}

interface CloudDriftPropProps {
  src: string;
  className: string;
  sizes: string;
  shadow: string;
  drift: CloudDriftConfig;
  cursorFactorX: number;
  cursorFactorY: number;
  cursorRotateFactor?: number;
  smoothX: MotionValue<number>;
  smoothY: MotionValue<number>;
}

/**
 * Renders a surrounding scene prop with wide cloud-like organic orbital drift
 * and smooth spring-coupled cursor tracking & magnetic hover lift.
 */
function CloudDriftProp({
  src,
  className,
  sizes,
  shadow,
  drift,
  cursorFactorX,
  cursorFactorY,
  cursorRotateFactor = 0.08,
  smoothX,
  smoothY,
}: CloudDriftPropProps) {
  const trackX = useTransform(smoothX, (v) => v * cursorFactorX);
  const trackY = useTransform(smoothY, (v) => v * cursorFactorY);
  const trackRotate = useTransform(smoothX, (v) => v * cursorRotateFactor);

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: trackX, y: trackY, rotate: trackRotate, filter: shadow }}
      whileHover={{ scale: 1.15, transition: { type: "spring", stiffness: 260, damping: 18 } }}
      className={`${className} pointer-events-auto cursor-default select-none`}
    >
      <motion.div
        animate={{
          x: drift.x,
          y: drift.y,
          rotate: drift.rotate,
        }}
        transition={{
          duration: drift.duration,
          delay: drift.delay ?? 0,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="relative w-full h-full"
      >
        <Image src={src} alt="" fill quality={92} sizes={sizes} className="object-contain" />
      </motion.div>
    </motion.div>
  );
}

interface JarDropAndSplashProps {
  variant: "gun-pekmezi" | "karadut";
}

const SPLASH_DROPLETS = [
  { id: 0, peakX: -28, peakY: -34, endX: -38, endY: 6, size: 7 },
  { id: 1, peakX: -14, peakY: -46, endX: -18, endY: 4, size: 6 },
  { id: 2, peakX: 2, peakY: -50, endX: 4, endY: 5, size: 8 },
  { id: 3, peakX: 18, peakY: -42, endX: 24, endY: 5, size: 6 },
  { id: 4, peakX: 32, peakY: -30, endX: 40, endY: 7, size: 7 },
];

/**
 * Renders berry drops clipped accurately behind the tilted glass lip so fruits
 * plunge inside the jar mouth, triggering synchronized liquid crown splashes & droplets.
 */
function JarDropAndSplash({ variant }: JarDropAndSplashProps) {
  const isKaradut = variant === "karadut";
  const drops = isKaradut ? KARADUT_DROPS : PEKMEZ_DROPS;
  const berrySrc = isKaradut ? "/cutouts/prop-karadut-single.webp" : "/cutouts/prop-dut-single.webp";

  // Clip below the front curved glass rim so drops submerge cleanly inside the jar opening
  const rimClipPath = isKaradut
    ? "polygon(-140% -160%, 240% -160%, 240% 8.1%, 86% 8.2%, 55% 7.8%, 22% 5.9%, -140% 5.9%)"
    : "polygon(-140% -160%, 240% -160%, 240% 24.9%, 81% 25.0%, 46% 25.3%, 11% 24.4%, -140% 24.4%)";

  const mouthTop = isKaradut ? "6.2%" : "24.2%";
  const mouthLeft = isKaradut ? "55%" : "44%";
  const primaryColor = isKaradut ? "#A81B45" : "#D6821E";
  const brightColor = isKaradut ? "#E64978" : "#F5B84B";
  const deepColor = isKaradut ? "#52091E" : "#7D420A";

  return (
    <>
      {/* Inside-Jar Berry Drop Layer (clipped right along front jar rim ellipse) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none z-20"
        style={{ clipPath: rimClipPath }}
      >
        {drops.map((drop) => (
          <motion.div
            key={`${variant}-drop-${drop.id}`}
            initial={{ left: drop.startLeft, top: drop.startTop, opacity: 0, scale: 0.9, rotate: drop.rot }}
            animate={{
              left: [drop.startLeft, drop.midLeft, drop.endLeft, drop.endLeft],
              top: [drop.startTop, drop.midTop, drop.impactTop, drop.submergeTop],
              scale: [0.88, 1.0, 0.78, 0.56],
              opacity: [0, 1, 1, 0],
              rotate: [drop.rot, drop.rot + 14, drop.rot + 28, drop.rot + 42],
            }}
            transition={{
              duration: 3.2,
              times: [0, 0.25, 0.67, 1],
              delay: drop.delay,
              repeat: Infinity,
              repeatDelay: 0.2,
              ease: [0.45, 0, 0.65, 1],
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-[11%] aspect-[3/5]"
            style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.26))" }}
          >
            <Image src={berrySrc} alt="" fill quality={92} sizes="64px" className="object-contain" />
          </motion.div>
        ))}
      </div>

      {/* Synchronized Liquid Splash Crown, Ripple & Flying Droplets At Jar Mouth */}
      <div
        aria-hidden="true"
        className="absolute pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2"
        style={{ top: mouthTop, left: mouthLeft, width: "62%", height: "20%" }}
      >
        {/* Ambient Mouth Shimmer */}
        <motion.div
          animate={{ scale: [0.88, 1.18, 0.88], opacity: [0.22, 0.52, 0.22] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-x-[14%] bottom-[12%] h-[32%] rounded-full blur-md"
          style={{
            background: `radial-gradient(ellipse at center, ${brightColor}88 0%, ${primaryColor}44 55%, transparent 78%)`,
          }}
        />

        {drops.map((drop) => (
          <div
            key={`${variant}-splash-${drop.id}`}
            className="absolute inset-0 flex items-end justify-center"
            style={{ transform: `translateX(${drop.splashDx}%)` }}
          >
            {/* Expanding Oval Surface Ripple Inside Mouth */}
            <motion.div
              animate={{
                scaleX: [0.25, 0.25, 0.95, 1.38, 1.55, 1.55],
                scaleY: [0.4, 0.4, 1.0, 1.18, 1.25, 1.25],
                opacity: [0, 0, 0.92, 0.58, 0, 0],
              }}
              transition={{
                duration: 3.2,
                times: [0, 0.62, 0.68, 0.80, 0.94, 1],
                delay: drop.delay,
                repeat: Infinity,
                repeatDelay: 0.2,
                ease: "easeOut",
              }}
              className="absolute bottom-[10%] w-[64%] h-[28%] rounded-full border-2"
              style={{
                borderColor: brightColor,
                background: `radial-gradient(ellipse at center, ${brightColor}55 0%, ${primaryColor}33 55%, transparent 80%)`,
              }}
            />

            {/* Liquid Splash Crown Arc SVG */}
            <motion.svg
              viewBox="0 0 120 64"
              className="w-[74%] h-auto origin-bottom overflow-visible mb-[10%]"
              animate={{
                scaleY: [0, 0, 1.16, 0.88, 0.2, 0],
                scaleX: [0.6, 0.6, 1.04, 1.14, 1.18, 1.18],
                opacity: [0, 0, 0.96, 0.78, 0, 0],
              }}
              transition={{
                duration: 3.2,
                times: [0, 0.62, 0.69, 0.81, 0.93, 1],
                delay: drop.delay,
                repeat: Infinity,
                repeatDelay: 0.2,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <defs>
                <linearGradient id={`splashGrad-${variant}-${drop.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={brightColor} />
                  <stop offset="55%" stopColor={primaryColor} />
                  <stop offset="100%" stopColor={deepColor} />
                </linearGradient>
              </defs>
              <path
                d="M16 58 C24 44, 18 22, 10 14 C22 20, 32 36, 38 48 C42 32, 40 12, 46 4 C50 18, 52 34, 58 46 C64 32, 68 10, 74 2 C76 18, 76 34, 82 47 C88 34, 98 20, 110 14 C102 24, 96 44, 104 58 Z"
                fill={`url(#splashGrad-${variant}-${drop.id})`}
                opacity="0.92"
              />
              <circle cx="10" cy="11" r="3.4" fill={brightColor} />
              <circle cx="46" cy="3" r="3.2" fill={brightColor} />
              <circle cx="75" cy="2" r="3.6" fill={brightColor} />
              <circle cx="110" cy="12" r="3.2" fill={brightColor} />
            </motion.svg>

            {/* Bursting Flying Liquid Pearls */}
            {SPLASH_DROPLETS.map((d) => (
              <motion.span
                key={`bead-${d.id}`}
                animate={{
                  x: [0, 0, d.peakX, d.endX, d.endX],
                  y: [0, 0, d.peakY, d.endY, d.endY],
                  scale: [0.3, 0.3, 1.08, 0.6, 0],
                  opacity: [0, 0, 1, 0.72, 0],
                }}
                transition={{
                  duration: 3.2,
                  times: [0, 0.63, 0.73, 0.89, 1],
                  delay: drop.delay,
                  repeat: Infinity,
                  repeatDelay: 0.2,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute bottom-[18%] rounded-full"
                style={{
                  width: d.size,
                  height: d.size * 1.25,
                  background: `radial-gradient(circle at 35% 30%, #FFFFFF 0%, ${brightColor} 42%, ${primaryColor} 100%)`,
                  boxShadow: `0 2px 6px ${deepColor}66`,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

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
  const [harvestStageIdx, setHarvestStageIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const smoothX = useSpring(cursorX, { stiffness: 55, damping: 16, mass: 1.05 });
  const smoothY = useSpring(cursorY, { stiffness: 55, damping: 16, mass: 1.05 });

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
      setHarvestStageIdx(0);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, sceneCount, activeIdx]);

  const current = enrichedScenes[activeIdx] || enrichedScenes[0];
  const sceneStages = current.harvestStages;
  const activeStage = sceneStages[harvestStageIdx] || sceneStages[0];

  const cycle = (delta: number) => {
    setActiveIdx((prev) => (prev + delta + sceneCount) % sceneCount);
    setHarvestStageIdx(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    cursorX.set(nx * 100);
    cursorY.set(ny * 80);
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
        cursorX.set(0);
        cursorY.set(0);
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

      {/* Elevated Editorial Coordinate Bar & Quick Navigation Dock */}
      <div className="relative z-30 w-full max-w-[1400px] mx-auto px-4 sm:px-5 md:px-12 pt-3 sm:pt-3.5 xl:pt-4 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div
          className="inline-flex items-center gap-2 self-start rounded-full border backdrop-blur-md px-3.5 py-1.5 text-[10px] sm:text-[11px] font-mono font-semibold tracking-[0.12em] sm:tracking-[0.14em] uppercase shadow-[0_6px_20px_rgba(18,14,10,0.06)] max-w-full"
          style={{
            backgroundColor: current.isDark ? "rgba(255,255,255,0.08)" : "rgba(255,252,246,0.74)",
            borderColor: current.isDark ? "rgba(244,239,226,0.22)" : "rgba(33,25,18,0.16)",
            color: current.inkHex,
          }}
        >
          <Compass
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }}
            aria-hidden="true"
          />
          <span className="truncate">2014 · İSPİR / ERZURUM · 2200M YAYLA HASADI</span>
        </div>

        <nav
          aria-label="Ana bölüm başlıkları"
          className="flex items-center gap-1 sm:gap-1.5 self-start md:self-auto rounded-full border backdrop-blur-md p-1 shadow-[0_8px_24px_rgba(18,14,10,0.08)] overflow-x-auto max-w-full"
          style={{
            backgroundColor: current.isDark ? "rgba(255,255,255,0.08)" : "rgba(255,252,246,0.74)",
            borderColor: current.isDark ? "rgba(244,239,226,0.24)" : "rgba(33,25,18,0.16)",
          }}
        >
          {HERO_NAV_LINKS.map(({ href, label, Icon }) => (
            <a
              key={href}
              href={href}
              className={`group inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-sans font-semibold tracking-[0.07em] uppercase transition-all duration-200 ${
                current.isDark ? "hover:bg-white/14" : "hover:bg-white/85 hover:shadow-xs"
              }`}
              style={{ color: current.inkHex }}
            >
              <Icon
                className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110"
                style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }}
                aria-hidden="true"
              />
              <span>{label}</span>
            </a>
          ))}
        </nav>
      </div>

      {/* Center Stage: Zero-Overlap 3-Column Architecture on XL (Left Specs | Center Showcase | Right Harvest Journal) */}
      <div className="relative flex-1 min-h-[235px] sm:min-h-[310px] lg:min-h-[330px] xl:min-h-[430px] w-full max-w-[1400px] mx-auto px-4 md:px-10 xl:px-12 grid grid-cols-1 xl:grid-cols-[282px_minmax(0,1fr)_316px] items-center gap-3 xl:gap-5 py-1 xl:py-3 z-20">
        {/* LEFT RAIL: Menşei & Kanıt Künyesi (Brand Book Chapter 17 Proof Layer) */}
        <div
          className="hidden xl:block rounded-2xl p-5 border border-t-2 backdrop-blur-md shadow-[0_12px_32px_rgba(20,16,12,0.06)]"
          style={{
            backgroundColor: current.glassBg,
            borderColor: current.glassBorder,
            borderTopColor: current.floodHex,
          }}
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b" style={{ borderColor: current.isDark ? "rgba(244,239,226,0.12)" : "rgba(33,25,18,0.09)" }}>
            <p className="text-[11px] font-sans font-bold uppercase tracking-[0.14em]" style={{ color: current.inkHex }}>
              MENŞEİ & KANIT
            </p>
            {current.product?.stock > 0 && (
              <span
                className="text-[10px] font-sans font-semibold tracking-wide px-2.5 py-0.5 rounded-full shrink-0"
                style={{
                  backgroundColor: current.isDark ? "rgba(197,139,50,0.20)" : "rgba(122,29,53,0.09)",
                  color: current.isDark ? "#E5BA6D" : current.floodHex,
                }}
              >
                Yeni Hasat
              </span>
            )}
          </div>
          <div className="space-y-2.5">
            {current.specs.map((sp, idx) => (
              <div
                key={`${current.key}-${sp.label}-${idx}`}
                className="flex items-baseline justify-between gap-3 pb-2 border-b last:border-b-0 last:pb-0"
                style={{ borderColor: current.isDark ? "rgba(244,239,226,0.10)" : "rgba(33,25,18,0.08)" }}
              >
                <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.09em] shrink-0" style={{ color: current.mutedHex }}>
                  {sp.label}
                </span>
                <span className="font-sans text-[13px] font-bold text-right leading-snug" style={{ color: current.inkHex }} title={sp.value}>
                  {sp.value}
                </span>
              </div>
            ))}
          </div>
          <div
            className="mt-3.5 pt-2.5 border-t flex items-center gap-1.5 text-[11px] font-sans font-medium"
            style={{
              borderColor: current.isDark ? "rgba(244,239,226,0.10)" : "rgba(33,25,18,0.08)",
              color: current.mutedHex,
            }}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }} aria-hidden="true" />
            <span className="truncate">TKDK & AB Standartları · TR-25-K-006126</span>
          </div>
        </div>

        {/* CENTER CELL: Wordmark + Orbital Arc + Cloud Floating Props + Enlarged HD Cutout */}
        <div className="relative flex items-center justify-center min-h-[235px] sm:min-h-[310px] lg:min-h-[330px] xl:min-h-[430px]">
          {/* Giant Display Wordmark ENTERS FIRST cleanly before product rises */}
          <div className="absolute inset-0 flex items-center justify-center -translate-y-7 sm:-translate-y-12 lg:-translate-y-11 xl:-translate-y-16 pointer-events-none z-10 overflow-hidden px-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={`wordmark-${current.key}`}
                initial={{ opacity: 0, y: 16, scale: 0.92 }}
                animate={{ opacity: 0.96, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 1.04 }}
                transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden="true"
                className="select-none font-sans font-black uppercase tracking-[-0.045em] leading-[0.88] text-center whitespace-nowrap"
                style={{
                  fontSize: "clamp(2.85rem, 11vw, 9.2rem)",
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
            <svg viewBox="0 0 540 540" className="w-[375px] h-[375px] xl:w-[495px] xl:h-[495px] opacity-80">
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
              {sceneStages.map((st, idx) => {
                const rad = ((STAGE_ARC_ANGLES[idx] ?? -90) * Math.PI) / 180;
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

          {/* SURROUNDING CLOUD PROPS (Unrestricted Wide Drift + Smooth Cursor Coordination) */}
          {(isPekmezDrop || isKaradutDrop) && (
            <>
              <CloudDriftProp
                src={isKaradutDrop ? "/cutouts/prop-karadut-pair.webp" : "/cutouts/prop-mulberries.webp"}
                className="absolute top-[4%] left-[2%] sm:top-[2%] sm:left-[6%] xl:left-[4%] w-16 sm:w-24 md:w-32 aspect-[4/3] z-20"
                sizes="160px"
                shadow="drop-shadow(0 18px 24px rgba(0,0,0,0.20))"
                drift={{
                  x: [0, 34, 18, -28, -14, 0],
                  y: [0, -24, 16, 22, -18, 0],
                  rotate: [-12, -2, 8, -6, -16, -12],
                  duration: 10.5,
                }}
                cursorFactorX={0.62}
                cursorFactorY={0.55}
                cursorRotateFactor={0.09}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src={isKaradutDrop ? "/cutouts/prop-karadut-single.webp" : "/cutouts/prop-dut-single.webp"}
                className="hidden sm:block absolute top-[8%] right-[4%] md:right-[8%] xl:right-[5%] w-11 md:w-16 aspect-[3/5] z-20"
                sizes="88px"
                shadow="drop-shadow(0 16px 22px rgba(0,0,0,0.20))"
                drift={{
                  x: [0, -26, -42, 12, 24, 0],
                  y: [0, 22, -14, -28, 12, 0],
                  rotate: [10, 22, 6, -8, 16, 10],
                  duration: 9.4,
                  delay: 0.4,
                }}
                cursorFactorX={-0.78}
                cursorFactorY={0.65}
                cursorRotateFactor={-0.11}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src={isKaradutDrop ? "/cutouts/prop-karadut-single.webp" : "/cutouts/prop-walnuts.webp"}
                className="absolute bottom-[6%] right-[4%] lg:bottom-[8%] lg:right-[8%] xl:right-[6%] w-14 sm:w-20 md:w-28 aspect-square z-20"
                sizes="140px"
                shadow="drop-shadow(0 18px 24px rgba(0,0,0,0.22))"
                drift={{
                  x: [0, -32, 16, 36, -12, 0],
                  y: [0, -22, -32, 14, 24, 0],
                  rotate: [14, 26, 8, -4, 18, 14],
                  duration: 11.2,
                  delay: 0.8,
                }}
                cursorFactorX={0.74}
                cursorFactorY={0.70}
                cursorRotateFactor={0.1}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src={isKaradutDrop ? "/cutouts/prop-karadut-single.webp" : "/cutouts/prop-dut-single.webp"}
                className="hidden md:block absolute bottom-[12%] left-[6%] lg:left-[10%] w-12 md:w-14 aspect-[3/5] z-20"
                sizes="72px"
                shadow="drop-shadow(0 14px 20px rgba(0,0,0,0.20))"
                drift={{
                  x: [0, 28, 42, -16, -26, 0],
                  y: [0, -18, 22, 26, -10, 0],
                  rotate: [-16, -4, -22, 8, -12, -16],
                  duration: 10.2,
                  delay: 1.1,
                }}
                cursorFactorX={-0.66}
                cursorFactorY={-0.58}
                cursorRotateFactor={-0.08}
                smoothX={smoothX}
                smoothY={smoothY}
              />
            </>
          )}

          {isKomeScene && (
            <>
              <CloudDriftProp
                src="/cutouts/prop-kome-coin.webp"
                className="absolute top-[2%] left-[2%] sm:top-[2%] sm:left-[7%] xl:left-[5%] w-16 sm:w-24 md:w-28 aspect-square z-30"
                sizes="140px"
                shadow="drop-shadow(0 20px 26px rgba(0,0,0,0.26))"
                drift={{
                  x: [0, 38, 18, -32, -12, 0],
                  y: [0, -24, 18, 24, -14, 0],
                  rotate: [-16, 4, -8, 14, -22, -16],
                  duration: 9.8,
                }}
                cursorFactorX={0.78}
                cursorFactorY={0.62}
                cursorRotateFactor={0.12}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src="/cutouts/prop-kome-slices.webp"
                className="absolute top-[2%] right-[2%] sm:top-[4%] sm:right-[5%] xl:right-[3%] w-24 sm:w-32 md:w-44 aspect-[16/10] z-30"
                sizes="200px"
                shadow="drop-shadow(0 22px 28px rgba(0,0,0,0.24))"
                drift={{
                  x: [0, -34, -16, 30, 12, 0],
                  y: [0, 22, -20, -14, 24, 0],
                  rotate: [8, 20, 4, -10, 14, 8],
                  duration: 11.4,
                  delay: 0.4,
                }}
                cursorFactorX={-0.72}
                cursorFactorY={0.68}
                cursorRotateFactor={-0.1}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src="/cutouts/prop-kome-coin.webp"
                className="absolute bottom-[2%] right-[4%] md:bottom-[6%] md:right-[10%] xl:right-[8%] w-14 sm:w-20 md:w-24 aspect-square z-30"
                sizes="120px"
                shadow="drop-shadow(0 16px 22px rgba(0,0,0,0.26))"
                drift={{
                  x: [0, -28, 22, 34, -14, 0],
                  y: [0, -26, -12, 18, 24, 0],
                  rotate: [22, 38, 12, -4, 28, 22],
                  duration: 10.6,
                  delay: 0.7,
                }}
                cursorFactorX={0.68}
                cursorFactorY={-0.64}
                cursorRotateFactor={0.11}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src="/cutouts/prop-walnuts.webp"
                className="absolute bottom-[4%] left-[4%] lg:bottom-[8%] lg:left-[10%] w-14 sm:w-20 md:w-28 aspect-[4/3] z-20"
                sizes="140px"
                shadow="drop-shadow(0 16px 22px rgba(0,0,0,0.22))"
                drift={{
                  x: [0, 32, -16, -28, 18, 0],
                  y: [0, 20, 30, -16, -22, 0],
                  rotate: [-14, -2, 12, -8, -20, -14],
                  duration: 12.0,
                  delay: 1.0,
                }}
                cursorFactorX={-0.62}
                cursorFactorY={-0.58}
                cursorRotateFactor={-0.09}
                smoothX={smoothX}
                smoothY={smoothY}
              />
            </>
          )}

          {current.key === "tahin-uyum" && (
            <>
              <CloudDriftProp
                src="/cutouts/prop-mulberries.webp"
                className="hidden sm:block absolute top-[6%] left-[8%] w-20 sm:w-28 md:w-32 aspect-[4/3] z-20"
                sizes="150px"
                shadow="drop-shadow(0 18px 24px rgba(0,0,0,0.35))"
                drift={{
                  x: [0, 36, 14, -30, -16, 0],
                  y: [0, -24, 18, 22, -18, 0],
                  rotate: [-10, 4, 12, -6, -16, -10],
                  duration: 10.8,
                }}
                cursorFactorX={0.72}
                cursorFactorY={0.62}
                cursorRotateFactor={0.09}
                smoothX={smoothX}
                smoothY={smoothY}
              />
              <CloudDriftProp
                src="/cutouts/prop-walnuts.webp"
                className="hidden sm:block absolute bottom-[8%] right-[8%] w-20 sm:w-26 md:w-30 aspect-[4/3] z-20"
                sizes="140px"
                shadow="drop-shadow(0 18px 24px rgba(0,0,0,0.38))"
                drift={{
                  x: [0, -34, -12, 28, 16, 0],
                  y: [0, 22, -20, -16, 24, 0],
                  rotate: [14, 24, 6, -8, 18, 14],
                  duration: 11.5,
                  delay: 0.6,
                }}
                cursorFactorX={-0.68}
                cursorFactorY={-0.6}
                cursorRotateFactor={-0.09}
                smoothX={smoothX}
                smoothY={smoothY}
              />
            </>
          )}

          {/* Enlarged HD Floating Hero Cutout (Enters after Wordmark beat so background title reads cleanly) */}
          <div className="relative z-20 translate-y-3 sm:translate-y-5 xl:translate-y-7 flex items-center justify-center pointer-events-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={`cutout-${current.key}`}
                initial={{ opacity: 0, y: 40, scale: 0.88 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -22, scale: 0.93 }}
                transition={{ duration: 0.72, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className={`relative ${current.cutoutAspectClass}`}
              >
                <motion.div
                  animate={{ y: [0, -9, 0] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
                  className="relative w-full h-full"
                  style={{ filter: "drop-shadow(0 28px 36px rgba(0,0,0,0.32))" }}
                >
                  <Image
                    src={current.cutoutSrc}
                    alt={current.product?.name || `${current.titleTop} ${current.titleBottom}`}
                    fill
                    priority
                    quality={95}
                    sizes="(max-width: 768px) 340px, 760px"
                    className="object-contain"
                  />
                  {(isPekmezDrop || isKaradutDrop) && (
                    <JarDropAndSplash variant={isKaradutDrop ? "karadut" : "gun-pekmezi"} />
                  )}
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT RAIL: Zanaat & Hasat Günlüğü (Per-Scene Truth Funnel) */}
        <div
          className="hidden xl:block rounded-2xl p-5 border border-t-2 backdrop-blur-md shadow-[0_12px_32px_rgba(20,16,12,0.06)]"
          style={{
            backgroundColor: current.glassBg,
            borderColor: current.glassBorder,
            borderTopColor: current.floodHex,
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-sans font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5" style={{ color: current.inkHex }}>
              <Sun className="w-3.5 h-3.5" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }} aria-hidden="true" />
              ZANAAT GÜNLÜĞÜ
            </span>
            <span className="text-[11px] font-sans font-bold tabular-nums" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }}>
              0{harvestStageIdx + 1} / 03
            </span>
          </div>

          {/* Authentic Scene Ingredient / Production Photo (Talled crop for natural framing + crisp legibility) */}
          <div className="relative h-28 w-full rounded-xl overflow-hidden mb-3.5 border group" style={{ borderColor: current.glassBorder }}>
            <Image
              src={current.storyImgSrc}
              alt={current.storyImgCaption}
              fill
              quality={90}
              sizes="296px"
              className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <span className="absolute left-3 bottom-2.5 right-3 text-[11px] font-sans font-semibold tracking-wide text-white flex items-center gap-1.5 truncate">
              <Sparkles className="w-3 h-3 shrink-0 text-amber-300" aria-hidden="true" />
              <span className="truncate">{current.storyImgCaption}</span>
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${current.key}-stage-${activeStage.id}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="min-h-[82px]"
            >
              <p className="font-display font-semibold text-base leading-snug" style={{ color: current.inkHex }}>
                {activeStage.title}
              </p>
              <p className="font-sans text-[13px] leading-relaxed mt-1.5" style={{ color: current.mutedHex }}>
                {activeStage.detail}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="grid grid-cols-3 gap-1.5 mt-3.5">
            {sceneStages.map((st, idx) => {
              const act = idx === harvestStageIdx;
              return (
                <button
                  key={`${current.key}-${st.id}`}
                  type="button"
                  onClick={() => setHarvestStageIdx(idx)}
                  className="px-2 py-1.5 rounded-lg text-[11px] font-sans font-semibold border transition-all cursor-pointer truncate"
                  style={
                    act
                      ? { backgroundColor: current.ctaBgHex, color: current.ctaTextHex, borderColor: current.ctaBgHex }
                      : {
                          backgroundColor: "transparent",
                          color: current.inkHex,
                          borderColor: current.isDark ? "rgba(244,239,226,0.22)" : "rgba(33,25,18,0.18)",
                        }
                  }
                >
                  {st.shortTab}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Asymmetrical Editorial Funnel Card (Brand Book Chapter 17 & 21 Compliant) */}
      <div className="relative z-30 w-full max-w-[1400px] mx-auto px-4 sm:px-5 md:px-10 xl:px-12 pb-28 sm:pb-6 lg:pb-4 xl:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 xl:gap-5 items-end">
        <div
          className="order-2 lg:order-1 lg:col-span-6 xl:col-span-6 rounded-2xl p-4 sm:p-6 border border-t-2 backdrop-blur-md space-y-2.5 shadow-[0_14px_34px_rgba(20,16,12,0.08)]"
          style={{
            backgroundColor: current.glassBg,
            borderColor: current.glassBorder,
            borderTopColor: current.floodHex,
          }}
        >
          <p
            className="font-sans text-[11px] font-bold tracking-[0.16em] uppercase"
            style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }}
          >
            {current.eyebrow}
          </p>

          <h1
            className="font-display font-bold tracking-[-0.015em] leading-[1.06]"
            style={{ fontSize: "clamp(1.65rem, 3vw, 2.55rem)", color: current.inkHex }}
          >
            {current.titleTop} {current.titleBottom}
          </h1>

          <p
            className="font-display italic text-[15px] sm:text-[17px] font-medium leading-snug border-l-2 pl-3"
            style={{ color: current.inkHex, borderColor: current.isDark ? "#C58B32" : current.floodHex }}
          >
            “{current.italicTagline}”
          </p>

          <p
            className="font-sans text-[13px] sm:text-[14px] leading-[1.6] max-w-[62ch]"
            style={{ color: current.mutedHex }}
          >
            {current.desc}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {current.chips.map((chip) => (
              <span
                key={chip}
                className="px-3 py-1 rounded-full text-[11px] font-sans font-semibold border"
                style={{
                  backgroundColor: current.isDark ? "rgba(255,255,255,0.05)" : "rgba(33,25,18,0.03)",
                  borderColor: current.isDark ? "rgba(244,239,226,0.28)" : "rgba(33,25,18,0.18)",
                  color: current.inkHex,
                }}
              >
                {chip}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {current.product ? (
              <button
                type="button"
                onClick={() => onQuickAdd(current.product)}
                className="inline-flex items-center gap-2.5 min-h-[42px] px-5 py-2.5 rounded-xl font-sans text-[13px] font-semibold tracking-wide transition-all hover:opacity-92 active:scale-[0.98] cursor-pointer shadow-sm"
                style={{ backgroundColor: current.ctaBgHex, color: current.ctaTextHex }}
              >
                <span>Sepete Ekle</span>
                <span className="opacity-45" aria-hidden="true">·</span>
                <span className="tabular-nums font-bold">{formatPriceLabel(current.product.price)}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <Link
                href={current.href}
                className="inline-flex items-center gap-2.5 min-h-[42px] px-5 py-2.5 rounded-xl font-sans text-[13px] font-semibold tracking-wide transition-all hover:opacity-92 active:scale-[0.98] cursor-pointer shadow-sm"
                style={{ backgroundColor: current.ctaBgHex, color: current.ctaTextHex }}
              >
                <span>Koleksiyonu Gör</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}

            <Link
              href={current.href}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2.5 rounded-xl font-sans text-[13px] font-semibold border transition-colors hover:opacity-80 cursor-pointer"
              style={{
                borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.24)",
                color: current.inkHex,
              }}
            >
              Ürünü İncele
            </Link>
          </div>

          <p className="font-sans text-[12px] font-medium pt-0.5 flex items-center gap-1.5" style={{ color: current.mutedHex }}>
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }} aria-hidden="true" />
            <span>15:00&apos;e kadar aynı gün özenli kargo · 5.000 ₺ üzeri ücretsiz gönderim</span>
          </p>

          {/* Compact Mobile / Laptop Specs & Story Preview Strip (Visible on < xl) */}
          <div
            className="xl:hidden mt-2 pt-2.5 border-t flex items-center gap-3"
            style={{ borderColor: current.isDark ? "rgba(244,239,226,0.12)" : "rgba(33,25,18,0.10)" }}
          >
            <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border" style={{ borderColor: current.glassBorder }}>
              <Image src={current.storyImgSrc} alt={current.storyImgCaption} fill sizes="48px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="text-[11px] font-sans font-bold truncate" style={{ color: current.inkHex }}>
                {current.specs.slice(0, 2).map((s) => s.value).join(" · ")}
              </p>
              <p className="text-[11px] font-sans truncate" style={{ color: current.mutedHex }}>
                {current.storyImgCaption} · {activeStage.title}
              </p>
            </div>
          </div>

          {/* Compact Harvest Switcher for Laptops < xl & Mobile (36px touch target) */}
          <div className="xl:hidden pt-1 flex flex-wrap items-center gap-1.5">
            {sceneStages.map((st, idx) => {
              const act = idx === harvestStageIdx;
              return (
                <button
                  key={`${current.key}-mob-${st.id}`}
                  type="button"
                  onClick={() => setHarvestStageIdx(idx)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg text-[11px] font-sans font-semibold border transition-colors cursor-pointer"
                  style={
                    act
                      ? { backgroundColor: current.ctaBgHex, color: current.ctaTextHex, borderColor: current.ctaBgHex }
                      : {
                          backgroundColor: "transparent",
                          color: current.inkHex,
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
        <div className="order-1 lg:order-2 lg:col-span-6 xl:col-span-6 flex flex-col items-start lg:items-end justify-end gap-2 sm:gap-3 xl:gap-3.5 lg:pr-24">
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
                  onClick={() => {
                    setActiveIdx(idx);
                    setHarvestStageIdx(0);
                  }}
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
