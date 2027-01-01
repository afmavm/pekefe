"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight, ChevronDown, ShieldCheck } from "lucide-react";
import { ArtisanCraftSealIcon } from "@/components/ui/PekefeArtisanIcons";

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

export function FormaCraftShowcase() {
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
  const stageTiltY = useTransform(smoothX, (v) => v * 3.2);
  const stageTiltX = useTransform(smoothY, (v) => v * -2.6);

  const activePrinciple =
    TRANSPARENCY_PRINCIPLES.find((p) => p.id === activePrincipleId) || TRANSPARENCY_PRINCIPLES[0];

  const handleAtelierMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2);
    mouseY.set(((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2);
  };

  return (
    <section
      id="zanaat"
      onPointerMove={handleAtelierMove}
      onMouseLeave={() => {
        mouseX.set(0);
        mouseY.set(0);
      }}
      className="relative text-[#F6F0E6] py-16 md:py-24 px-5 md:px-14 overflow-hidden scroll-mt-24"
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
            {/* LEFT STAGE: 3D Perspective Camera Stage + Floating Pass Overlay */}
            <div className="lg:col-span-5 relative flex flex-col" style={{ perspective: "1100px" }}>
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

              <motion.div
                style={{ rotateX: stageTiltX, rotateY: stageTiltY, transformStyle: "preserve-3d" }}
                className="relative flex-1 rounded-2xl border border-[#E5BA6D]/25 bg-[#2A0710]/70 backdrop-blur-md p-4 sm:p-5 flex flex-col justify-between shadow-[0_24px_48px_rgba(12,2,5,0.4)] will-change-transform"
              >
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
                    initial={{ opacity: 0, y: 10, scale: 1.05, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -8, scale: 0.97 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-4 flex-1 flex flex-col justify-between"
                  >
                    <div
                      className={`relative w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-white/15 ${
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
                      {/* Floating Glassmorphic Origin Pass inside Stage */}
                      <div className="absolute inset-x-2.5 bottom-2.5 z-10 rounded-xl bg-[#1A050A]/78 backdrop-blur-md border border-[#E5BA6D]/30 px-3 py-2 flex items-center justify-between gap-2 text-[10.5px]">
                        <div className="flex items-center gap-1.5 font-mono font-bold text-[#F6F0E6]">
                          <span>ISP</span>
                          <span className="text-[#E5BA6D]">→</span>
                          <span>SOFRA</span>
                          <span className="text-[#F6F0E6]/45">·</span>
                          <span className="text-[#E5BA6D]">{activePrinciple.num}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#E5BA6D]/18 text-[#F5D89B] font-mono text-[9.5px] font-bold">
                          TR-25-K-006126
                        </span>
                      </div>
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
              </motion.div>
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
                          : "bg-black/22 text-[#FFFDF8] border-white/20 hover:bg-black/32 hover:border-[#E5BA6D]/45"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-xs font-sans font-bold tabular-nums px-2 py-0.5 rounded-md ${
                            act ? "bg-[#6B1D2F] text-[#FFFDF8]" : "bg-white/15 text-[#E5BA6D]"
                          }`}
                        >
                          {item.num}
                        </span>
                        <span
                          className={`text-[10.5px] font-sans font-semibold ${
                            act ? "text-[#8B5E3C]" : "text-[#FAF6EE]/88"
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
                            act ? "text-[#4A3D36]" : "text-[#FAF6EE]/92"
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
                    <ArtisanCraftSealIcon className="w-4 h-4 text-[#E5BA6D] shrink-0" />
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
                <AnimatePresence initial={false}>
                  {showHorisInfo && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="px-5 pb-4 pt-1 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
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
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}
