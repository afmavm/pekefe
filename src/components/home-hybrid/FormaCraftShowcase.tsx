"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { slugifyTr } from "@/lib/category-utils";

interface FormaCraftShowcaseProps {
  products: any[];
  onQuickAdd: (product: any) => void;
}

const MOBILE_ANATOMY = [
  { title: "Hasavan Keten Bez", text: "Olgun dutlar toprağa değmeden bez üzerinde toplanır." },
  { title: "Güneşle Yoğunlaşma", text: "Dut şırası yüksek ateşte yakılmadan güneşte olgunlaşır." },
  { title: "0 g İlave Şeker", text: "Yalnızca meyvenin kendi doğal şekeri ve kehribar rengi." },
  { title: "Yerli İspir Cevizi", text: "Köme ve tahinli pekmez ritüelinin doğal eşlikçisi." },
];

export function FormaCraftShowcase({ products, onQuickAdd }: FormaCraftShowcaseProps) {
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
      {/* ─── FORMA SECTION 1: CREAM EDITORIAL SPLIT (#F2EDE3) ─── */}
      <section className="bg-[#F2EDE3] text-[#1D1A16] py-20 md:py-28 px-6 md:px-14">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: High-Contrast Serif Headline + Minimal Subcopy + 1px Outlined Pill */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-5"
          >
            <h2
              className="font-display font-bold tracking-[-0.03em] leading-[0.98] text-[#1D1A16]"
              style={{ fontSize: "clamp(2.5rem, 5vw, 4.25rem)" }}
            >
              Gelenek burada
              <br />
              başlar.
            </h2>

            <p className="text-sm sm:text-base text-[#1D1A16]/70 max-w-sm leading-relaxed">
              İspir güneşiyle yoğunlaşan beyaz dut. Aceleye yer yok.
            </p>

            <div className="pt-2">
              <Link
                href="/hikayemiz"
                className="inline-flex items-center px-5 py-2.5 rounded-full border border-[#1D1A16]/65 text-xs font-medium text-[#1D1A16] hover:bg-[#1D1A16] hover:text-[#F2EDE3] transition-colors cursor-pointer"
              >
                Zanaatımızı keşfet
              </Link>
            </div>
          </motion.div>

          {/* Right: Borderless Levitating Subject + Soft Ambient Oval Shadow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-6 flex flex-col items-center justify-center relative"
          >
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="relative w-56 h-72 sm:w-68 sm:h-88 md:w-72 md:h-96"
              style={{ filter: "drop-shadow(0 18px 24px rgba(29,26,22,0.16))" }}
            >
              <Image
                src="/cutouts/pekmez-jar.png"
                alt="PEKEFE İspir Dut Gün Pekmezi"
                fill
                sizes="300px"
                className="object-contain"
              />
            </motion.div>

            {/* Diffused studio contact shadow beneath floating jar */}
            <div
              aria-hidden="true"
              className="mt-2 w-44 sm:w-52 h-5 rounded-full bg-[#1D1A16]/20 blur-md"
            />
          </motion.div>
        </div>

        {/* FORMA centered 3 subtle pagination dots */}
        <div aria-hidden="true" className="mt-14 flex items-center justify-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#1D1A16]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#1D1A16]/25" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#1D1A16]/25" />
        </div>
      </section>

      {/* ─── FORMA SECTION 2: TERRACOTTA OVERHEAD INGREDIENT ANATOMY (#9F3524) ─── */}
      <section className="relative bg-[#9F3524] text-[#F4EFE2] py-20 md:py-28 px-6 md:px-14">
        <div className="max-w-6xl mx-auto">
          <div className="text-center space-y-2.5 max-w-xl mx-auto mb-12 md:mb-16">
            <span className="block text-[10px] font-medium uppercase tracking-[0.22em] text-[#F4EFE2]/70">
              BÖLÜM İKİ
            </span>
            <h2
              className="font-display font-bold tracking-[-0.025em] leading-[1.02] text-white"
              style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.6rem)" }}
            >
              İyiliğinden gelir.
            </h2>
            <p className="text-xs sm:text-sm text-[#F4EFE2]/80">
              İspir beyaz dutu. Keten hasavan bezi. Taş baskı tahin.
            </p>
          </div>

          {/* Center Overhead Bowl Cutout + 45° Hairline Leader Lines (Desktop) */}
          <div className="relative max-w-5xl mx-auto min-h-[340px] md:min-h-[460px] flex items-center justify-center">
            {/* Floating detached mulberry accent (left, below label) */}
            <motion.div
              aria-hidden="true"
              animate={{ y: [0, -8, 0], rotate: [-12, -8, -12] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="hidden md:block absolute top-28 left-2 lg:top-32 lg:left-10 w-24 h-20 pointer-events-none"
              style={{ filter: "drop-shadow(0 16px 20px rgba(0,0,0,0.3))" }}
            >
              <Image src="/cutouts/prop-mulberries.png" alt="" fill sizes="96px" className="object-contain" />
            </motion.div>

            {/* Floating detached walnut accent (right, symmetrically below top-right label) */}
            <motion.div
              aria-hidden="true"
              animate={{ y: [0, 9, 0], rotate: [16, 20, 16] }}
              transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }}
              className="hidden md:block absolute top-28 right-2 lg:top-32 lg:right-10 w-24 h-20 pointer-events-none"
              style={{ filter: "drop-shadow(0 16px 20px rgba(0,0,0,0.3))" }}
            >
              <Image src="/cutouts/prop-walnuts.png" alt="" fill sizes="96px" className="object-contain" />
            </motion.div>

            {/* Hairline SVG Leader Lines Overlay (lg+) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 460"
              className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-20"
              fill="none"
            >
              {/* Top-left leader */}
              <circle cx="385" cy="145" r="3.5" fill="#F4EFE2" />
              <polyline points="385,145 310,92 175,92" stroke="#F4EFE2" strokeWidth="1" strokeOpacity="0.72" />
              {/* Bottom-left leader */}
              <circle cx="365" cy="275" r="3.5" fill="#F4EFE2" />
              <polyline points="365,275 295,355 160,355" stroke="#F4EFE2" strokeWidth="1" strokeOpacity="0.72" />
              {/* Top-right leader */}
              <circle cx="615" cy="145" r="3.5" fill="#F4EFE2" />
              <polyline points="615,145 695,92 835,92" stroke="#F4EFE2" strokeWidth="1" strokeOpacity="0.72" />
              {/* Bottom-right leader (pointing to mulberries/walnuts on rim) */}
              <circle cx="645" cy="310" r="3.5" fill="#F4EFE2" />
              <polyline points="645,310 720,365 855,365" stroke="#F4EFE2" strokeWidth="1" strokeOpacity="0.72" />
            </svg>

            {/* Desktop Callout Labels Positioned at SVG Endpoints */}
            <div className="hidden lg:block absolute top-[46px] left-[24px] w-44 text-right z-30">
              <p className="text-xs font-semibold text-white">Hasavan Keten Bez</p>
              <p className="text-[11px] text-[#F4EFE2]/75">Toprağa değmeden hasat</p>
            </div>
            <div className="hidden lg:block absolute bottom-[78px] left-[16px] w-44 text-right z-30">
              <p className="text-xs font-semibold text-white">0 g İlave Şeker</p>
              <p className="text-[11px] text-[#F4EFE2]/75">Saf dut meyvesi özü</p>
            </div>
            <div className="hidden lg:block absolute top-[46px] right-[24px] w-44 text-left z-30">
              <p className="text-xs font-semibold text-white">Ateşte Yakılmaz</p>
              <p className="text-[11px] text-[#F4EFE2]/75">İspir güneşinde yoğunlaşır</p>
            </div>
            <div className="hidden lg:block absolute bottom-[68px] right-[10px] w-44 text-left z-30">
              <p className="text-xs font-semibold text-white">Yerli İspir Cevizi</p>
              <p className="text-[11px] text-[#F4EFE2]/75">Geleneksel sofra eşlikçisi</p>
            </div>

            {/* Center Overhead Borderless Cutout Bowl */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.65 }}
              className="relative w-64 h-64 sm:w-80 sm:h-80 md:w-[390px] md:h-[390px] z-10"
              style={{ filter: "drop-shadow(0 28px 36px rgba(0,0,0,0.38))" }}
            >
              <Image
                src="/cutouts/bowl-topdown.png"
                alt="Üstten görünüm İspir dut gün pekmezi ve tahin kasesi"
                fill
                sizes="390px"
                className="object-contain"
              />
            </motion.div>
          </div>

          {/* Mobile / Tablet Clean Minimal Callouts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8 lg:hidden">
            {MOBILE_ANATOMY.map((item) => (
              <div key={item.title} className="border-t border-[#F4EFE2]/25 pt-3">
                <p className="text-xs font-semibold text-white">{item.title}</p>
                <p className="text-[11px] text-[#F4EFE2]/80 mt-0.5">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FORMA SECTION 3: MATTE CHARCOAL (#1C1B19) + STRADDLING CREAM ORDER CARD ─── */}
      <section className="bg-[#1C1B19] text-[#F4EFE2] pt-20 md:pt-28">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-2.5">
          <span className="block text-[10px] font-medium uppercase tracking-[0.22em] text-[#F4EFE2]/60">
            BÖLÜM ÜÇ
          </span>
          <h2
            className="font-display font-bold tracking-[-0.025em] leading-[1.02] text-white"
            style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.6rem)" }}
          >
            Bir sonraki hasat sofranızda.
          </h2>
          <p className="text-xs sm:text-sm text-[#F4EFE2]/70">
            Güneşte olgunlaşır. Korumalı ambalajla taze ulaşır.
          </p>
        </div>

        {/* Centered Isolated Cutout on Matte Charcoal */}
        <div className="max-w-4xl mx-auto px-6 py-10 md:py-14 flex justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.65 }}
            className="relative w-64 h-64 sm:w-80 sm:h-80 md:w-[360px] md:h-[360px]"
            style={{ filter: "drop-shadow(0 30px 44px rgba(0,0,0,0.65))" }}
          >
            <Image
              src="/cutouts/kome-cutout.png"
              alt="PEKEFE Geleneksel İspir Cevizli Dut Kömesi"
              fill
              sizes="360px"
              className="object-contain"
            />
          </motion.div>
        </div>

        {/* Charcoal-to-Cream Boundary with Straddling Floating Order Card (Exact FORMA Geometry) */}
        <div className="relative pt-2">
          {/* Bottom Cream Band occupying lower half behind the card */}
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-[#F2EDE3]" />

          <div className="relative z-10 max-w-xl mx-auto px-4 pb-8">
            <div className="bg-[#FAF7F0] text-[#1D1A16] rounded-2xl px-5 py-4 sm:px-6 sm:py-5 border border-[#1D1A16]/10 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.28)] flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
              {/* Mini Borderless Cutout Thumbnail */}
              <div
                className="relative w-16 h-20 shrink-0"
                style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.18))" }}
              >
                <Image
                  src="/cutouts/pekmez-jar.png"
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
                  {flagship?.price && (
                    <p className="text-xs font-mono font-bold text-[#9F3524]">{flagship.price}</p>
                  )}
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-2.5">
                  <Link
                    href={flagshipHref}
                    className="px-4 py-1.5 rounded-full border border-[#1D1A16]/60 text-[11px] font-medium text-[#1D1A16] hover:bg-[#1D1A16] hover:text-white transition-colors cursor-pointer"
                  >
                    İncele
                  </Link>
                  {flagship && (
                    <button
                      type="button"
                      onClick={() => onQuickAdd(flagship)}
                      className="px-5 py-1.5 rounded-full bg-[#9F3524] hover:bg-[#82291b] text-white text-[11px] font-semibold transition-colors cursor-pointer active:scale-95"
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
