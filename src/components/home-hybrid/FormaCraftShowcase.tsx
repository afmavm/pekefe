"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ShoppingBag, ShieldCheck, Sun, Award, Droplets } from "lucide-react";
import { slugifyTr } from "@/lib/category-utils";

interface FormaCraftShowcaseProps {
  products: any[];
  onQuickAdd: (product: any) => void;
}

const ANATOMY_CALLOUTS = [
  {
    id: "hasavan",
    title: "Hasavan Keten Bez",
    desc: "Olgun beyaz dutlar 4 kişinin gerdiği keten beze toprağa değmeden toplanır.",
    position: "lg:top-6 lg:left-0 lg:text-right",
    icon: ShieldCheck,
  },
  {
    id: "gunes",
    title: "Yüksek Ateşsiz Yoğunlaşma",
    desc: "Dut şırası ateşte yakılmaz; İspir yaylasının nemsiz güneşiyle olgunlaşır.",
    position: "lg:top-6 lg:right-0 lg:text-left",
    icon: Sun,
  },
  {
    id: "saf",
    title: "0 g İlave Şeker & Katkı",
    desc: "Kavanozda yalnızca beyaz dutun kendi öz meyve aroması ve kehribar rengi vardır.",
    position: "lg:bottom-6 lg:left-0 lg:text-right",
    icon: Droplets,
  },
  {
    id: "standart",
    title: "TKDK & AB Hijyen Standardı",
    desc: "2014'ten bu yana İlhan Efe mirası, modern kapalı dolum tesisinde izlenebilir seri.",
    position: "lg:bottom-6 lg:right-0 lg:text-left",
    icon: Award,
  },
];

export function FormaCraftShowcase({ products, onQuickAdd }: FormaCraftShowcaseProps) {
  const flagshipProduct = useMemo(() => {
    return (
      products.find((p) => {
        const n = String(p?.name || "").toLocaleLowerCase("tr-TR");
        return n.includes("dut pekmezi") && !n.includes("karadut");
      }) ||
      products[0] ||
      null
    );
  }, [products]);

  const flagshipHref = flagshipProduct
    ? `/urun/${flagshipProduct.slug || slugifyTr(flagshipProduct.name) || flagshipProduct.id}`
    : "/kategoriler";

  return (
    <div className="w-full overflow-hidden">
      {/* ─── BLOCK 1: CREAM EDITORIAL SPLIT (FORMA Section 1) ─── */}
      <section className="bg-[#F2EBDD] text-[#493326] py-16 md:py-24 px-margin-mobile md:px-margin-desktop border-b border-[#8B5E3C]/15">
        <div className="max-w-container-max mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6"
          >
            <span className="inline-block text-xs font-extrabold uppercase tracking-[0.22em] text-[#8E531A]">
              Bölüm 01 · İspir&apos;den Gelen Zanaat
            </span>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.08] tracking-tight text-[#493326]">
              Gelenek aceleye gelmez.
            </h2>
            <p className="text-base sm:text-lg text-[#493326]/80 max-w-lg leading-relaxed">
              Emekli öğretmen <strong>İlhan Efe</strong>&apos;nin İspir topraklarındaki mirasından
              bugüne; her hasatta yalnızca olgun beyaz dutlar, sabır ve güneş.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/hikayemiz"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#493326]/40 text-sm font-bold text-[#493326] hover:bg-[#493326] hover:text-[#F2EBDD] transition-all cursor-pointer"
              >
                <span>Zanaatımızı Keşfet</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/tesisimiz"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold text-[#6b1d2f] hover:underline cursor-pointer"
              >
                Üretim Tesisimiz
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.65 }}
            className="lg:col-span-6 flex justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-lg">
              <div className="relative aspect-[4/3] rounded-[2rem] overflow-hidden shadow-[0_28px_60px_-15px_rgba(73,51,38,0.28)] border border-[#493326]/10">
                <Image
                  src="/ispir-dut-hasadi.png"
                  alt="İspir dut bahçelerinden hasat"
                  fill
                  sizes="(max-width: 768px) 100vw, 520px"
                  className="object-cover"
                />
              </div>
              {/* Secondary overlapping founder portrait badge */}
              <div className="hidden sm:block absolute -bottom-6 -left-6 w-36 h-36 rounded-2xl overflow-hidden shadow-2xl border-4 border-[#F2EBDD]">
                <Image
                  src="/ilhan-efe-baba.jpg"
                  alt="İlhan Efe"
                  fill
                  sizes="144px"
                  className="object-cover object-top"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── BLOCK 2: FULL-BLEED BURGUNDY/TERRACOTTA ANATOMY (FORMA Section 2) ─── */}
      <section className="relative bg-gradient-to-b from-[#6B1D2F] via-[#7A1422] to-[#560C18] text-[#F2EBDD] py-20 md:py-28 px-margin-mobile md:px-margin-desktop">
        <div className="max-w-container-max mx-auto space-y-14">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.25em] text-[#FED488]">
              Bölüm 02 · Saf Anatomi
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-white">
              İçinde ne varsa sadece o.
            </h2>
            <p className="text-sm sm:text-base text-[#F2EBDD]/85 leading-relaxed">
              İspir beyaz dutu. Keten hasavan hasadı. Dağ güneşi. Katkı, glikoz şurubu veya
              kıvam artırıcı yok.
            </p>
          </div>

          {/* Centered Hero Medallion + Radial Leader Lines */}
          <div className="relative max-w-5xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
              {/* Desktop Left Callouts */}
              <div className="hidden lg:flex lg:col-span-4 flex-col justify-between gap-14">
                {ANATOMY_CALLOUTS.filter((_, i) => i % 2 === 0).map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.id} className="text-right space-y-1.5 relative pr-6">
                      <div className="inline-flex items-center justify-end gap-2 text-[#FED488] font-bold text-sm">
                        <span>{item.title}</span>
                        <Icon className="w-4 h-4 shrink-0" />
                      </div>
                      <p className="text-xs text-[#F2EBDD]/80 leading-relaxed">{item.desc}</p>
                      <span
                        aria-hidden="true"
                        className="hidden xl:block absolute top-3 -right-6 w-10 h-[1px] bg-[#FED488]/45"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Center Spotlight Image */}
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.65 }}
                className="lg:col-span-4 flex justify-center"
              >
                <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full p-2 bg-gradient-to-br from-[#FED488]/45 via-[#C58B32]/20 to-transparent shadow-[0_32px_70px_rgba(0,0,0,0.45)]">
                  <div className="relative w-full h-full rounded-full overflow-hidden border-2 border-[#FED488]/40 bg-white">
                    <Image
                      src="/pekefe-dut-pekmezi-kavanoz-tr.jpg"
                      alt="PEKEFE Geleneksel İspir Dut Gün Pekmezi"
                      fill
                      sizes="320px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </motion.div>

              {/* Desktop Right Callouts */}
              <div className="hidden lg:flex lg:col-span-4 flex-col justify-between gap-14">
                {ANATOMY_CALLOUTS.filter((_, i) => i % 2 === 1).map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.id} className="text-left space-y-1.5 relative pl-6">
                      <div className="inline-flex items-center gap-2 text-[#FED488] font-bold text-sm">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.title}</span>
                      </div>
                      <p className="text-xs text-[#F2EBDD]/80 leading-relaxed">{item.desc}</p>
                      <span
                        aria-hidden="true"
                        className="hidden xl:block absolute top-3 -left-6 w-10 h-[1px] bg-[#FED488]/45"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile / Tablet 2x2 Grid Callouts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10 lg:hidden">
              {ANATOMY_CALLOUTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-white/10 border border-white/15 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-[#FED488] font-bold text-sm">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs text-[#F2EBDD]/85 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ─── BLOCK 3: MATTE CHARCOAL HIGHLAND REVEAL + FLOATING ORDER CARD (FORMA Section 3) ─── */}
      <section className="relative bg-[#1D1C1A] text-[#F2EBDD] pt-20 pb-24 md:py-28 px-margin-mobile md:px-margin-desktop">
        <div className="max-w-container-max mx-auto space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.25em] text-[#C58B32]">
              Bölüm 03 · Yayla Mikroklimasından Sofranıza
            </span>
            <h2 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-white">
              Doğal ortamında, zamanında hazır.
            </h2>
            <p className="text-sm sm:text-base text-[#F2EBDD]/75 leading-relaxed">
              Pazartesi–Perşembe 14:00&apos;e kadar verilen siparişler aynı gün korumalı ambalajla
              kargoya teslim edilir.
            </p>
          </div>

          {/* Highland Window Gallery Reveal */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="relative aspect-[16/10] rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
              <Image
                src="/ispir-manzara-hero.png"
                alt="İspir Kaçkar etekleri doğal bahçe coğrafyası"
                fill
                sizes="(max-width: 768px) 100vw, 450px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#FED488]">
                  İspir Vadisi · Erzurum
                </p>
                <p className="font-display text-xl font-bold text-white">2200 Metre Doğal Ekosistem</p>
              </div>
            </div>

            <div className="relative aspect-[16/10] rounded-3xl overflow-hidden border border-white/15 shadow-2xl">
              <Image
                src="/ispir-modern-tesis.png"
                alt="PEKEFE TKDK ve AB standartlı modern üretim tesisi"
                fill
                sizes="(max-width: 768px) 100vw, 450px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-5 left-5 right-5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#FED488]">
                  Hijyen &amp; Kalite Güvencesi
                </p>
                <p className="font-display text-xl font-bold text-white">Modern Kapalı Dolum Hattı</p>
              </div>
            </div>
          </div>

          {/* Floating Cream/White Quick Order Card */}
          {flagshipProduct && (
            <div className="max-w-3xl mx-auto bg-[#FFFDF9] text-[#493326] rounded-[2rem] p-5 sm:p-7 shadow-[0_30px_70px_rgba(0,0,0,0.45)] border border-[#8B5E3C]/20 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4 sm:gap-5 w-full sm:w-auto min-w-0">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-slate-100 border border-[#8B5E3C]/20 shrink-0">
                  <Image
                    src={flagshipProduct.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                    alt={flagshipProduct.name}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[#6B1D2F]">
                    Amiral Mahsul
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#493326] line-clamp-2">
                    {flagshipProduct.name}
                  </h3>
                  <p className="font-mono font-black text-lg text-[#6B1D2F]">
                    {flagshipProduct.price}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full sm:w-auto justify-end">
                <Link
                  href={flagshipHref}
                  className="flex-1 sm:flex-none text-center px-5 py-3 rounded-full border border-[#493326]/30 text-xs font-bold text-[#493326] hover:bg-[#493326] hover:text-white transition-all cursor-pointer whitespace-nowrap"
                >
                  İncele
                </Link>
                <button
                  type="button"
                  onClick={() => onQuickAdd(flagshipProduct)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#6B1D2F] hover:bg-[#521422] text-white text-xs font-extrabold shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Sepete Ekle</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
