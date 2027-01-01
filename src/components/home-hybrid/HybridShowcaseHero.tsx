"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Film,
  Gift,
  Layers,
  Maximize2,
  Pause,
  Play,
  ShieldCheck,
  Sun,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { MulberryHarvestSprigIcon } from "@/components/ui/PekefeArtisanIcons";
import { slugifyTr } from "@/lib/category-utils";
import { getNormalizedVariantLabel, normalizeWeightLabel, parseWeightGrams } from "@/lib/weight-utils";
import { parseNumericPrice } from "@/utils/productsStorage";
import {
  DEFAULT_SHOWCASE_SCENES,
  type ShowcaseMediaItem,
  type ShowcasePropItem,
  type ShowcaseScene,
} from "@/lib/showcase-scenes";

type FlavorScene = ShowcaseScene;

const AUTOPLAY_INTERVAL_MS = 9500;
const DEFAULT_CUTOUT_ASPECT_CLASS =
  "w-[215px] h-[200px] sm:w-[320px] sm:h-[300px] xl:w-[360px] xl:h-[340px] 2xl:w-[400px] 2xl:h-[375px]";

const HERO_NAV_LINKS = [
  { href: "#koleksiyon", label: "Koleksiyon", Icon: Layers },
  { href: "#kutu-olustur", label: "Seçki Kutusu", Icon: Gift },
  { href: "#zanaat", label: "Zanaat", Icon: Sun },
  { href: "#hikaye", label: "Hikâyemiz", Icon: BookOpen },
] as const;

const STAGE_ARC_ANGLES = [-130, -90, -50];

function formatCompactIngredient(raw: string): string {
  const clean = String(raw || "").trim();
  if (!clean) return "";
  if (clean.length <= 28) return clean;
  return `${clean.slice(0, 26).trim()}…`;
}

function deriveProductSpecs(scene: FlavorScene, product: any | null): { label: string; value: string }[] {
  const baseSpecs = Array.isArray(scene.fallbackSpecs) ? scene.fallbackSpecs.filter(Boolean) : [];
  if (!product || scene.key === "sade-yag" || scene.key === "kuru-kaymak") {
    return baseSpecs;
  }

  const attrs = product.attributes && typeof product.attributes === "object" ? product.attributes : {};
  const specs: { label: string; value: string }[] = [];

  if (attrs.specsMaterial) {
    specs.push({ label: "Menşei", value: String(attrs.specsMaterial) });
  } else if (baseSpecs[0]) {
    specs.push(baseSpecs[0]);
  }

  if (scene.key !== "karadut" && attrs.altitude) {
    specs.push({ label: "Rakım", value: String(attrs.altitude) });
  } else if (attrs.harvestSeason) {
    specs.push({ label: "Sezon", value: String(attrs.harvestSeason) });
  } else if (attrs.specsBellows) {
    specs.push({ label: "Yöntem", value: formatCompactIngredient(String(attrs.specsBellows)) });
  } else if (baseSpecs[1]) {
    specs.push(baseSpecs[1]);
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
  } else if (baseSpecs[2]) {
    specs.push(baseSpecs[2]);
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
  } else if (baseSpecs[3]) {
    specs.push(baseSpecs[3]);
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
}

const PEKMEZ_DROPS: JarDropSpec[] = [
  { id: 0, startLeft: "18%", midLeft: "34%", endLeft: "41%", startTop: "-8%", midTop: "10%", impactTop: "27.2%", submergeTop: "33%", delay: 0, rot: -16 },
  { id: 1, startLeft: "76%", midLeft: "62%", endLeft: "54%", startTop: "-10%", midTop: "9%", impactTop: "27.5%", submergeTop: "33.2%", delay: 0.9, rot: 18 },
  { id: 2, startLeft: "36%", midLeft: "42%", endLeft: "46%", startTop: "-12%", midTop: "8%", impactTop: "27.4%", submergeTop: "33%", delay: 1.8, rot: -8 },
  { id: 3, startLeft: "60%", midLeft: "54%", endLeft: "50%", startTop: "-7%", midTop: "11%", impactTop: "27.6%", submergeTop: "33.4%", delay: 2.7, rot: 12 },
];

const KARADUT_DROPS: JarDropSpec[] = [
  { id: 0, startLeft: "26%", midLeft: "40%", endLeft: "47%", startTop: "-14%", midTop: "1%", impactTop: "13.8%", submergeTop: "19%", delay: 0, rot: -14 },
  { id: 1, startLeft: "82%", midLeft: "70%", endLeft: "63%", startTop: "-16%", midTop: "2%", impactTop: "14.4%", submergeTop: "19.5%", delay: 0.9, rot: 18 },
  { id: 2, startLeft: "44%", midLeft: "50%", endLeft: "54%", startTop: "-18%", midTop: "0%", impactTop: "14.0%", submergeTop: "19.2%", delay: 1.8, rot: -6 },
  { id: 3, startLeft: "68%", midLeft: "62%", endLeft: "59%", startTop: "-12%", midTop: "3%", impactTop: "14.2%", submergeTop: "19.4%", delay: 2.7, rot: 12 },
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
        <Image src={src} alt="" fill priority quality={92} sizes={sizes} className="object-contain" />
      </motion.div>
    </motion.div>
  );
}

/**
 * Renders whole fresh mulberries gently descending inside behind the glass rim
 * without synthetic vector splash overlays.
 */
function JarBerryDrops({ variant }: { variant: "gun-pekmezi" | "karadut" }) {
  const isKaradut = variant === "karadut";
  const drops = isKaradut ? KARADUT_DROPS : PEKMEZ_DROPS;
  const berrySrc = isKaradut ? "/cutouts/prop-karadut-single.webp" : "/cutouts/prop-dut-single.webp";

  // Clip right along the liquid surface inside the glass neck so whole mulberries enter through the rim and submerge cleanly
  const liquidClipPath = isKaradut
    ? "polygon(-140% -160%, 240% -160%, 240% 15.6%, 92% 15.6%, 55% 14.8%, 19% 13.8%, -140% 13.8%)"
    : "polygon(-140% -160%, 240% -160%, 240% 28.6%, 84% 28.6%, 47% 28.4%, 10% 27.6%, -140% 27.6%)";

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-20"
      style={{ clipPath: liquidClipPath }}
    >
      {drops.map((drop) => (
        <motion.div
          key={`${variant}-drop-${drop.id}`}
          initial={{ left: drop.startLeft, top: drop.startTop, opacity: 0, scale: 0.96, rotate: drop.rot }}
          animate={{
            left: [drop.startLeft, drop.midLeft, drop.endLeft, drop.endLeft],
            top: [drop.startTop, drop.midTop, drop.impactTop, drop.submergeTop],
            scale: [0.96, 1.0, 0.88, 0.72],
            opacity: [0, 1, 1, 0],
            rotate: [drop.rot, drop.rot + 10, drop.rot + 20, drop.rot + 28],
          }}
          transition={{
            duration: 3.2,
            times: [0, 0.22, 0.72, 1],
            delay: drop.delay,
            repeat: Infinity,
            repeatDelay: 0.25,
            ease: [0.42, 0, 0.65, 1],
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-[15%] aspect-[2/3]"
          style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.24))" }}
        >
          <Image src={berrySrc} alt="" fill priority quality={92} sizes="72px" className="object-contain" />
        </motion.div>
      ))}
    </div>
  );
}

const BEAN_DROPS: JarDropSpec[] = [
  { id: 0, startLeft: "28%", midLeft: "38%", endLeft: "44%", startTop: "-14%", midTop: "4%", impactTop: "23%", submergeTop: "29%", delay: 0, rot: -18 },
  { id: 1, startLeft: "68%", midLeft: "58%", endLeft: "53%", startTop: "-16%", midTop: "3%", impactTop: "22%", submergeTop: "28%", delay: 0.95, rot: 22 },
  { id: 2, startLeft: "46%", midLeft: "49%", endLeft: "50%", startTop: "-18%", midTop: "2%", impactTop: "24%", submergeTop: "30%", delay: 1.9, rot: -10 },
];

const PROP_SLOT_LAYOUTS: Record<
  ShowcasePropItem["position"],
  {
    className: string;
    sizes: string;
    drift: CloudDriftConfig;
    cursorFactorX: number;
    cursorFactorY: number;
    cursorRotateFactor: number;
  }
> = {
  "top-left": {
    className: "hidden sm:block absolute top-[14%] left-[0%] xl:left-[1%] w-16 sm:w-20 xl:w-22 aspect-square z-30",
    sizes: "96px",
    drift: { x: [0, 14, 6, -12, -6, 0], y: [0, -12, 8, 12, -8, 0], rotate: [-12, -2, 8, -6, -14, -12], duration: 10.2 },
    cursorFactorX: 0.54,
    cursorFactorY: 0.48,
    cursorRotateFactor: 0.08,
  },
  "top-right": {
    className: "absolute top-[8%] right-[0%] sm:right-[1%] w-14 sm:w-20 xl:w-24 aspect-[4/3] z-30",
    sizes: "110px",
    drift: { x: [0, -16, -8, 14, 6, 0], y: [0, 12, -10, -12, 8, 0], rotate: [8, 18, 4, -8, 12, 8], duration: 11.0, delay: 0.4 },
    cursorFactorX: -0.56,
    cursorFactorY: 0.50,
    cursorRotateFactor: -0.09,
  },
  "bottom-left": {
    className: "hidden sm:block absolute bottom-[4%] left-[1%] xl:left-[2%] w-14 sm:w-20 xl:w-22 aspect-square z-30",
    sizes: "96px",
    drift: { x: [0, 14, -8, -14, 8, 0], y: [0, -12, -6, 10, -10, 0], rotate: [-10, 4, -6, 10, -14, -10], duration: 9.8, delay: 0.6 },
    cursorFactorX: -0.52,
    cursorFactorY: -0.48,
    cursorRotateFactor: -0.08,
  },
  "bottom-right": {
    className: "absolute bottom-[4%] right-[1%] xl:right-[2%] w-14 sm:w-20 xl:w-22 aspect-square z-30",
    sizes: "96px",
    drift: { x: [0, -14, 8, 16, -8, 0], y: [0, -12, 6, 10, -8, 0], rotate: [12, 22, 8, -4, 16, 12], duration: 10.6, delay: 0.8 },
    cursorFactorX: 0.56,
    cursorFactorY: -0.50,
    cursorRotateFactor: 0.09,
  },
};

function BowlBeanDrops() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-20"
      style={{ clipPath: "polygon(-120% -140%, 220% -140%, 220% 42%, 85% 44%, 50% 46%, 15% 44%, -120% 42%)" }}
    >
      {BEAN_DROPS.map((drop) => (
        <motion.div
          key={`bean-drop-${drop.id}`}
          initial={{ left: drop.startLeft, top: drop.startTop, opacity: 0, scale: 0.88, rotate: drop.rot }}
          animate={{
            left: [drop.startLeft, drop.midLeft, drop.endLeft, drop.endLeft],
            top: [drop.startTop, drop.midTop, drop.impactTop, drop.submergeTop],
            scale: [0.88, 0.96, 0.84, 0.7],
            opacity: [0, 1, 1, 0],
            rotate: [drop.rot, drop.rot + 14, drop.rot + 26, drop.rot + 34],
          }}
          transition={{
            duration: 3.1,
            times: [0, 0.24, 0.74, 1],
            delay: drop.delay,
            repeat: Infinity,
            repeatDelay: 0.4,
            ease: [0.42, 0, 0.65, 1],
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-[11%] aspect-[4/3]"
          style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.22))" }}
        >
          <Image src="/cutouts/prop-fasulye-single.webp" alt="" fill priority quality={92} sizes="64px" className="object-contain" />
        </motion.div>
      ))}
    </div>
  );
}

function HeroStageVideo({
  src,
  poster,
  objectClass = "w-full h-full object-cover object-[50%_48%]",
}: {
  src: string;
  poster?: string;
  objectClass?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {});
    }
  }, [src]);

  return (
    <video
      ref={videoRef}
      key={`hero-vid-${src}`}
      src={src}
      poster={poster}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      onLoadedData={(e) => {
        const v = e.currentTarget;
        v.muted = true;
        if (v.paused) v.play().catch(() => {});
      }}
      className={objectClass}
    />
  );
}

function getSceneMediaList(scene: ShowcaseScene): ShowcaseMediaItem[] {
  if (Array.isArray(scene.storyMedia) && scene.storyMedia.length > 0) {
    return scene.storyMedia;
  }
  return [
    {
      id: `${scene.key}-default-img`,
      type: "image",
      url: scene.storyImgSrc || "/uploads/ispir-saf-beyaz-dut-toplama.webp",
      caption: scene.storyImgCaption || `${scene.titleTop} ${scene.titleBottom}`,
    },
  ];
}

function formatPriceLabel(rawPrice: unknown): string {
  const s = String(rawPrice ?? "").trim();
  if (!s) return "";
  return s.includes("₺") ? s : `₺${s}`;
}

interface HybridShowcaseHeroProps {
  products: any[];
  initialScenes?: ShowcaseScene[];
  onQuickAdd: (product: any, selectedVariant?: any) => void;
}

export function HybridShowcaseHero({
  products,
  initialScenes,
  onQuickAdd,
}: HybridShowcaseHeroProps) {
  const [liveScenes, setLiveScenes] = useState<ShowcaseScene[]>(() =>
    Array.isArray(initialScenes) && initialScenes.length > 0
      ? initialScenes
      : DEFAULT_SHOWCASE_SCENES
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedVarIdx, setSelectedVarIdx] = useState(0);
  const [harvestStageIdx, setHarvestStageIdx] = useState(0);
  const [storyMediaIdx, setStoryMediaIdx] = useState(0);
  const [lightboxMediaIdx, setLightboxMediaIdx] = useState<number | null>(null);
  const [isStoryVideoMuted, setIsStoryVideoMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const storyVideoRef = useRef<HTMLVideoElement | null>(null);

  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const smoothX = useSpring(cursorX, { stiffness: 55, damping: 16, mass: 1.05 });
  const smoothY = useSpring(cursorY, { stiffness: 55, damping: 16, mass: 1.05 });

  useEffect(() => {
    if (Array.isArray(initialScenes) && initialScenes.length > 0) {
      setLiveScenes(initialScenes);
    }
  }, [initialScenes]);

  useEffect(() => {
    let mounted = true;
    const syncScenes = () => {
      fetch(`/api/showcase-scenes?t=${Date.now()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!mounted || !data?.scenes || !Array.isArray(data.scenes) || data.scenes.length === 0) return;
          setLiveScenes(data.scenes);
        })
        .catch(() => {});
    };

    window.addEventListener("pekefe_showcase_scenes_changed", syncScenes);
    return () => {
      mounted = false;
      window.removeEventListener("pekefe_showcase_scenes_changed", syncScenes);
    };
  }, []);

  const enrichedScenes = useMemo(() => {
    const activeBase = liveScenes.filter((s) => s.active !== false);
    const list = activeBase.length > 0 ? activeBase : DEFAULT_SHOWCASE_SCENES;

    return list.map((scene, idx) => {
      let matched: any = null;
      if (scene.productId) {
        matched = products.find((p) => String(p?.id) === String(scene.productId) || String(p?.sku) === String(scene.productId));
      }
      if (!matched) {
        for (const kw of scene.matchKeywords || []) {
          matched = products.find((p) => {
            const name = String(p?.name || "").toLocaleLowerCase("tr-TR");
            const hasExcl = scene.excludeKeywords?.some((ek) => name.includes(ek));
            return name.includes(kw.toLocaleLowerCase("tr-TR")) && !hasExcl;
          });
          if (matched) break;
        }
      }
      const resolvedProduct = matched || scene.fallbackProduct || null;
      const mediaList = getSceneMediaList(scene);
      return {
        ...scene,
        num: String(idx + 1).padStart(2, "0"),
        cutoutAspectClass: scene.cutoutAspectClass || DEFAULT_CUTOUT_ASPECT_CLASS,
        product: resolvedProduct,
        href: matched
          ? `/urun/${matched.slug || slugifyTr(matched.name) || matched.id}`
          : scene.fallbackHref || "/kategoriler",
        specs: deriveProductSpecs(scene, resolvedProduct),
        mediaList,
      };
    });
  }, [liveScenes, products]);

  const sceneCount = enrichedScenes.length;

  useEffect(() => {
    if (activeIdx >= sceneCount) {
      setActiveIdx(0);
    }
  }, [activeIdx, sceneCount]);

  useEffect(() => {
    if (isPaused || sceneCount <= 1 || lightboxMediaIdx !== null) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % sceneCount);
      setHarvestStageIdx(0);
      setStoryMediaIdx(0);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, sceneCount, lightboxMediaIdx]);

  const current = enrichedScenes[activeIdx] || enrichedScenes[0];
  const prevScene = sceneCount >= 3 ? enrichedScenes[(activeIdx - 1 + sceneCount) % sceneCount] : null;
  const nextScene = sceneCount >= 3 ? enrichedScenes[(activeIdx + 1) % sceneCount] : null;
  const heroVariants = useMemo(() => {
    const raw = Array.isArray(current.product?.variants) ? current.product.variants : [];
    return [...raw]
      .map((v, originalIndex) => {
        const label = getNormalizedVariantLabel(v);
        return { variant: v, label, grams: parseWeightGrams(label), originalIndex };
      })
      .filter((x) => Boolean(x.label))
      .sort((a, b) => a.grams - b.grams || a.originalIndex - b.originalIndex);
  }, [current.product]);
  const safeHeroVarIdx = heroVariants.length > 0 ? Math.min(selectedVarIdx, heroVariants.length - 1) : 0;
  const activeHeroVarEntry = heroVariants[safeHeroVarIdx] || null;
  const activeHeroVariant = activeHeroVarEntry ? activeHeroVarEntry.variant : undefined;
  const activeHeroPriceDisplay = useMemo(() => {
    const vp = parseNumericPrice(activeHeroVariant?.price);
    if (vp > 0) return `₺${vp.toLocaleString("tr-TR")}`;
    return formatPriceLabel(current.product?.price);
  }, [activeHeroVariant, current.product]);

  const sceneStages = current.harvestStages;
  const activeStage = sceneStages[harvestStageIdx] || sceneStages[0];
  const sceneMedia = current.mediaList;
  const safeMediaIdx = storyMediaIdx < sceneMedia.length ? storyMediaIdx : 0;
  const activeStoryMedia = sceneMedia[safeMediaIdx] || sceneMedia[0];
  const hasVideoInStory = sceneMedia.some((m) => m.type === "video");

  const selectScene = (nextIdx: number) => {
    setActiveIdx(nextIdx);
    setSelectedVarIdx(0);
    setHarvestStageIdx(0);
    setStoryMediaIdx(0);
  };

  const cycle = (delta: number) => {
    selectScene((activeIdx + delta + sceneCount) % sceneCount);
  };

  const cycleStoryMedia = (delta: number) => {
    if (sceneMedia.length <= 1) return;
    setStoryMediaIdx((prev) => (prev + delta + sceneMedia.length) % sceneMedia.length);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    cursorX.set(nx * 100);
    cursorY.set(ny * 80);
  };

  const hasCustomProps = Array.isArray(current.floatingProps) && current.floatingProps.length > 0;
  const isPekmezDrop = current.key === "gun-pekmezi" && !hasCustomProps;
  const isKaradutDrop = current.key === "karadut" && !hasCustomProps;
  const isKomeScene = current.key === "kome" && !hasCustomProps;
  const isSadeYagScene = current.key === "sade-yag" && !hasCustomProps;
  const isFasulyeBowl = current.key === "ispir-fasulye";

  return (
    <section
      aria-label="PEKEFE Etkileşimli Ana Vitrin"
      onPointerMove={handlePointerMove}
      onKeyDown={(e) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          cycle(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          cycle(-1);
        }
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        setIsPaused(false);
        cursorX.set(0);
        cursorY.set(0);
      }}
      className="relative min-h-[calc(100svh-4rem)] md:min-h-[calc(100svh-4.75rem)] xl:min-h-[calc(100svh-5rem)] w-full overflow-hidden flex flex-col justify-between transition-colors duration-700"
      style={{ background: current.canvasBg, color: current.inkHex }}
    >
      {/* Archival Handmade Paper Tactile Grain (Abyssal-inspired subtle surface texture) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-[0.032] mix-blend-multiply"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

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

      {/* Full-Stage Edge-to-Edge Living Video Backdrop (no frames, no borders) */}
      {current.heroVideoSrc && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[355px] sm:h-[470px] xl:inset-0 xl:h-full z-10 pointer-events-none overflow-hidden"
        >
          <HeroStageVideo
            src={current.heroVideoSrc}
            poster={current.heroVideoPoster || current.storyImgSrc}
            objectClass="w-full h-full object-cover object-[50%_48%]"
          />
          <div
            className="hidden xl:block absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(235,227,212,0.52) 0%, rgba(235,227,212,0.08) 28%, rgba(235,227,212,0) 50%, rgba(235,227,212,0.08) 72%, rgba(235,227,212,0.48) 100%)",
            }}
          />
          <div
            className="xl:hidden absolute inset-x-0 bottom-0 h-28"
            style={{
              background: "linear-gradient(to top, #DDD2BE 8%, rgba(221,210,190,0) 100%)",
            }}
          />
        </div>
      )}

      {/* SPRIG & Plume-Inspired Living Liquid Amber Wave Pool Along Lower Stage */}
      {!current.heroVideoSrc && (
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[24%] pointer-events-none z-10 overflow-hidden">
          <motion.svg
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            className="w-[116%] -ml-[8%] h-full will-change-transform"
            animate={{ x: [0, 38, 0, -28, 0], y: [0, -5, 2, -4, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M0,128 C240,64 480,192 720,128 C960,64 1200,176 1440,112 L1440,320 L0,320 Z"
              fill={current.waveHex}
              fillOpacity={current.isDark ? "0.14" : "0.15"}
            />
          </motion.svg>
          <motion.svg
            viewBox="0 0 1440 320"
            preserveAspectRatio="none"
            className="absolute inset-0 w-[118%] -ml-[9%] h-full will-change-transform"
            animate={{ x: [0, -42, 0, 32, 0], y: [0, 4, -3, 5, 0] }}
            transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              d="M0,176 C320,240 620,112 960,176 C1180,216 1320,152 1440,168 L1440,320 L0,320 Z"
              fill={current.waveHex}
              fillOpacity={current.isDark ? "0.18" : "0.20"}
            />
          </motion.svg>
        </div>
      )}

      {/* Quick Navigation Dock — Desktop only (hidden on mobile to keep the hero clean & above-the-fold) */}
      <div className="hidden lg:flex relative z-30 shrink-0 w-full max-w-[1440px] mx-auto px-6 xl:px-10 pt-3 pb-1 items-center justify-end">
        <nav
          aria-label="Ana bölüm başlıkları"
          className="no-scrollbar flex items-center justify-start gap-1.5 rounded-full border backdrop-blur-md p-1 shadow-[0_8px_24px_rgba(18,14,10,0.08)] overflow-x-auto max-w-full"
          style={{
            backgroundColor: current.isDark ? "rgba(255,255,255,0.08)" : "rgba(255,252,246,0.78)",
            borderColor: current.isDark ? "rgba(244,239,226,0.24)" : "rgba(33,25,18,0.16)",
          }}
        >
          {HERO_NAV_LINKS.map(({ href, label, Icon }) => (
            <a
              key={href}
              href={href}
              className={`group inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 min-h-[36px] text-xs font-sans font-semibold tracking-[0.06em] uppercase transition-all duration-200 ${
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

      {/* Unified Above-The-Fold Stage (Mobile: Flex distributes upper stage & anchors both cards cleanly above bottom nav | Desktop XL: 12-col Grid) */}
      <div className="relative z-20 flex-1 w-full max-w-[1440px] mx-auto px-3.5 sm:px-6 xl:px-10 pt-3 sm:pt-4 xl:py-3 pb-[92px] sm:pb-10 xl:pb-5 flex flex-col xl:grid xl:grid-cols-12 items-stretch xl:items-center gap-2 sm:gap-4 xl:gap-6">
        {/* LEFT COLUMN (xl:col-span-4): Primary Conversion Card + Compact Menşei Proof */}
        <div className="order-3 xl:order-1 xl:col-span-4 flex flex-col gap-2 sm:gap-3">
          <div
            className="rounded-2xl p-3 sm:p-5 border border-t-2 backdrop-blur-md space-y-1.5 sm:space-y-2.5 shadow-[0_14px_34px_rgba(20,16,12,0.08)]"
            style={{
              backgroundColor: current.glassBg,
              borderColor: current.glassBorder,
              borderTopColor: current.floodHex,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <p
                className="font-sans text-[10px] sm:text-[10.5px] font-bold tracking-[0.14em] sm:tracking-[0.16em] uppercase truncate"
                style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }}
              >
                {current.eyebrow}
              </p>
              {current.product?.stock > 0 && (
                <span
                  className="text-[9.5px] sm:text-[10px] font-sans font-semibold tracking-wide px-2 sm:px-2.5 py-0.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: current.isDark ? "rgba(197,139,50,0.20)" : "rgba(122,29,53,0.09)",
                    color: current.isDark ? "#E5BA6D" : current.floodHex,
                  }}
                >
                  Yeni Hasat
                </span>
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`headline-${current.key}`}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-1.5 sm:space-y-2.5"
              >
                <h1
                  className="font-display font-bold tracking-[-0.015em] leading-[1.06] flex flex-wrap gap-x-2"
                  style={{ fontSize: "clamp(1.32rem, 2.3vw, 2.15rem)", color: current.inkHex }}
                >
                  {`${current.titleTop} ${current.titleBottom}`.split(/\s+/).filter(Boolean).map((word, wIdx) => (
                    <motion.span
                      key={`${current.key}-w-${wIdx}`}
                      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{ duration: 0.34, delay: wIdx * 0.045, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block"
                    >
                      {word}
                    </motion.span>
                  ))}
                </h1>

                <p
                  className="font-display italic text-[12px] sm:text-[14.5px] font-medium leading-snug border-l-2 pl-2 sm:pl-2.5 line-clamp-2 sm:line-clamp-none"
                  style={{ color: current.inkHex, borderColor: current.isDark ? "#C58B32" : current.floodHex }}
                >
                  “{current.italicTagline}”
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Full editorial paragraph on Tablet/Desktop (condensed cleanly above-the-fold on Mobile) */}
            <p
              className="hidden sm:block font-sans text-[13px] leading-[1.52]"
              style={{ color: current.mutedHex }}
            >
              {current.desc}
            </p>

            {/* Dynamic Live Product Specs row on Mobile (< sm) — updates per slide cleanly above fold */}
            <div className="flex sm:hidden flex-wrap gap-1 pt-0.5">
              {current.specs.slice(0, 3).map((sp, idx) => (
                <span
                  key={`${current.key}-mspec-${idx}`}
                  className="px-2 py-0.5 rounded-full text-[9.5px] font-sans font-semibold border truncate max-w-full"
                  style={{
                    backgroundColor: current.isDark ? "rgba(255,255,255,0.06)" : "rgba(33,25,18,0.035)",
                    borderColor: current.isDark ? "rgba(244,239,226,0.24)" : "rgba(33,25,18,0.14)",
                    color: current.inkHex,
                  }}
                >
                  {sp.value}
                </span>
              ))}
            </div>

            <div className="hidden sm:flex flex-wrap gap-1.5 pt-0.5">
              {current.chips.map((chip) => (
                <span
                  key={chip}
                  className="px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-semibold border"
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

            {heroVariants.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5" role="group" aria-label="Gramaj seçimi">
                {heroVariants.slice(0, 4).map((entry, vIdx) => {
                  const vActive = vIdx === safeHeroVarIdx;
                  return (
                    <button
                      key={`${current.key}-var-${entry.variant?.id || vIdx}`}
                      type="button"
                      onClick={() => setSelectedVarIdx(vIdx)}
                      aria-pressed={vActive}
                      className="px-2.5 py-1 rounded-lg font-sans text-[11px] font-bold border transition-all cursor-pointer tabular-nums"
                      style={
                        vActive
                          ? {
                              backgroundColor: current.ctaBgHex,
                              color: current.ctaTextHex,
                              borderColor: current.ctaBgHex,
                            }
                          : {
                              backgroundColor: current.isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.7)",
                              color: current.inkHex,
                              borderColor: current.isDark ? "rgba(244,239,226,0.28)" : "rgba(33,25,18,0.20)",
                            }
                      }
                    >
                      {entry.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-2 pt-0.5 sm:pt-1">
              {current.product ? (
                <button
                  type="button"
                  onClick={() => onQuickAdd(current.product, activeHeroVariant)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[40px] px-3.5 sm:px-5 py-2 rounded-xl font-sans text-[12px] sm:text-[12.5px] font-semibold tracking-wide transition-all hover:opacity-92 active:scale-[0.98] cursor-pointer shadow-sm whitespace-nowrap"
                  style={{ backgroundColor: current.ctaBgHex, color: current.ctaTextHex }}
                >
                  <span>Sepete Ekle</span>
                  <span className="opacity-45" aria-hidden="true">·</span>
                  <span className="tabular-nums font-bold">{activeHeroPriceDisplay}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href={current.href}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[40px] px-4 sm:px-5 py-2 rounded-xl font-sans text-[12.5px] font-semibold tracking-wide transition-all hover:opacity-92 active:scale-[0.98] cursor-pointer shadow-sm"
                  style={{ backgroundColor: current.ctaBgHex, color: current.ctaTextHex }}
                >
                  <span>Koleksiyonu Gör</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              )}

              <Link
                href={current.href}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 sm:px-3.5 py-2 rounded-xl font-sans text-[12px] sm:text-[12.5px] font-semibold border transition-colors hover:opacity-80 cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.24)",
                  color: current.inkHex,
                }}
              >
                Ürünü İncele
              </Link>
            </div>

            <p className="font-sans text-[10.5px] sm:text-[11px] font-medium pt-0.5 flex items-center gap-1.5" style={{ color: current.mutedHex }}>
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }} aria-hidden="true" />
              <span className="truncate">15:00&apos;e kadar aynı gün kargo · 5.000 ₺ üzeri ücretsiz</span>
            </p>

            {/* Compact Specs & Story Strip on Tablet (sm .. lg) */}
            <div
              className="hidden sm:flex xl:hidden mt-2 pt-2.5 border-t items-center gap-3"
              style={{ borderColor: current.isDark ? "rgba(244,239,226,0.12)" : "rgba(33,25,18,0.10)" }}
            >
              <button
                type="button"
                onClick={() => setLightboxMediaIdx(safeMediaIdx)}
                className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border cursor-pointer group"
                style={{ borderColor: current.glassBorder }}
                title="Görseli / Videoyu Büyüt"
              >
                <Image
                  src={activeStoryMedia.type === "video" ? activeStoryMedia.poster || current.storyImgSrc : activeStoryMedia.url}
                  alt={activeStoryMedia.caption || current.storyImgCaption}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
                {activeStoryMedia.type === "video" && (
                  <span className="absolute inset-0 bg-black/35 flex items-center justify-center text-white">
                    <Play className="w-4 h-4 fill-white" />
                  </span>
                )}
              </button>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[11px] font-sans font-bold truncate" style={{ color: current.inkHex }}>
                  {current.specs.slice(0, 2).map((s) => s.value).join(" · ")}
                </p>
                <p className="text-[11px] font-sans truncate" style={{ color: current.mutedHex }}>
                  {activeStoryMedia.caption || current.storyImgCaption} · {activeStage.title}
                </p>
              </div>
            </div>

            <div className="hidden sm:flex xl:hidden pt-1 flex-wrap items-center gap-1.5">
              {sceneStages.map((st, idx) => {
                const act = idx === harvestStageIdx;
                return (
                  <button
                    key={`${current.key}-mob-${st.id}`}
                    type="button"
                    onClick={() => setHarvestStageIdx(idx)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-sans font-semibold border transition-colors cursor-pointer"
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

          {/* Compact Integrated Menşei & Kanıt Künyesi (Above the fold on XL Desktop) */}
          <div
            className="hidden xl:block rounded-2xl px-4 py-3.5 border backdrop-blur-md shadow-[0_10px_28px_rgba(20,16,12,0.05)]"
            style={{
              backgroundColor: current.glassBg,
              borderColor: current.glassBorder,
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b" style={{ borderColor: current.isDark ? "rgba(244,239,226,0.12)" : "rgba(33,25,18,0.08)" }}>
              <span className="text-[10.5px] font-sans font-bold uppercase tracking-[0.14em]" style={{ color: current.inkHex }}>
                MENŞEİ & KANIT
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-sans font-medium" style={{ color: current.mutedHex }}>
                <ShieldCheck className="w-3 h-3 shrink-0" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }} aria-hidden="true" />
                <span>TR-25-K-006126</span>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {current.specs.map((sp, idx) => (
                <div key={`${current.key}-${sp.label}-${idx}`} className="min-w-0">
                  <span className="block font-sans text-[9.5px] font-semibold uppercase tracking-[0.09em]" style={{ color: current.mutedHex }}>
                    {sp.label}
                  </span>
                  <span className="block font-sans text-[12px] font-bold leading-snug truncate" style={{ color: current.inkHex }} title={sp.value}>
                    {sp.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER COLUMN (xl:col-span-5): Wordmark + Orbital Arc + Props + HD Cutout (or open living stage for full-bleed video) */}
        <div className="order-1 xl:order-2 xl:col-span-5 relative flex-1 xl:flex-none flex items-center justify-center min-h-[250px] sm:min-h-[340px] xl:min-h-[500px]">
          {!current.heroVideoSrc && (
            <>
              {/* Giant Display Wordmark ENTERS FIRST cleanly behind product */}
              <div
                className={`absolute inset-0 flex items-center justify-center pointer-events-none z-10 overflow-hidden px-2 ${
                  current.key === "sade-yag"
                    ? "-translate-y-24 sm:-translate-y-40 xl:-translate-y-48"
                    : current.key === "kuru-kaymak"
                    ? "-translate-y-8 sm:-translate-y-16 xl:-translate-y-20"
                    : current.key === "ispir-fasulye"
                    ? "-translate-y-16 sm:-translate-y-32 xl:-translate-y-36"
                    : "-translate-y-4 sm:-translate-y-12 xl:-translate-y-10"
                }`}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`wordmark-${current.key}`}
                    initial={{ opacity: 0, y: 18, scale: 0.92, filter: "blur(8px)" }}
                    animate={{ opacity: 0.96, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -12, scale: 1.04, filter: "blur(6px)" }}
                    transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                    aria-hidden="true"
                    className="select-none font-sans font-black uppercase tracking-[-0.045em] leading-[0.88] text-center whitespace-nowrap"
                    style={{
                      fontSize: current.wordmark.length > 7 ? "clamp(2.15rem, 6.2vw, 5.4rem)" : "clamp(2.45rem, 7.2vw, 6.4rem)",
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
                <svg viewBox="0 0 540 540" className="w-[340px] h-[340px] xl:w-[410px] xl:h-[410px] opacity-80">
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
            </>
          )}

          {/* SURROUNDING REAL MULBERRY PROPS (Zero Walnuts + Natural Berry Ratios) */}
          {(isPekmezDrop || isKaradutDrop) && (
            <>
              <CloudDriftProp
                src={isKaradutDrop ? "/cutouts/prop-karadut-pair.webp" : "/cutouts/prop-mulberries.webp"}
                className="absolute top-[4%] left-[4%] sm:top-[3%] sm:left-[6%] w-16 sm:w-24 xl:w-28 aspect-square z-20"
                sizes="140px"
                shadow="drop-shadow(0 16px 22px rgba(0,0,0,0.22))"
                drift={{
                  x: [0, 28, 14, -22, -10, 0],
                  y: [0, -20, 14, 18, -14, 0],
                  rotate: [-10, -2, 8, -4, -14, -10],
                  duration: 10.5,
                }}
                cursorFactorX={0.58}
                cursorFactorY={0.52}
                cursorRotateFactor={0.08}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src={isKaradutDrop ? "/cutouts/prop-karadut-single.webp" : "/cutouts/prop-dut-single.webp"}
                className="hidden sm:block absolute top-[8%] right-[6%] xl:right-[6%] w-12 xl:w-14 aspect-[2/3] z-20"
                sizes="72px"
                shadow="drop-shadow(0 14px 20px rgba(0,0,0,0.22))"
                drift={{
                  x: [0, -22, -34, 10, 20, 0],
                  y: [0, 18, -12, -22, 10, 0],
                  rotate: [10, 20, 6, -8, 14, 10],
                  duration: 9.4,
                  delay: 0.4,
                }}
                cursorFactorX={-0.72}
                cursorFactorY={0.60}
                cursorRotateFactor={-0.1}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src={isKaradutDrop ? "/cutouts/prop-karadut-single.webp" : "/cutouts/prop-dut-single.webp"}
                className="absolute bottom-[8%] right-[6%] xl:right-[7%] w-11 sm:w-14 xl:w-16 aspect-[2/3] z-20"
                sizes="80px"
                shadow="drop-shadow(0 16px 22px rgba(0,0,0,0.22))"
                drift={{
                  x: [0, -26, 12, 28, -10, 0],
                  y: [0, -18, -26, 12, 20, 0],
                  rotate: [16, 26, 10, -4, 18, 16],
                  duration: 11.2,
                  delay: 0.8,
                }}
                cursorFactorX={0.68}
                cursorFactorY={0.64}
                cursorRotateFactor={0.09}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src={isKaradutDrop ? "/cutouts/prop-karadut-single.webp" : "/cutouts/prop-dut-single.webp"}
                className="hidden md:block absolute bottom-[12%] left-[8%] w-11 xl:w-13 aspect-[2/3] z-20"
                sizes="64px"
                shadow="drop-shadow(0 14px 20px rgba(0,0,0,0.20))"
                drift={{
                  x: [0, 24, 34, -14, -22, 0],
                  y: [0, -16, 18, 22, -10, 0],
                  rotate: [-16, -6, -22, 6, -12, -16],
                  duration: 10.2,
                  delay: 1.1,
                }}
                cursorFactorX={-0.62}
                cursorFactorY={-0.54}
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
                className="absolute top-[4%] left-[4%] sm:left-[7%] w-16 sm:w-22 xl:w-24 aspect-square z-30"
                sizes="120px"
                shadow="drop-shadow(0 20px 26px rgba(0,0,0,0.26))"
                drift={{
                  x: [0, 32, 16, -26, -10, 0],
                  y: [0, -20, 16, 20, -12, 0],
                  rotate: [-16, 4, -8, 14, -22, -16],
                  duration: 9.8,
                }}
                cursorFactorX={0.72}
                cursorFactorY={0.58}
                cursorRotateFactor={0.11}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src="/cutouts/prop-kome-slices.webp"
                className="absolute top-[4%] right-[4%] sm:right-[6%] w-24 sm:w-32 xl:w-36 aspect-[16/10] z-30"
                sizes="160px"
                shadow="drop-shadow(0 22px 28px rgba(0,0,0,0.24))"
                drift={{
                  x: [0, -28, -14, 24, 10, 0],
                  y: [0, 18, -16, -12, 20, 0],
                  rotate: [8, 20, 4, -10, 14, 8],
                  duration: 11.4,
                  delay: 0.4,
                }}
                cursorFactorX={-0.66}
                cursorFactorY={0.62}
                cursorRotateFactor={-0.09}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src="/cutouts/prop-kome-coin.webp"
                className="absolute bottom-[4%] right-[6%] xl:right-[8%] w-14 sm:w-20 aspect-square z-30"
                sizes="100px"
                shadow="drop-shadow(0 16px 22px rgba(0,0,0,0.26))"
                drift={{
                  x: [0, -24, 18, 28, -12, 0],
                  y: [0, -22, -10, 16, 20, 0],
                  rotate: [22, 38, 12, -4, 28, 22],
                  duration: 10.6,
                  delay: 0.7,
                }}
                cursorFactorX={0.64}
                cursorFactorY={-0.58}
                cursorRotateFactor={0.1}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              <CloudDriftProp
                src="/cutouts/prop-dut-single.webp"
                className="hidden md:block absolute bottom-[8%] left-[8%] w-11 xl:w-14 aspect-[2/3] z-20"
                sizes="64px"
                shadow="drop-shadow(0 16px 22px rgba(0,0,0,0.22))"
                drift={{
                  x: [0, 26, -14, -24, 14, 0],
                  y: [0, 16, 24, -14, -18, 0],
                  rotate: [-14, -2, 12, -8, -20, -14],
                  duration: 12.0,
                  delay: 1.0,
                }}
                cursorFactorX={-0.58}
                cursorFactorY={-0.54}
                cursorRotateFactor={-0.08}
                smoothX={smoothX}
                smoothY={smoothY}
              />
            </>
          )}

          {isSadeYagScene && (
            <>
              {/* Sunlit Anatolian wheat stalks floating mid-left clear of the SADE YAĞ headline */}
              <CloudDriftProp
                src="/cutouts/prop-wheat-stalks.webp"
                className="hidden sm:block absolute top-[18%] left-[1%] xl:left-[2%] w-20 sm:w-24 xl:w-28 aspect-[8/9] z-20"
                sizes="128px"
                shadow="drop-shadow(0 18px 24px rgba(0,0,0,0.42))"
                drift={{
                  x: [0, 22, 10, -18, -10, 0],
                  y: [0, -16, 12, 16, -12, 0],
                  rotate: [-12, -4, 6, -8, -16, -12],
                  duration: 11.2,
                }}
                cursorFactorX={0.62}
                cursorFactorY={0.54}
                cursorRotateFactor={0.08}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              {/* Artisanal golden clarified butter curl floating lower-left */}
              <CloudDriftProp
                src="/cutouts/prop-sade-yag-curl.webp"
                className="absolute bottom-[6%] left-[3%] sm:left-[5%] w-16 sm:w-22 xl:w-26 aspect-[6/5] z-30"
                sizes="120px"
                shadow="drop-shadow(0 18px 24px rgba(0,0,0,0.45))"
                drift={{
                  x: [0, 26, -12, -22, 14, 0],
                  y: [0, -18, -10, 14, -14, 0],
                  rotate: [-10, 4, -6, 10, -14, -10],
                  duration: 9.8,
                  delay: 0.4,
                }}
                cursorFactorX={-0.68}
                cursorFactorY={-0.56}
                cursorRotateFactor={-0.09}
                smoothX={smoothX}
                smoothY={smoothY}
              />

              {/* Flaky pistachio baklava glistening with Sade Yağ floating lower-right */}
              <CloudDriftProp
                src="/cutouts/prop-baklava-piece.webp"
                className="absolute bottom-[5%] right-[2%] sm:right-[4%] w-20 sm:w-28 xl:w-32 aspect-[4/3] z-30"
                sizes="140px"
                shadow="drop-shadow(0 20px 26px rgba(0,0,0,0.48))"
                drift={{
                  x: [0, -24, 14, 22, -12, 0],
                  y: [0, -20, 10, 18, -12, 0],
                  rotate: [8, 18, 4, -6, 12, 8],
                  duration: 10.6,
                  delay: 0.8,
                }}
                cursorFactorX={0.72}
                cursorFactorY={-0.60}
                cursorRotateFactor={0.10}
                smoothX={smoothX}
                smoothY={smoothY}
              />
            </>
          )}

          {!current.heroVideoSrc && hasCustomProps &&
            current.floatingProps?.map((prop, pIdx) => {
              const slot = PROP_SLOT_LAYOUTS[prop.position || "top-left"] || PROP_SLOT_LAYOUTS["top-left"];
              return (
                <CloudDriftProp
                  key={`${current.key}-prop-${prop.id || pIdx}`}
                  src={prop.src}
                  className={slot.className}
                  sizes={slot.sizes}
                  shadow={current.isDark ? "drop-shadow(0 18px 24px rgba(0,0,0,0.44))" : "drop-shadow(0 16px 22px rgba(0,0,0,0.22))"}
                  drift={slot.drift}
                  cursorFactorX={slot.cursorFactorX}
                  cursorFactorY={slot.cursorFactorY}
                  cursorRotateFactor={slot.cursorRotateFactor}
                  smoothX={smoothX}
                  smoothY={smoothY}
                />
              );
            })}

          {/* Center Stage: Open Living Video Window OR Floating Studio Cutout */}
          {current.heroVideoSrc ? (
            <div className="relative z-20 w-full h-[250px] sm:h-[340px] xl:h-[500px] flex items-end justify-center pb-2 xl:pb-3 pointer-events-none">
              <button
                type="button"
                onClick={() => {
                  const vidIdx = sceneMedia.findIndex((m) => m.type === "video");
                  setLightboxMediaIdx(vidIdx >= 0 ? vidIdx : 0);
                }}
                aria-label="Videoyu tam ekran izle"
                className="hidden xl:inline-flex pointer-events-auto items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-sans font-semibold border backdrop-blur-md shadow-[0_6px_18px_rgba(20,16,12,0.10)] transition hover:scale-[1.03] cursor-pointer"
                style={{
                  backgroundColor: current.glassBg,
                  borderColor: current.glassBorder,
                  color: current.inkHex,
                }}
              >
                <Maximize2 className="w-3 h-3" style={{ color: current.floodHex }} aria-hidden="true" />
                <span>Tam Ekran İzle</span>
              </button>
            </div>
          ) : (
            <motion.div
              drag={sceneCount > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.14}
              onDragEnd={(_, info) => {
                if (sceneCount <= 1) return;
                if (info.offset.x < -48 || info.velocity.x < -300) {
                  cycle(1);
                } else if (info.offset.x > 48 || info.velocity.x > 300) {
                  cycle(-1);
                }
              }}
              className={`relative z-20 flex items-center justify-center touch-pan-y cursor-grab active:cursor-grabbing ${
                current.key === "sade-yag" || current.key === "ispir-fasulye" || current.key === "kuru-kaymak"
                  ? "translate-y-2 sm:translate-y-3 xl:translate-y-1"
                  : "translate-y-2 xl:translate-y-4"
              }`}
            >
              {/* Left & Right Flanking Neighbor Cutouts (3D Horizon Depth) */}
              {prevScene && !prevScene.heroVideoSrc && (prevScene.cutoutSrc || prevScene.product?.image || prevScene.storyImgSrc) && (
                <button
                  type="button"
                  onClick={() => cycle(-1)}
                  aria-label={`Önceki ürün: ${prevScene.titleTop} ${prevScene.titleBottom}`}
                  className="hidden md:block absolute -translate-x-[135px] xl:-translate-x-[185px] w-24 xl:w-32 aspect-[4/5] z-10 opacity-35 hover:opacity-75 scale-75 hover:scale-[0.82] transition-all duration-300 cursor-pointer pointer-events-auto"
                  style={{ filter: "blur(0.6px) drop-shadow(0 16px 24px rgba(0,0,0,0.22))" }}
                >
                  <Image
                    src={prevScene.cutoutSrc || prevScene.product?.image || prevScene.storyImgSrc}
                    alt=""
                    fill
                    sizes="140px"
                    className="object-contain"
                  />
                </button>
              )}

              {nextScene && !nextScene.heroVideoSrc && (nextScene.cutoutSrc || nextScene.product?.image || nextScene.storyImgSrc) && (
                <button
                  type="button"
                  onClick={() => cycle(1)}
                  aria-label={`Sonraki ürün: ${nextScene.titleTop} ${nextScene.titleBottom}`}
                  className="hidden md:block absolute translate-x-[135px] xl:translate-x-[185px] w-24 xl:w-32 aspect-[4/5] z-10 opacity-35 hover:opacity-75 scale-75 hover:scale-[0.82] transition-all duration-300 cursor-pointer pointer-events-auto"
                  style={{ filter: "blur(0.6px) drop-shadow(0 16px 24px rgba(0,0,0,0.22))" }}
                >
                  <Image
                    src={nextScene.cutoutSrc || nextScene.product?.image || nextScene.storyImgSrc}
                    alt=""
                    fill
                    sizes="140px"
                    className="object-contain"
                  />
                </button>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={`cutout-${current.key}`}
                  initial={{ opacity: 0, y: 34, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.94 }}
                  transition={{ duration: 0.65, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className={`relative z-20 pointer-events-none ${current.cutoutAspectClass}`}
                >
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
                    className="relative w-full h-full"
                    style={{ filter: "drop-shadow(0 30px 40px rgba(0,0,0,0.34))" }}
                  >
                    {(current.cutoutSrc || current.product?.image || current.storyImgSrc) && (
                      <Image
                        src={current.cutoutSrc || current.product?.image || current.storyImgSrc}
                        alt={current.product?.name || `${current.titleTop} ${current.titleBottom}`}
                        fill
                        priority
                        quality={100}
                        sizes="(max-width: 768px) 480px, 760px"
                        className="object-contain brightness-[1.03] contrast-[1.06] saturate-[1.05]"
                      />
                    )}
                    {(isPekmezDrop || isKaradutDrop) && (
                      <JarBerryDrops variant={isKaradutDrop ? "karadut" : "gun-pekmezi"} />
                    )}
                    {isFasulyeBowl && <BowlBeanDrops />}
                  </motion.div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </div>

        {/* MOBILE / TABLET ONLY (xl:hidden): Compact Above-The-Fold Slide Info & Switcher Dock */}
        <div
          className="order-2 xl:hidden rounded-2xl p-2 sm:p-3 border backdrop-blur-md shadow-[0_8px_22px_rgba(20,16,12,0.06)] space-y-1.5"
          style={{
            backgroundColor: current.glassBg,
            borderColor: current.glassBorder,
          }}
        >
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-sans font-bold text-sm tabular-nums leading-none shrink-0" style={{ color: current.inkHex }}>
                {current.num}
                <span className="text-[10px] font-mono font-normal opacity-65 ml-0.5">
                  / {String(sceneCount).padStart(2, "0")}
                </span>
              </span>
              <span className="text-[10.5px] sm:text-[11px] font-sans font-semibold truncate" style={{ color: current.mutedHex }}>
                {activeStoryMedia.caption || current.storyImgCaption}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {sceneMedia.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLightboxMediaIdx(safeMediaIdx)}
                  aria-label="Ürün videosu veya görsel galerisini aç"
                  className="h-7 sm:h-8 px-2 rounded-full border flex items-center gap-1 text-[10px] font-sans font-bold transition-opacity hover:opacity-85 cursor-pointer"
                  style={{
                    borderColor: current.isDark ? "rgba(229,186,109,0.5)" : `${current.floodHex}55`,
                    backgroundColor: current.isDark ? "rgba(229,186,109,0.16)" : `${current.floodHex}14`,
                    color: current.inkHex,
                  }}
                >
                  <Film className="w-3 h-3" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }} />
                  <span className="hidden xs:inline">{hasVideoInStory ? "Video" : "Galeri"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => cycle(-1)}
                aria-label="Önceki ürün sahnesi"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.24)",
                  color: current.inkHex,
                }}
              >
                <ArrowLeft className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? "Otomatik geçişi başlat" : "Otomatik geçişi duraklat"}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.24)",
                  color: current.inkHex,
                }}
              >
                {isPaused ? <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => cycle(1)}
                aria-label="Sonraki ürün sahnesi"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                style={{
                  borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.24)",
                  color: current.inkHex,
                }}
              >
                <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          </div>

          <div className={`grid gap-1 ${sceneCount > 4 ? "grid-cols-3" : "grid-cols-4"}`}>
            {enrichedScenes.map((s, idx) => {
              const isAct = idx === activeIdx;
              return (
                <button
                  key={`mob-nav-${s.key}`}
                  type="button"
                  onClick={() => selectScene(idx)}
                  className="relative overflow-hidden min-h-[28px] sm:min-h-[32px] px-1 sm:px-2 py-1 rounded-xl text-[9.5px] sm:text-[10.5px] font-mono font-semibold tracking-[0.02em] sm:tracking-[0.06em] uppercase transition-all cursor-pointer border text-center truncate"
                  style={
                    isAct
                      ? {
                          backgroundColor: current.ctaBgHex,
                          color: current.ctaTextHex,
                          borderColor: current.ctaBgHex,
                        }
                      : {
                          backgroundColor: current.isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.65)",
                          color: current.inkHex,
                          borderColor: current.isDark ? "rgba(244,239,226,0.22)" : "rgba(33,25,18,0.16)",
                        }
                  }
                >
                  <span className="relative z-10">{s.wordmark}</span>
                  {isAct && !isPaused && (
                    <motion.span
                      key={`mob-prog-${current.key}-${activeIdx}`}
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: AUTOPLAY_INTERVAL_MS / 1000, ease: "linear" }}
                      className="absolute bottom-0 left-0 right-0 h-[2px] origin-left opacity-75"
                      style={{ backgroundColor: current.isDark ? "#C58B32" : "#FAF5EB" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN (hidden on mobile/tablet < xl; Desktop XL Zanaat Günlüğü + Scene Navigator) */}
        <div className="hidden xl:flex xl:order-3 xl:col-span-3 flex-col gap-3">
          {/* Zanaat & Hasat Günlüğü Card */}
          <div
            className="hidden xl:block rounded-2xl p-4 border border-t-2 backdrop-blur-md shadow-[0_12px_32px_rgba(20,16,12,0.06)]"
            style={{
              backgroundColor: current.glassBg,
              borderColor: current.glassBorder,
              borderTopColor: current.floodHex,
            }}
          >
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[10.5px] font-sans font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5" style={{ color: current.inkHex }}>
                <Sun className="w-3.5 h-3.5" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }} aria-hidden="true" />
                ZANAAT GÜNLÜĞÜ
              </span>
              <div className="flex items-center gap-2">
                {sceneMedia.length > 1 && (
                  <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded-md border" style={{ color: current.inkHex, borderColor: current.glassBorder }}>
                    {safeMediaIdx + 1}/{sceneMedia.length} Medya
                  </span>
                )}
                <span className="text-[10.5px] font-sans font-bold tabular-nums" style={{ color: current.isDark ? "#E5BA6D" : current.floodHex }}>
                  0{harvestStageIdx + 1} / 03
                </span>
              </div>
            </div>

            <div className="relative h-28 w-full rounded-xl overflow-hidden mb-3 border group bg-black/90" style={{ borderColor: current.glassBorder }}>
              {activeStoryMedia.type === "video" ? (
                <video
                  ref={storyVideoRef}
                  key={activeStoryMedia.url}
                  src={activeStoryMedia.url}
                  poster={activeStoryMedia.poster || current.storyImgSrc}
                  autoPlay
                  loop
                  muted={isStoryVideoMuted}
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <Image
                  src={activeStoryMedia.url}
                  alt={activeStoryMedia.caption || current.storyImgCaption}
                  fill
                  quality={90}
                  sizes="296px"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent pointer-events-none" />

              {/* Top Controls: Mute (video), Expand Lightbox, Prev/Next Gallery */}
              <div className="absolute top-2 right-2 flex items-center gap-1 z-10">
                {activeStoryMedia.type === "video" && (
                  <button
                    type="button"
                    onClick={() => setIsStoryVideoMuted((m) => !m)}
                    aria-label={isStoryVideoMuted ? "Sesi aç" : "Sesi kapat"}
                    className="w-6 h-6 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-sm transition cursor-pointer"
                  >
                    {isStoryVideoMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxMediaIdx(safeMediaIdx)}
                  aria-label="Görseli / Videoyu Tam Ekran İncele"
                  title="Tam ekran incele"
                  className="w-6 h-6 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-sm transition cursor-pointer"
                >
                  <Maximize2 className="w-3 h-3" />
                </button>
              </div>

              {sceneMedia.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => cycleStoryMedia(-1)}
                    aria-label="Önceki medya"
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-sm transition cursor-pointer z-10"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => cycleStoryMedia(1)}
                    aria-label="Sonraki medya"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-sm transition cursor-pointer z-10"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              <span className="absolute left-3 bottom-2 right-3 text-[10.5px] font-sans font-semibold tracking-wide text-white flex items-center gap-1.5 truncate pointer-events-none">
                <MulberryHarvestSprigIcon className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span className="truncate">{activeStoryMedia.caption || current.storyImgCaption}</span>
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${current.key}-stage-${activeStage.id}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="min-h-[72px]"
              >
                <p className="font-display font-semibold text-[15px] leading-snug" style={{ color: current.inkHex }}>
                  {activeStage.title}
                </p>
                <p className="font-sans text-[12px] leading-relaxed mt-1" style={{ color: current.mutedHex }}>
                  {activeStage.detail}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="grid grid-cols-3 gap-1.5 mt-3">
              {sceneStages.map((st, idx) => {
                const act = idx === harvestStageIdx;
                return (
                  <button
                    key={`${current.key}-${st.id}`}
                    type="button"
                    onClick={() => setHarvestStageIdx(idx)}
                    className="px-2 py-1.5 rounded-lg text-[10.5px] font-sans font-semibold border transition-all cursor-pointer truncate"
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

          {/* Slide Navigator + Auto-Play Switcher */}
          <div
            className="rounded-2xl p-3.5 sm:p-4 sm:pr-16 xl:pr-4 border backdrop-blur-md shadow-[0_10px_28px_rgba(20,16,12,0.06)] flex flex-col gap-3"
            style={{
              backgroundColor: current.glassBg,
              borderColor: current.glassBorder,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => cycle(-1)}
                  aria-label="Önceki ürün sahnesi"
                  className="w-9 h-9 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                  style={{
                    borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.26)",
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
                    borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.26)",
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
                  className="w-9 h-9 rounded-full border flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
                  style={{
                    borderColor: current.isDark ? "rgba(244,239,226,0.34)" : "rgba(33,25,18,0.26)",
                    color: current.inkHex,
                  }}
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="font-sans font-semibold tabular-nums leading-none tracking-tight flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl" style={{ color: current.inkHex }}>
                  {current.num}
                </span>
                <span className="text-[11px] font-mono" style={{ color: current.mutedHex }}>
                  / {String(sceneCount).padStart(2, "0")}
                </span>
              </div>
            </div>

            <div className={`grid gap-1.5 ${sceneCount > 4 ? "grid-cols-3" : "grid-cols-2"}`}>
              {enrichedScenes.map((s, idx) => {
                const isAct = idx === activeIdx;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => selectScene(idx)}
                    className="relative overflow-hidden min-h-[34px] px-2 py-1.5 rounded-xl text-[10px] font-mono tracking-[0.04em] uppercase transition-all cursor-pointer border text-center truncate"
                    style={
                      isAct
                        ? {
                            backgroundColor: current.ctaBgHex,
                            color: current.ctaTextHex,
                            borderColor: current.ctaBgHex,
                          }
                        : {
                            backgroundColor: current.isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.55)",
                            color: current.inkHex,
                            borderColor: current.isDark ? "rgba(244,239,226,0.24)" : "rgba(33,25,18,0.18)",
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
      </div>

      {/* Fullscreen Media Lightbox Modal (Video + Multi-Image Gallery) */}
      {lightboxMediaIdx !== null && sceneMedia[lightboxMediaIdx] && (
        <div
          className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxMediaIdx(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-[#1C1612] border border-white/15 rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 text-white">
              <div className="min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 block">
                  {current.titleTop} {current.titleBottom}
                </span>
                <p className="text-sm font-semibold truncate">
                  {sceneMedia[lightboxMediaIdx].caption || current.storyImgCaption}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxMediaIdx(null)}
                aria-label="Kapat"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black flex items-center justify-center aspect-[4/3] sm:aspect-[16/10] max-h-[70vh]">
              {sceneMedia[lightboxMediaIdx].type === "video" ? (
                <video
                  key={`lb-${sceneMedia[lightboxMediaIdx].url}`}
                  src={sceneMedia[lightboxMediaIdx].url}
                  poster={sceneMedia[lightboxMediaIdx].poster || current.storyImgSrc}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <img
                  src={sceneMedia[lightboxMediaIdx].url}
                  alt={sceneMedia[lightboxMediaIdx].caption || current.storyImgCaption}
                  className="max-h-full max-w-full object-contain"
                />
              )}
            </div>

            {sceneMedia.length > 1 && (
              <div className="flex items-center gap-2 p-3 bg-black/50 overflow-x-auto border-t border-white/10">
                {sceneMedia.map((m, idx) => (
                  <button
                    key={m.id || idx}
                    type="button"
                    onClick={() => setLightboxMediaIdx(idx)}
                    className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                      idx === lightboxMediaIdx ? "border-amber-400 scale-105" : "border-white/20 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={m.type === "video" ? m.poster || current.storyImgSrc : m.url}
                      alt={m.caption || ""}
                      className="w-full h-full object-cover"
                    />
                    {m.type === "video" && (
                      <span className="absolute inset-0 bg-black/40 flex items-center justify-center text-white">
                        <Play className="w-3.5 h-3.5 fill-white" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
