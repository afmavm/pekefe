"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Check } from "lucide-react";
import { parseNumericPrice } from "@/utils/productsStorage";
import { HarvestSparkleIcon, ProtectedShippingIcon } from "@/components/ui/PekefeArtisanIcons";

const MEASURE_REGEX = /\b\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt|l|adet|paket|kavanoz)\b/i;

function normalizeUnitText(raw: string): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  const upper = s.toLocaleUpperCase("tr-TR");
  if (upper === "KG" || upper === "KILOGRAM") return "1 Kg";
  if (upper === "ADET" || upper === "AD") return "1 Adet";
  if (upper === "PKT" || upper === "PAKET") return "1 Paket";
  if (upper === "LT" || upper === "LITRE") return "1 Lt";
  if (upper === "GR" || upper === "GRAM") return "Gram";
  return s;
}

function resolveProductMeasure(product: any): { measure: string; variant: any | null } {
  if (!product) return { measure: "", variant: null };

  // 1. Varyant varsa varsayılan / fiyatı eşleşen varyantın gramajını al
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length > 0) {
    const baseNum = product.numericPrice || parseNumericPrice(product.price) || 0;
    const matchedVar =
      variants.find((v: any) => parseNumericPrice(v?.price) === baseNum) || variants[0];
    if (matchedVar) {
      let vAttrs = matchedVar.attributes;
      if (typeof vAttrs === "string") {
        try {
          vAttrs = JSON.parse(vAttrs);
        } catch {
          vAttrs = {};
        }
      }
      const rawVarLabel = String(
        vAttrs?.size ||
          vAttrs?.gramaj ||
          vAttrs?.weight ||
          matchedVar.size ||
          matchedVar.weight ||
          matchedVar.name ||
          ""
      ).trim();
      if (rawVarLabel) {
        return { measure: rawVarLabel, variant: matchedVar };
      }
    }
  }

  // 2. Ürün attributes veya weight + unit alanları
  let attrs = product.attributes;
  if (typeof attrs === "string") {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = {};
    }
  }
  const attrMeasure = String(
    attrs?.gramaj || attrs?.weight || attrs?.size || attrs?.olcu || ""
  ).trim();
  if (attrMeasure) {
    return { measure: attrMeasure, variant: null };
  }

  if (product.weight && Number(product.weight) > 0) {
    const u = String(product.unit || "gr").trim();
    const uClean = u.toLocaleLowerCase("tr-TR") === "kg" ? "kg" : u.toLocaleLowerCase("tr-TR") === "g" ? "gr" : u;
    return { measure: `${product.weight} ${uClean}`, variant: null };
  }

  // 3. Meta veya ürün adında geçen gramaj/ölçü (örn. "800 gr", "1 kg", "500 g")
  const metaMatch = String(product.meta || "").match(MEASURE_REGEX);
  if (metaMatch) return { measure: metaMatch[0].trim(), variant: null };

  const nameMatch = String(product.name || "").match(MEASURE_REGEX);
  if (nameMatch) return { measure: nameMatch[0].trim(), variant: null };

  // 4. Birim alanı (KG / ADET / PKT)
  if (product.unit) {
    return { measure: normalizeUnitText(product.unit), variant: null };
  }

  return { measure: "1 Adet", variant: null };
}

function formatCleanBundleItemName(rawName: string): string {
  const s = String(rawName || "").trim();
  if (!s) return "";
  // Uzun SEO eklerini (– / - sonrası) ve baştaki tekrar eden "PEKEFE " önekini sadeleştir
  const withoutBrand = s.replace(/^PEKEFE\s+/i, "").trim();
  const beforeDash = withoutBrand.split(/\s+[–—-]\s+/)[0]?.trim();
  return beforeDash || withoutBrand;
}

const BUNDLE_DEFINITIONS = [
  {
    id: "bundle-kahvalti",
    eyebrow: "Sabahların en özel ritüeli",
    title: "İspir Kahvaltı Sofrası",
    badge: "En Çok Tercih Edilen",
    discountPct: 10,
    matchers: [
      { label: "İspir Dut Gün Pekmezi", test: (n: string) => n.includes("dut pekmezi") && !n.includes("karadut") },
      { label: "İspir Kuru Kaymak", test: (n: string) => n.includes("kuru kaymak") },
      { label: "İspir Peynir Helvası (Horis)", test: (n: string) => n.includes("horis") },
      { label: "İspir Yayla Tereyağı", test: (n: string) => n.includes("yayla tereya") },
    ],
  },
  {
    id: "bundle-kis-enerji",
    eyebrow: "Katkısız & ilave şekersiz",
    title: "İspir Kış & İkram Paketi",
    badge: "Kış Favorisi",
    discountPct: 10,
    matchers: [
      { label: "İspir Dut Gün Pekmezi", test: (n: string) => n.includes("dut pekmezi") && !n.includes("karadut") },
      { label: "Tek Çekim Cevizli Köme", test: (n: string) => n.includes("tek çekim") && n.includes("köme") },
      { label: "Sade Dut Pestili", test: (n: string) => n.includes("sade dut pestili") },
      { label: "İspir Ceviz İçi", test: (n: string) => n.includes("ceviz içi") },
    ],
  },
  {
    id: "bundle-peynir",
    eyebrow: "Yayla sütünden olgunlaşmış",
    title: "Erzurum Peynir Seçkisi",
    badge: "Yöresel Seçki",
    discountPct: 10,
    matchers: [
      { label: "Geleneksel Civil Peynir", test: (n: string) => n.includes("civil peynir") && !n.includes("göğermiş") },
      { label: "Göğermiş Peynir", test: (n: string) => n.includes("göğermiş") },
      { label: "Geleneksel Eski Kaşar", test: (n: string) => n.includes("eski kaşar") },
      { label: "İspir Köy (Yayık) Tereyağı", test: (n: string) => n.includes("köy") && n.includes("tereya") },
    ],
  },
  {
    id: "bundle-kiler",
    eyebrow: "Çoruh Vadisi'nden mutfağınıza",
    title: "İspir Yöresel Kiler Paketi",
    badge: "Yayla Kiler Seçkisi",
    discountPct: 10,
    matchers: [
      { label: "Coğrafi İşaretli İspir Fasulyesi", test: (n: string) => n.includes("fasulye") },
      { label: "İspir Dağ Reyhanı", test: (n: string) => n.includes("reyhan") },
      { label: "İspir Tatlı Aşma (Kayısı)", test: (n: string) => n.includes("tatlı aşma") },
      { label: "İspir Dut Kurusu", test: (n: string) => n.includes("dut kurusu") && !n.includes("karadut") },
    ],
  },
];

export function IspirBundlesSection({
  products = [],
  onAddBundle,
  theme = "classic",
}: {
  products?: any[];
  onAddBundle?: (bundle: any) => void;
  theme?: "classic" | "editorial";
}) {
  const isEd = theme === "editorial";
  const [sectionActive, setSectionActive] = useState(true);
  const [adminBundles, setAdminBundles] = useState<any[] | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/bundles", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!mounted || !data) return;
        if (typeof data.active === "boolean") setSectionActive(data.active);
        if (Array.isArray(data.bundles) && data.bundles.length > 0) {
          setAdminBundles(data.bundles);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const resolvedBundles = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return [];

    // 1. Eğer admin panelinden paket tanımlandıysa onları canlı katalogla eşleştir
    if (Array.isArray(adminBundles) && adminBundles.length > 0) {
      const byId = new Map(products.map((p) => [String(p.id), p]));
      return adminBundles
        .filter((b) => b && b.active !== false && Array.isArray(b.productIds))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((def) => {
          const matchedItems = def.productIds
            .map((pid: string) => byId.get(String(pid)))
            .filter(Boolean)
            .map((found: any) => {
              const { measure, variant } = resolveProductMeasure(found);
              return {
                product: found,
                label: formatCleanBundleItemName(found.name),
                measure,
                variant,
                unitPrice:
                  (variant && parseNumericPrice(variant.price)) ||
                  found.numericPrice ||
                  parseNumericPrice(found.price) ||
                  0,
              };
            });

          if (matchedItems.length < 2) return null;

          const discountPct = Math.min(60, Math.max(0, Number(def.discountPct) || 0));
          const originalTotal = matchedItems.reduce((sum: number, item: any) => sum + item.unitPrice, 0);
          const discountedTotal = Math.round(originalTotal * (1 - discountPct / 100));
          const savings = Math.max(0, originalTotal - discountedTotal);

          return {
            ...def,
            discountPct,
            items: matchedItems,
            originalTotal,
            discountedTotal,
            savings,
          };
        })
        .filter(Boolean);
    }

    // 2. Henüz admin kaydı yoksa varsayılan 4 PEKEFE paketini eşleştir
    return BUNDLE_DEFINITIONS.map((def) => {
      const matchedItems = [];
      for (const m of def.matchers) {
        const found = products.find((p) => {
          const lower = String(p.name || "").toLocaleLowerCase("tr-TR");
          return m.test(lower);
        });
        if (found) {
          const { measure, variant } = resolveProductMeasure(found);
          const unitPrice =
            (variant && parseNumericPrice(variant.price)) ||
            found.numericPrice ||
            parseNumericPrice(found.price) ||
            0;
          matchedItems.push({
            product: found,
            label: m.label,
            measure,
            variant,
            unitPrice,
          });
        }
      }

      if (matchedItems.length < 2) return null;

      const originalTotal = matchedItems.reduce((sum, item) => sum + item.unitPrice, 0);
      const discountedTotal = Math.round(originalTotal * (1 - def.discountPct / 100));
      const savings = Math.max(0, originalTotal - discountedTotal);

      return {
        ...def,
        items: matchedItems,
        originalTotal,
        discountedTotal,
        savings,
      };
    }).filter(Boolean);
  }, [products, adminBundles]);

  if (!sectionActive || resolvedBundles.length === 0) return null;

  return (
    <section
      id="paketler"
      className={
        isEd
          ? "relative z-10 py-14 md:py-20 bg-[#F2EDE3] text-[#1D1A16] border-b border-[#1D1A16]/10 scroll-mt-24"
          : "relative z-10 py-12 md:py-16 bg-gradient-to-b from-[#FAF5EC] via-[#FDFBF7] to-[#FAF5EC] border-y border-[#8B5E3C]/15 scroll-mt-24"
      }
    >
      <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop space-y-8 md:space-y-10">
        {/* Warm Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2.5">
            <span
              className={
                isEd
                  ? "inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.2em] text-[#9F3524]"
                  : "group pekefe-medallion-seal inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#9A5B13]/20 text-[11px] font-bold uppercase tracking-[0.18em] text-[#9A5B13] shadow-[0_1px_6px_rgba(154,91,19,0.06)]"
              }
            >
              <span className="w-5 h-5 rounded-full bg-[#FBF0DF] flex items-center justify-center">
                <HarvestSparkleIcon className="w-3.5 h-3.5" />
              </span>
              <span>İspir&apos;den Hazır Sofralar</span>
            </span>
            <h2
              className={
                isEd
                  ? "font-display text-2xl sm:text-3xl md:text-4xl font-bold text-[#1D1A16] leading-tight"
                  : "font-display-lg text-2xl sm:text-3xl md:text-4xl font-bold text-[#5D1924] leading-tight"
              }
            >
              Özenle Eşleştirilmiş Yöresel Paketler
            </h2>
            <p className={isEd ? "text-xs sm:text-sm text-[#1D1A16]/75 max-w-xl leading-relaxed" : "text-xs sm:text-sm text-[#5a403c] max-w-xl leading-relaxed"}>
              Birbirini tamamlayan hakiki İspir lezzetlerini tek tıkla sepetinize ekleyin; paket avantajıyla sofranızı eksiksiz kurun.
            </p>
          </div>

          <div className="group relative overflow-hidden inline-flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-full bg-[#FAF7F0] border border-[#1D1A16]/15 text-xs font-semibold text-[#1D1A16] shadow-xs hover:border-[#9F3524]/45 transition-all w-fit">
            <span className="pekefe-medallion-sheen" />
            <span className="relative z-10 w-8 h-8 rounded-full bg-[#EAE3D2] border border-[#1D1A16]/10 flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110">
              <ProtectedShippingIcon className="w-4 h-4" />
            </span>
            <span className="relative z-10">5.000 ₺ üzeri ücretsiz korumalı kargo</span>
          </div>
        </div>

        {/* 4 Warm Artisanal Bundle Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {resolvedBundles.map((bundle) => (
            <div
              key={bundle.id}
              className={
                isEd
                  ? "group bg-[#FAF7F0] rounded-3xl border border-[#1D1A16]/12 hover:border-[#9F3524]/45 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between overflow-hidden"
                  : "group bg-[#FFFDF9] rounded-2xl border border-[#8B5E3C]/20 hover:border-[#610000]/40 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between overflow-hidden"
              }
            >
              <div>
                {/* Top Badge Strip (Fotoğrafların üstüne binmeden temiz görünüm) */}
                <div className={isEd ? "px-4 pt-3.5 pb-2 bg-[#EAE3D2]/60 flex items-center justify-between gap-2" : "px-3.5 pt-3 pb-2 bg-[#F6EFE4]/70 flex items-center justify-between gap-2"}>
                  <span className={isEd ? "inline-flex items-center px-2.5 py-1 rounded-full bg-[#1D1A16] text-[#FAF7F0] text-[10px] font-mono font-semibold uppercase tracking-wider truncate" : "inline-flex items-center px-2.5 py-1 rounded-full bg-[#610000] text-white text-[10px] font-bold uppercase tracking-wider shadow-xs truncate"}>
                    {bundle.badge}
                  </span>
                  {bundle.savings > 0 && (
                    <span className={isEd ? "shrink-0 px-2.5 py-1 rounded-full bg-[#9F3524] text-white text-[10px] font-mono font-bold" : "shrink-0 px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shadow-xs"}>
                      -%{bundle.discountPct}
                    </span>
                  )}
                </div>

                {/* 2x2 Real Product Photo Collage (object-contain ile kırpma yok) */}
                <div className={isEd ? "px-3.5 pb-3 bg-[#EAE3D2]/60 border-b border-[#1D1A16]/10" : "px-3 pb-3 bg-[#F6EFE4]/70 border-b border-[#8B5E3C]/10"}>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl overflow-hidden">
                    {bundle.items.slice(0, 4).map((item: any, idx: number) => (
                      <div key={item.product.id || idx} className="relative aspect-square bg-white rounded-lg overflow-hidden border border-[#8B5E3C]/10">
                        <Image
                          src={item.product.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                          alt={item.label}
                          fill
                          sizes="(max-width: 768px) 45vw, 15vw"
                          className="object-contain p-1.5 group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bundle Details */}
                <div className="p-5 space-y-3">
                  <div>
                    <p className={isEd ? "font-display italic text-xs text-[#9F3524] font-medium" : "font-serif italic text-xs text-[#9A5B13] font-medium"}>
                      {bundle.eyebrow}
                    </p>
                    <h3 className={isEd ? "font-display text-lg font-bold text-[#1D1A16] mt-0.5 leading-snug" : "font-display-lg text-lg font-bold text-[#5D1924] mt-0.5 leading-snug"}>
                      {bundle.title}
                    </h3>
                  </div>

                  {/* Included Items Checklist — Net Ürün Adı + Gramaj / Ölçü Birimi */}
                  <ul className="space-y-2 pt-1">
                    {bundle.items.map((item: any) => (
                      <li key={item.product.id} className="flex items-start justify-between gap-2 text-xs text-[#4A2F26]">
                        <span className="flex items-start gap-1.5 min-w-0">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <Link
                            href={`/urun/${item.product.id}`}
                            className="hover:text-[#9F3524] hover:underline leading-snug font-medium"
                          >
                            {item.label}
                          </Link>
                        </span>
                        {item.measure && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[#EAE3D2]/80 border border-[#1D1A16]/12 text-[10px] font-mono font-semibold text-[#493326] whitespace-nowrap mt-0.5">
                            {item.measure}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Price & 1-Click Add Bundle CTA */}
              <div className="px-5 pb-5 pt-3 border-t border-[#1D1A16]/10 bg-[#F2EDE3]/50 space-y-3">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    {bundle.originalTotal > bundle.discountedTotal && (
                      <span className="block text-xs text-slate-400 line-through font-semibold">
                        ₺{bundle.originalTotal.toLocaleString("tr-TR")}
                      </span>
                    )}
                    <span className={isEd ? "text-xl font-mono font-bold text-[#1D1A16]" : "text-xl font-black text-[#610000]"}>
                      ₺{bundle.discountedTotal.toLocaleString("tr-TR")}
                    </span>
                  </div>
                  {bundle.savings > 0 && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-full">
                      ₺{bundle.savings.toLocaleString("tr-TR")} kazanç
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onAddBundle?.(bundle)}
                  className={
                    isEd
                      ? "w-full py-3 px-4 rounded-full bg-[#9F3524] hover:bg-[#82291b] text-white text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                      : "w-full py-3 px-4 rounded-xl bg-[#610000] hover:bg-[#7d1212] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 whitespace-nowrap shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                  }
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>Paketi Sepete Ekle</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
