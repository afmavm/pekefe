"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Pause, Play, Sparkles } from "lucide-react";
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

const HARMONY_NOTES = [
  {
    id: "hasavan",
    title: "Güneşte Yoğunlaşma",
    short: "Yüksek ateşte yakılmaz",
    detail: "Dut şırasının yüksek sıcaklıklarda uzun süre kaynatılmaması ve İspir güneşinin doğal sıcaklığıyla yoğunlaştırılması, PEKEFE üretim anlayışının temelidir.",
    posClass: "top-[10%] left-[2%] text-right",
  },
  {
    id: "sugar",
    title: "%0 İlave Şeker",
    short: "Glikoz & şurup içermez",
    detail: "Dut gün pekmezi ve dut pestili çeşitlerimize hiçbir aşamada rafine şeker, glikoz veya mısır şurubu eklenmez; tat yalnızca meyvenin kendi özündendir.",
    posClass: "bottom-[14%] left-[2%] text-right",
  },
  {
    id: "sun",
    title: "TKDK & AB Standartları",
    short: "Türk Gıda Kodeksine uygun",
    detail: "Erzurum İspir'deki modern üretim tesisimizde koruyucu, renklendirici ve kıvam arttırıcı kullanılmadan izlenebilir ve hijyenik koşullarda cam/vakum paketleme yapılır.",
    posClass: "top-[10%] right-[2%] text-left",
  },
  {
    id: "walnut",
    title: "Açık Kehribar Ton",
    short: "Yanık tat & acılık bırakmaz",
    detail: "Güneşte kontrollü yoğunlaştırma sayesinde dutun berrak açık kehribar rengi ve taze meyvemsi kokusu korunur; boğazı yakan karamelize tat oluşmaz.",
    posClass: "bottom-[14%] right-[2%] text-left",
  },
];

export function FormaCraftShowcase({ products, onQuickAdd }: FormaCraftShowcaseProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [activeNoteId, setActiveNoteId] = useState<string>("hasavan");
  const [spinBowl, setSpinBowl] = useState(true);
  const [showHorisNote, setShowHorisNote] = useState(false);

  const chapter = CRAFT_CHAPTERS[chapterIdx] || CRAFT_CHAPTERS[0];
  const activeNote = HARMONY_NOTES.find((n) => n.id === activeNoteId) || HARMONY_NOTES[0];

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

      {/* ─── SECTION 2: HERITAGE BURGUNDY INTERACTIVE SPINNING TRAY ─── */}
      <section className="relative bg-[#6B1D2F] text-[#F4EFE2] py-20 md:py-28 px-5 md:px-14">
        <div className="max-w-6xl mx-auto">
          <div className="text-center space-y-2.5 max-w-xl mx-auto mb-10 md:mb-14">
            <span className="block text-[11px] font-mono font-semibold uppercase tracking-[0.22em] text-[#F4EFE2]/90">
              NEDEN PEKEFE · ŞEFFAF ÜRETİM İLKELERİ
            </span>
            <h2
              className="font-display font-bold tracking-[-0.025em] leading-[1.02] text-white"
              style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.6rem)" }}
            >
              İyiliğinden gelir.
            </h2>
            <p className="text-xs sm:text-sm text-[#F4EFE2]/90">
              T.C. Tarım ve Orman Bakanlığı &amp; Türk Gıda Kodeksine uygun üretimin 4 temel ilkesini inceleyin.
            </p>
          </div>

          {/* Center Overhead Rotating Bowl Cutout + Percentage-Locked Leader Lines (aspect lock lg+ only) */}
          <div className="relative max-w-5xl mx-auto w-full py-3 lg:py-0 lg:aspect-[1000/460] lg:min-h-[290px] flex items-center justify-center">
            <motion.div
              aria-hidden="true"
              animate={{ y: [0, -8, 0], rotate: [-12, -8, -12] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="hidden md:block absolute top-[34%] left-[4%] lg:left-[8%] w-20 lg:w-24 h-20 pointer-events-none"
              style={{ filter: "drop-shadow(0 16px 20px rgba(0,0,0,0.3))" }}
            >
              <Image src="/cutouts/prop-mulberries.webp" alt="" fill sizes="96px" className="object-contain" />
            </motion.div>

            <motion.div
              aria-hidden="true"
              animate={{ y: [0, 9, 0], rotate: [16, 20, 16] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
              className="hidden md:block absolute top-[34%] right-[4%] lg:right-[8%] w-20 lg:w-24 h-20 pointer-events-none"
              style={{ filter: "drop-shadow(0 16px 20px rgba(0,0,0,0.3))" }}
            >
              <Image src="/cutouts/prop-walnuts.webp" alt="" fill sizes="96px" className="object-contain" />
            </motion.div>

            {/* Hairline SVG Leader Lines (Desktop lg+) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 460"
              className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-20"
              fill="none"
            >
              <circle cx="385" cy="145" r="4" fill="#F4EFE2" />
              <polyline points="385,145 310,92 200,92" stroke="#F4EFE2" strokeWidth="1" strokeOpacity="0.8" />
              <circle cx="365" cy="285" r="4" fill="#F4EFE2" />
              <polyline points="365,285 295,355 200,355" stroke="#F4EFE2" strokeWidth="1" strokeOpacity="0.8" />
              <circle cx="615" cy="145" r="4" fill="#F4EFE2" />
              <polyline points="615,145 695,92 800,92" stroke="#F4EFE2" strokeWidth="1" strokeOpacity="0.8" />
              <circle cx="645" cy="310" r="4" fill="#F4EFE2" />
              <polyline points="645,310 720,365 800,365" stroke="#F4EFE2" strokeWidth="1" strokeOpacity="0.8" />
            </svg>

            {/* Clickable Percentage-Locked Callout Buttons */}
            {HARMONY_NOTES.map((note) => {
              const isAct = activeNoteId === note.id && !showHorisNote;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => {
                    setShowHorisNote(false);
                    setActiveNoteId(note.id);
                  }}
                  className={`hidden lg:block absolute w-48 z-30 transition-all cursor-pointer rounded-xl px-3 py-2 ${note.posClass} ${
                    isAct ? "bg-black/25 ring-1 ring-[#F4EFE2]/55" : "hover:bg-black/15"
                  }`}
                >
                  <p className="text-xs font-semibold text-white">{note.title}</p>
                  <p className="text-[11px] text-[#F4EFE2]/90">{note.short}</p>
                </button>
              );
            })}

            {/* Slowly Rotating Overhead Plate (HI-FIRE Inspiration) */}
            <motion.div
              animate={spinBowl ? { rotate: 360 } : { rotate: 0 }}
              transition={spinBowl ? { duration: 48, repeat: Infinity, ease: "linear" } : { duration: 0.4 }}
              onClick={() => setSpinBowl((v) => !v)}
              title="Tepsi dönüşünü durdur / başlat"
              className="relative w-60 h-60 sm:w-76 sm:h-76 md:w-[370px] md:h-[370px] z-10 cursor-pointer"
              style={{ filter: "drop-shadow(0 28px 36px rgba(0,0,0,0.4))" }}
            >
              <Image
                src="/cutouts/bowl-topdown.webp"
                alt="Üstten görünüm İspir dut gün pekmezi ve tahin kasesi"
                fill
                sizes="370px"
                className="object-contain"
              />
            </motion.div>
          </div>

          {/* Interactive Detail Panel + Horis Constitution Note Toggle */}
          <div className="max-w-3xl mx-auto mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {HARMONY_NOTES.map((note) => {
                const act = activeNoteId === note.id && !showHorisNote;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => {
                      setShowHorisNote(false);
                      setActiveNoteId(note.id);
                    }}
                    className={`min-h-[38px] px-3.5 py-2 rounded-xl font-sans text-xs font-semibold border transition-all cursor-pointer ${
                      act
                        ? "bg-[#FAF7F0] text-[#261E18] border-[#FAF7F0] shadow-xs"
                        : "border-[#F4EFE2]/35 text-[#F4EFE2] hover:bg-white/10"
                    }`}
                  >
                    {note.title}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowHorisNote(true)}
                className={`px-3.5 py-2 rounded-xl font-sans text-xs font-semibold border transition-all cursor-pointer ${
                  showHorisNote
                    ? "bg-[#FAF7F0] text-[#261E18] border-[#FAF7F0] shadow-xs"
                    : "border-[#F4EFE2]/35 text-[#F4EFE2] hover:bg-white/10"
                }`}
              >
                Horis Nedir?
              </button>

              <button
                type="button"
                onClick={() => setSpinBowl((v) => !v)}
                aria-label={spinBowl ? "Tepsi dönüşünü duraklat" : "Tepsi dönüşünü başlat"}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-sans text-xs font-semibold border border-[#F4EFE2]/35 text-[#F4EFE2] hover:bg-white/10 cursor-pointer"
              >
                {spinBowl ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{spinBowl ? "Duraklat" : "Döndür"}</span>
              </button>
            </div>

            <div className="bg-black/22 border border-[#F4EFE2]/20 rounded-2xl px-5 py-4 text-center">
              <p className="font-sans font-semibold text-sm text-white">
                {showHorisNote ? "Horis (İspir Peynir Helvası) · Kahvaltılık Lezzet" : activeNote.title}
              </p>
              <p className="text-xs sm:text-sm text-[#F4EFE2]/90 mt-1 leading-relaxed max-w-xl mx-auto">
                {showHorisNote
                  ? "Her helva tatlı değildir: Horis tatlı ya da şerbetli bir ürün değil, civil peyniri ve süt kaymağıyla hazırlanan hafif tuzlu, ılıkken lif lif uzayan geleneksel bir İspir kahvaltılığıdır."
                  : activeNote.detail}
              </p>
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
