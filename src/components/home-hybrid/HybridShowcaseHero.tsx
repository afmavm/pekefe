"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, ShoppingBag, Mountain, Eye } from "lucide-react";
import { slugifyTr } from "@/lib/category-utils";

interface ShowcaseChapter {
  indexLabel: string;
  key: string;
  wordmark: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  tags: string[];
  fallbackImage: string;
  bgGradient: string;
  floodColor: string;
  isLightSurface?: boolean;
  accentHex: string;
  matchKeywords: string[];
  excludeKeywords?: string[];
}

const SHOWCASE_CHAPTERS: ShowcaseChapter[] = [
  {
    indexLabel: "01",
    key: "gun-pekmezi",
    wordmark: "PEKMEZ",
    eyebrow: "2200M İSPİR YAYLASI · GÜNEŞLE YOĞUNLAŞAN",
    title: "İspir Dut Gün Pekmezi",
    subtitle:
      "Asırlık beyaz dutlar hasavan keten bezle hasat edilir; dut şırası yüksek ateşte yakılmadan, İspir'in nemsiz güneşi altında sabırla yoğunlaşır.",
    tags: ["Hasavan Hasadı", "%100 Saf Dut", "İlave Şekersiz"],
    fallbackImage: "/premium-pekefe-kavanoz-tr.png",
    bgGradient: "radial-gradient(circle at 65% 42%, #7D441E 0%, #3E1F0F 58%, #221008 100%)",
    floodColor: "#5A2E14",
    accentHex: "#F4C46D",
    matchKeywords: ["dut pekmezi", "gün pekmezi"],
    excludeKeywords: ["karadut"],
  },
  {
    indexLabel: "02",
    key: "karadut",
    wordmark: "KARADUT",
    eyebrow: "KAÇKAR ETEKLERİ · YOĞUN MEYVE GÖVDESİ",
    title: "İspir Karadut Pekmezi",
    subtitle:
      "Seçme karadutların koyu yakut rengi ve tok ekşi-tatlı dengesi, geleneksel özenle cam kavanozlarda sofranıza ulaşır.",
    tags: ["Katkısız Öz", "Cam Kavanoz", "Yoğun Kıvam"],
    fallbackImage: "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
    bgGradient: "radial-gradient(circle at 65% 42%, #8A192D 0%, #4E0A17 58%, #27050C 100%)",
    floodColor: "#6B1223",
    accentHex: "#FED488",
    matchKeywords: ["karadut pekmezi", "karadut"],
  },
  {
    indexLabel: "03",
    key: "kome",
    wordmark: "KÖME",
    eyebrow: "YERLİ İSPİR CEVİZİ · TEK ÇEKİM ZANAATI",
    title: "Cevizli Dut Kömesi",
    subtitle:
      "İpe tek tek dizilen yerli İspir cevizleri, saf beyaz dut herlesine batırılıp dağ rüzgârı ve güneş altında doğal olarak kurutulur.",
    tags: ["Yerli İspir Cevizi", "Doğal Kurutma", "Geleneksel"],
    fallbackImage: "/ispir-kome-gercek-hasat.jpg",
    bgGradient: "radial-gradient(circle at 65% 42%, #6E4A32 0%, #3E271A 58%, #20140D 100%)",
    floodColor: "#4E3221",
    accentHex: "#F5CA7B",
    matchKeywords: ["köme", "tek çekim"],
  },
  {
    indexLabel: "04",
    key: "pestil",
    wordmark: "PESTİL",
    eyebrow: "KETEN SERGİDE İPEKSİ DOKU",
    title: "Sade & Cevizli Dut Pestili",
    subtitle:
      "Keten bezlere incecik serilen dut herlesi, yüksek dağ güneşinin temiz havasında kuruyarak incecik ve esnek dokusunu kazanır.",
    tags: ["Keten Bez Kurutma", "Koruyucusuz", "Taze Sezon"],
    fallbackImage: "/ispir-pestil-kurutma-gercek.png",
    bgGradient: "radial-gradient(circle at 65% 42%, #FAF4E8 0%, #EFE4CE 58%, #E3D2B3 100%)",
    floodColor: "#F2EBDD",
    isLightSurface: true,
    accentHex: "#6B1D2F",
    matchKeywords: ["pestil"],
  },
  {
    indexLabel: "05",
    key: "fasulye",
    wordmark: "İSPİR",
    eyebrow: "COĞRAFİ İŞARET TESCİLLİ MİRAS",
    title: "İspir Şeker Fasulyesi",
    subtitle:
      "Çoruh vadisinin mineral zengini topraklarında yetişen, ince kabuklu ve çabuk pişen gerçek coğrafi işaretli İspir mahsulü.",
    tags: ["Coğrafi İşaretli", "İnce Kabuklu", "Yeni Mahsul"],
    fallbackImage: "/ispir-kome-sira-dizim.jpg",
    bgGradient: "radial-gradient(circle at 65% 42%, #343431 0%, #1F1E1C 58%, #121110 100%)",
    floodColor: "#262523",
    accentHex: "#E8B765",
    matchKeywords: ["fasulye", "şeker fasulye"],
  },
];

interface HybridShowcaseHeroProps {
  products: any[];
  onQuickAdd: (product: any) => void;
}

export function HybridShowcaseHero({ products, onQuickAdd }: HybridShowcaseHeroProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  const enrichedChapters = useMemo(() => {
    return SHOWCASE_CHAPTERS.map((ch) => {
      const matched = products.find((p) => {
        const name = String(p?.name || "").toLocaleLowerCase("tr-TR");
        const hasMatch = ch.matchKeywords.some((kw) => name.includes(kw));
        const hasExclude = ch.excludeKeywords?.some((kw) => name.includes(kw));
        return hasMatch && !hasExclude;
      });
      return {
        ...ch,
        product: matched || null,
        imageSrc: matched?.image || ch.fallbackImage,
        href: matched ? `/urun/${matched.slug || slugifyTr(matched.name) || matched.id}` : "/kategoriler",
      };
    });
  }, [products]);

  const current = enrichedChapters[activeIdx] || enrichedChapters[0];
  const isLight = Boolean(current.isLightSurface);

  const goTo = (nextIdx: number) => {
    const total = enrichedChapters.length;
    setActiveIdx(((nextIdx % total) + total) % total);
  };

  return (
    <section
      aria-label="PEKEFE İnteraktif Ürün Vitrini"
      className="relative min-h-[88vh] lg:min-h-[92vh] w-full overflow-hidden flex flex-col justify-between transition-colors duration-700"
      style={{ background: current.bgGradient }}
    >
      {/* Fluid radial wipe transition layer */}
      <AnimatePresence mode="wait">
        <motion.div
          key={current.key}
          initial={{ clipPath: "circle(0% at 62% 45%)", opacity: 0.92 }}
          animate={{ clipPath: "circle(150% at 62% 45%)", opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 pointer-events-none"
          style={{ background: current.bgGradient }}
        />
      </AnimatePresence>

      {/* Subtle warm radial grain glow behind jar */}
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[52%] w-[360px] h-[360px] md:w-[580px] md:h-[580px] rounded-full blur-[95px] opacity-25 pointer-events-none transition-colors duration-700"
        style={{ backgroundColor: current.accentHex }}
      />

      {/* Preview mode helper strip */}
      <div className="relative z-20 max-w-container-max w-full mx-auto px-margin-mobile md:px-margin-desktop pt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-wider uppercase border backdrop-blur-md ${
            isLight
              ? "bg-[#493326]/10 border-[#493326]/20 text-[#493326]"
              : "bg-white/10 border-white/20 text-[#F2EBDD]"
          }`}
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span>Hibrit Ana Sayfa Önizlemesi</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
              isLight
                ? "border-[#493326]/25 text-[#493326] hover:bg-[#493326] hover:text-white"
                : "border-white/25 text-white/90 hover:bg-white hover:text-[#292A28]"
            }`}
          >
            Mevcut Ana Sayfaya Dön
          </Link>
          <a
            href="#koleksiyon"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-[#C58B32] text-[#1D1C1A] hover:bg-[#d99d40] transition-all cursor-pointer"
          >
            Tüm Ürünler
          </a>
        </div>
      </div>

      {/* Main Depth Stage: Giant Display Wordmark + Floating Real Product Visual */}
      <div className="relative z-10 flex-1 max-w-container-max w-full mx-auto px-margin-mobile md:px-margin-desktop flex flex-col justify-center py-8 md:py-10">
        {/* Giant Background Wordmark */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`wm-${current.key}`}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: isLight ? 0.1 : 0.14, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="select-none pointer-events-none text-center font-display font-black uppercase tracking-[-0.04em] leading-none"
            style={{
              fontSize: "clamp(4.4rem, 17vw, 14.5rem)",
              color: isLight ? "#493326" : "#FFFFFF",
            }}
          >
            {current.wordmark}
          </motion.div>
        </AnimatePresence>

        {/* Centered Levitating Product Frame overlapping wordmark */}
        <div className="relative -mt-10 sm:-mt-16 md:-mt-24 flex justify-center items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={`prod-${current.key}`}
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="relative w-56 h-56 sm:w-72 sm:h-72 md:w-84 md:h-84 rounded-[2.25rem] overflow-hidden shadow-[0_32px_64px_-12px_rgba(0,0,0,0.48)] border border-white/20 bg-white/95"
              >
                <Image
                  src={current.imageSrc}
                  alt={current.product?.name || current.title}
                  fill
                  priority
                  sizes="(max-width: 768px) 240px, 340px"
                  className="object-cover"
                />
              </motion.div>

              {/* Ambient soft floor shadow */}
              <div
                aria-hidden="true"
                className="mx-auto mt-4 w-36 h-4 rounded-full blur-md opacity-45 bg-black"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Asymmetric Controls: Story + CTAs on left, 01/05 Index + Pills on right */}
      <div className="relative z-20 max-w-container-max w-full mx-auto px-margin-mobile md:px-margin-desktop pb-8 md:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        {/* Bottom-left: Story, Tags, Price & CTA */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em]" style={{ color: current.accentHex }}>
            <Mountain className="w-3.5 h-3.5 shrink-0" />
            <span>{current.eyebrow}</span>
          </div>

          <h1
            className={`font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight ${
              isLight ? "text-[#493326]" : "text-white"
            }`}
          >
            {current.product?.name || current.title}
          </h1>

          <p
            className={`text-sm sm:text-base max-w-xl leading-relaxed ${
              isLight ? "text-[#493326]/85" : "text-[#F2EBDD]/85"
            }`}
          >
            {current.subtitle}
          </p>

          {/* Attribute pills */}
          <div className="flex flex-wrap gap-2">
            {current.tags.map((tag) => (
              <span
                key={tag}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${
                  isLight
                    ? "bg-white/75 border-[#493326]/20 text-[#493326]"
                    : "bg-white/10 border-white/15 text-[#F2EBDD]"
                }`}
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {current.product && (
              <button
                type="button"
                onClick={() => onQuickAdd(current.product)}
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-extrabold shadow-lg transition-all cursor-pointer active:scale-95 ${
                  isLight
                    ? "bg-[#6B1D2F] text-white hover:bg-[#521422]"
                    : "bg-[#C58B32] text-[#1D1C1A] hover:bg-[#d79c40]"
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Sepete Ekle · {current.product.price}</span>
              </button>
            )}

            <Link
              href={current.href}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                isLight
                  ? "border-[#493326]/30 text-[#493326] hover:bg-[#493326] hover:text-white"
                  : "border-white/30 text-white hover:bg-white hover:text-[#1D1C1A]"
              }`}
            >
              <span>Ürünü İncele</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Bottom-right: Tabular Counter + Interactive Selector */}
        <div className="lg:col-span-5 flex flex-col items-start lg:items-end justify-end gap-4">
          <div className="flex items-baseline gap-2 font-mono">
            <span
              className={`text-4xl sm:text-5xl font-black tracking-tight tabular-nums ${
                isLight ? "text-[#493326]" : "text-white"
              }`}
            >
              {current.indexLabel}
            </span>
            <span className={`text-sm font-bold ${isLight ? "text-[#493326]/55" : "text-white/55"}`}>
              / 0{enrichedChapters.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => goTo(activeIdx - 1)}
              aria-label="Önceki ürün vitrini"
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                isLight
                  ? "border-[#493326]/25 text-[#493326] hover:bg-[#493326] hover:text-white"
                  : "border-white/25 text-white hover:bg-white hover:text-[#1D1C1A]"
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            {enrichedChapters.map((ch, idx) => {
              const active = idx === activeIdx;
              return (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => goTo(idx)}
                  className={`px-3 py-2 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                    active
                      ? isLight
                        ? "bg-[#6B1D2F] text-white border-[#6B1D2F] shadow-md"
                        : "bg-white text-[#1D1C1A] border-white shadow-md"
                      : isLight
                        ? "bg-white/60 text-[#493326] border-[#493326]/20 hover:bg-white"
                        : "bg-white/10 text-white/85 border-white/20 hover:bg-white/20"
                  }`}
                >
                  {ch.indexLabel} · {ch.wordmark}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => goTo(activeIdx + 1)}
              aria-label="Sonraki ürün vitrini"
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                isLight
                  ? "border-[#493326]/25 text-[#493326] hover:bg-[#493326] hover:text-white"
                  : "border-white/25 text-white hover:bg-white hover:text-[#1D1C1A]"
              }`}
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
