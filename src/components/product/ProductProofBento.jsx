"use client";

import { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Archive, ChevronDown, Leaf, MapPin, ShieldCheck, Sparkles, Utensils } from "lucide-react";
import { getProductDetailProfile, getProductFaqList } from "@/lib/product-detail-pillars";

/**
 * ProductProofBento
 * Tabless above-the-fold proof cards + objection-handling FAQ accordion
 * matching the PEKEFE Brand Constitution & server-side FAQPage JSON-LD 1:1.
 */
export function ProductProofBento({
  product,
  ingredientsText,
  specificationsList = [],
  usageGuideText,
}) {
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  if (!product) return null;

  const profile = getProductDetailProfile(product);
  const faqs = getProductFaqList(product);

  const originSpec =
    specificationsList.find((s) => /menşei|köken/i.test(s?.key || ""))?.value ||
    product?.attributes?.specsMaterial ||
    "Erzurum / İspir";
  const methodSpec =
    specificationsList.find((s) => /yöntem|hazırlama|fermantasyon|kurutma/i.test(s?.key || ""))?.value ||
    profile.defaultSpecMethod;

  const stripTags = (val) =>
    String(val || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const rawMethodBody = stripTags(profile.pillars[2]?.desc || "");
  const methodBody =
    rawMethodBody && rawMethodBody.toLowerCase() !== stripTags(methodSpec).toLowerCase()
      ? rawMethodBody
      : stripTags(profile.defaultStoryFallback) ||
        "Geleneksel yöntemlere sadık, katkısız ve özenle işlenmiş yöresel üretim.";

  const storageBody = stripTags(
    profile.storageGuidance ||
      usageGuideText ||
      "Serin, kuru ve doğrudan güneş ışığı almayan ortamda muhafaza ediniz."
  ).replace(/^(?:Saklama\s*Koşulları|Tüketim\s*Önerileri)\s*:\s*/i, "");

  const bentoCards = [
    {
      Icon: MapPin,
      eyebrow: "Coğrafi Köken",
      title: originSpec,
      body:
        product?.altitude || product?.attributes?.altitude
          ? `${product?.altitude || product?.attributes?.altitude} rakım · ${
              product?.harvestSeason || product?.attributes?.harvestSeason || "Sezon Hasadı"
            }`
          : "Çoruh Vadisi temiz yayla ekosistemi",
    },
    {
      Icon: Sparkles,
      eyebrow: profile.specMethodLabel,
      title: methodSpec,
      body: methodBody,
    },
    {
      Icon: Leaf,
      eyebrow: "Saflık & İçerik",
      title: ingredientsText || profile.defaultIngredients,
      body: "Koruyucu, renklendirici ve glikoz şurubu içermez.",
    },
    {
      Icon: Archive,
      eyebrow: "Saklama & Servis",
      title: profile.storageGuidance ? "Doğal Tazelik Rehberi" : "Oda / Serin Ortam Muhafazası",
      body: storageBody,
    },
  ];

  return (
    <section aria-label="Ürün kanıt özeti ve sık sorulan sorular" className="mb-16 space-y-10">
      {/* 4-Card Tabless Bento Strip */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C58B32] block">
              Doğrulanmış Ürün Özeti
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#493326] dark:text-[#F2EBDD] tracking-tight">
              Tek Bakışta Menşei, Yöntem ve Muhafaza
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[#F2EBDD] dark:bg-[#2C1D15] border border-[#B69A76]/40 text-[#493326] dark:text-[#E9DECA]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" />
            <span>TR-25-K-006126 İşletme Kayıtlı</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {bentoCards.map(({ Icon, eyebrow, title, body }) => (
            <div
              key={eyebrow}
              onPointerMove={(e) => {
                if (e.pointerType !== "mouse") return;
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--bx", `${((e.clientX - r.left) / Math.max(1, r.width)) * 100}%`);
                e.currentTarget.style.setProperty("--by", `${((e.clientY - r.top) / Math.max(1, r.height)) * 100}%`);
              }}
              className="group relative overflow-hidden rounded-2xl p-4 sm:p-5 bg-[#FDFAF5] dark:bg-[#241B15] border border-[#B69A76]/35 flex flex-col justify-between gap-3 shadow-xs hover:border-[#C58B32]/65 hover:-translate-y-0.5 transition-[border-color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  background:
                    "radial-gradient(240px circle at var(--bx, 50%) var(--by, 50%), rgba(197, 139, 50, 0.14), transparent 72%)",
                }}
              />
              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#C58B32]">
                    {eyebrow}
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#F2EBDD] dark:bg-[#1E150F] border border-[#B69A76]/30 flex items-center justify-center text-[#493326] dark:text-[#C58B32] shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="font-sans text-sm font-bold text-[#493326] dark:text-[#F2EBDD] leading-snug">
                  {title}
                </h3>
              </div>
              <p className="relative z-10 text-xs text-[#292A28]/75 dark:text-[#E9DECA]/80 leading-relaxed">
                {body}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Micro-FAQ Accordion (Synced with FAQPage Schema) */}
      {faqs.length > 0 && (
        <MotionConfig reducedMotion="user">
          <div className="rounded-3xl p-5 sm:p-7 bg-[#FDFAF5] dark:bg-[#241B15] border border-[#B69A76]/35 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#493326] text-[#F2EBDD] flex items-center justify-center shrink-0">
                <Utensils className="w-4 h-4 text-[#C58B32]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#493326] dark:text-[#F2EBDD]">
                  Merak Edilenler &amp; Kullanım Notları
                </h2>
                <p className="text-xs text-[#292A28]/70 dark:text-[#E9DECA]/75">
                  Bu ürüne özel tüketim, saklama ve gönderim yanıtları
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#B69A76]/25">
              {faqs.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className="py-1">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      className="w-full min-h-[48px] py-3 flex items-center justify-between gap-4 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C58B32] rounded-xl px-1"
                    >
                      <span className="text-sm font-bold text-[#493326] dark:text-[#F2EBDD] group-hover:text-[#C58B32] transition-colors">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#C58B32] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key="faq-body"
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="pb-3.5 px-1 text-xs sm:text-sm text-[#292A28]/85 dark:text-[#E9DECA]/85 leading-relaxed"
                        >
                          {item.a}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </MotionConfig>
      )}
    </section>
  );
}
