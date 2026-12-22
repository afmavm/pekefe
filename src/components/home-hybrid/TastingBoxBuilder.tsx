"use client";

import React, { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Minus, Plus, RotateCcw, Search, Share2, ShoppingBag, Sparkles, X } from "lucide-react";
import { parseNumericPrice } from "@/utils/productsStorage";

export interface CustomBoxItemPayload {
  product: any;
  variant?: any;
  unitPrice: number;
}

interface TastingBoxBuilderProps {
  products: any[];
  onAddBoxToCart: (items: CustomBoxItemPayload[], boxSize: 4 | 6, discountPct: number) => void;
  onNotify?: (msg: string) => void;
}

interface SelectedSlotEntry {
  slotUid: string;
  productId: string;
  variantKey: string;
}

interface FlightParticle {
  id: string;
  image: string;
  name: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

const CURATED_PRIORITY_KEYWORDS = [
  (n: string) => n.includes("dut pekmezi") && !n.includes("karadut"),
  (n: string) => n.includes("karadut"),
  (n: string) => n.includes("cevizli dut pestili") || n.includes("sade dut pestili"),
  (n: string) => n.includes("köme"),
  (n: string) => n.includes("fasulye"),
  (n: string) => n.includes("horis") || n.includes("peynir helva"),
  (n: string) => n.includes("kuru kaymak") || n.includes("tereya"),
  (n: string) => n.includes("bal"),
];

const BOX_CATEGORY_TABS = [
  { key: "Tümü", label: "Tüm Seçenekler" },
  { key: "Pekmez", label: "Pekmez" },
  { key: "Pestil", label: "Pestil" },
  { key: "Köme", label: "Köme" },
  { key: "Süt", label: "Süt & Horis" },
  { key: "Bal", label: "Bal" },
  { key: "Yöresel", label: "Yöresel & Kiler" },
] as const;

function parseWeightGrams(raw: string): number {
  const clean = raw.replace(/\s*Cam Kavanoz|\s*Vakumlu Paket/gi, "").replace(/\s+/g, " ").trim();
  const m = clean.match(/(\d+(?:[.,]\d+)?)\s*(kg|gr|g)\b/i);
  if (!m) return 999999;
  const num = Number(m[1].replace(",", "."));
  return m[2].toLowerCase() === "kg" ? num * 1000 : num;
}

function getNormalizedVariantLabel(v: any): string {
  if (!v) return "";
  let attrs = v.attributes;
  if (typeof attrs === "string") {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = {};
    }
  }
  const raw = String(attrs?.size || v.size || attrs?.weight || v.weight || attrs?.name || v.name || "")
    .replace(/\s*Cam Kavanoz|\s*Vakumlu Paket/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const m = raw.match(/^(\d+(?:[.,]\d+)?)\s*(kg|gr|g)\b/i);
  if (m) return `${m[1]} ${m[2].toLowerCase() === "kg" ? "kg" : "g"}`;
  return raw;
}

function getProductOptions(product: any) {
  const rawVars = Array.isArray(product?.variants) ? product.variants : [];
  if (rawVars.length === 0) {
    const basePrice =
      Number(product?.numericPrice) ||
      parseNumericPrice(product?.price) ||
      parseNumericPrice(product?.sale_price) ||
      0;
    return [
      {
        key: "base",
        variant: undefined,
        label: "",
        price: basePrice,
        grams: 0,
        inStock: Number(product?.stock) !== 0,
      },
    ];
  }

  return rawVars
    .map((v: any, idx: number) => {
      const label = getNormalizedVariantLabel(v);
      const price =
        parseNumericPrice(v?.price) ||
        Number(product?.numericPrice) ||
        parseNumericPrice(product?.price) ||
        0;
      const key = String(v?.id || label || idx);
      const inStock = Number(v?.stock ?? product?.stock) !== 0;
      return { key, variant: v, label, price, grams: parseWeightGrams(label), inStock };
    })
    .filter((o: any) => o.price > 0 && o.inStock)
    .sort((a: any, b: any) => a.grams - b.grams);
}

function matchesBoxTab(product: any, tabKey: string): boolean {
  if (tabKey === "Tümü") return true;
  const hay = `${product?.category || ""} ${product?.subCategory || ""} ${product?.name || ""}`.toLocaleLowerCase("tr-TR");
  if (tabKey === "Pekmez") return hay.includes("pekmez");
  if (tabKey === "Pestil") return hay.includes("pestil");
  if (tabKey === "Köme") return hay.includes("köme") || hay.includes("kome");
  if (tabKey === "Süt") return hay.includes("süt") || hay.includes("peynir") || hay.includes("horis") || hay.includes("tereya") || hay.includes("kaymak");
  if (tabKey === "Bal") return hay.includes("bal");
  return (
    !hay.includes("pekmez") &&
    !hay.includes("pestil") &&
    !hay.includes("köme") &&
    !hay.includes("kome") &&
    !hay.includes("süt") &&
    !hay.includes("peynir") &&
    !hay.includes("horis") &&
    !hay.includes("tereya") &&
    !hay.includes("kaymak") &&
    !hay.includes("bal")
  );
}

export function TastingBoxBuilder({ products, onAddBoxToCart, onNotify }: TastingBoxBuilderProps) {
  const [boxSize, setBoxSize] = useState<4 | 6>(4);
  const [selectedEntries, setSelectedEntries] = useState<SelectedSlotEntry[]>([]);
  const [activeTab, setActiveTab] = useState<string>("Tümü");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAllCatalog, setShowAllCatalog] = useState<boolean>(false);
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<Record<string, string>>({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [justLandedSlot, setJustLandedSlot] = useState<number | null>(null);
  const [flights, setFlights] = useState<FlightParticle[]>([]);
  const [copied, setCopied] = useState(false);

  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tileImgRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const uidCounterRef = useRef(0);

  // All valid in-stock store products (no artificial 8-item cutoff!)
  const selectableProducts = useMemo(() => {
    const valid = (products || []).filter((p) => {
      if (!p) return false;
      const opts = getProductOptions(p);
      return opts.length > 0;
    });
    if (valid.length === 0) return [];

    const prioritized: any[] = [];
    const seen = new Set<string>();

    for (const matcher of CURATED_PRIORITY_KEYWORDS) {
      const match = valid.find(
        (p) => matcher(String(p.name || "").toLocaleLowerCase("tr-TR")) && !seen.has(String(p.id))
      );
      if (match) {
        seen.add(String(match.id));
        prioritized.push(match);
      }
    }

    for (const p of valid) {
      const id = String(p.id);
      if (!seen.has(id)) {
        seen.add(id);
        prioritized.push(p);
      }
    }
    return prioritized;
  }, [products]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    return selectableProducts.filter((p) => {
      if (!matchesBoxTab(p, activeTab)) return false;
      if (!q) return true;
      const hay = `${p.name || ""} ${p.category || ""}`.toLocaleLowerCase("tr-TR");
      return hay.includes(q);
    });
  }, [selectableProducts, activeTab, searchQuery]);

  const visibleCatalog = useMemo(() => {
    if (showAllCatalog || activeTab !== "Tümü" || searchQuery.trim().length > 0) {
      return filteredCatalog;
    }
    return filteredCatalog.slice(0, 12);
  }, [filteredCatalog, showAllCatalog, activeTab, searchQuery]);

  const productMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const p of selectableProducts) map.set(String(p.id), p);
    return map;
  }, [selectableProducts]);

  const activeSlots = useMemo(() => {
    return selectedEntries
      .slice(0, boxSize)
      .map((entry) => {
        const product = productMap.get(entry.productId);
        if (!product) return null;
        const options = getProductOptions(product);
        const opt = options.find((o: any) => o.key === entry.variantKey) || options[0];
        if (!opt) return null;
        return {
          slotUid: entry.slotUid,
          product,
          option: opt,
        };
      })
      .filter((x): x is { slotUid: string; product: any; option: any } => Boolean(x));
  }, [selectedEntries, boxSize, productMap]);

  const discountPct = boxSize === 6 ? 10 : 5;
  const isFull = activeSlots.length === boxSize;

  const subtotal = activeSlots.reduce((acc, item) => acc + (Number(item.option.price) || 0), 0);
  const discountedUnits = activeSlots.map((item) =>
    Math.max(1, Math.round((Number(item.option.price) || 0) * (1 - discountPct / 100)))
  );
  // Final displayed total equals exact sum of discounted cart line prices (zero 1 TL rounding drift)
  const finalTotal = isFull
    ? discountedUnits.reduce((sum, u) => sum + u, 0)
    : subtotal;

  const triggerFlightToSlot = (product: any, targetSlotIdx: number) => {
    if (typeof window === "undefined") return;
    const srcEl = tileImgRefs.current[String(product.id)];
    const dstEl = slotRefs.current[targetSlotIdx];
    if (!srcEl || !dstEl) return;

    const srcRect = srcEl.getBoundingClientRect();
    const dstRect = dstEl.getBoundingClientRect();
    uidCounterRef.current += 1;
    const fid = `flight-${uidCounterRef.current}`;

    setFlights((prev) => [
      ...prev,
      {
        id: fid,
        image: product.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
        name: product.name || "",
        fromX: srcRect.left + srcRect.width / 2,
        fromY: srcRect.top + srcRect.height / 2,
        toX: dstRect.left + dstRect.width / 2,
        toY: dstRect.top + dstRect.height / 2,
      },
    ]);

    window.setTimeout(() => {
      setFlights((prev) => prev.filter((f) => f.id !== fid));
    }, 820);
  };

  const addSlot = (product: any) => {
    if (activeSlots.length >= boxSize) return;
    const productId = String(product.id);
    const options = getProductOptions(product);
    const chosenKey = selectedVariantByProduct[productId] || options[0]?.key || "base";
    const targetIdx = activeSlots.length;

    triggerFlightToSlot(product, targetIdx);

    setRecentlyAddedId(productId);
    window.setTimeout(() => {
      setRecentlyAddedId((cur) => (cur === productId ? null : cur));
    }, 780);

    // Trigger tray landing ripple right as the gliding product arrives in the slot
    window.setTimeout(() => {
      setJustLandedSlot(targetIdx);
      window.setTimeout(() => {
        setJustLandedSlot((cur) => (cur === targetIdx ? null : cur));
      }, 650);
    }, 560);

    uidCounterRef.current += 1;
    const slotUid = `${productId}-${chosenKey}-${uidCounterRef.current}`;
    setSelectedEntries((prev) => [
      ...prev.slice(0, boxSize),
      { slotUid, productId, variantKey: chosenKey },
    ]);
  };

  const removeLastOfProduct = (productId: string) => {
    setSelectedEntries((prev) => {
      const idx = [...prev].reverse().findIndex((e) => e.productId === productId);
      if (idx === -1) return prev;
      const realIdx = prev.length - 1 - idx;
      return prev.filter((_, i) => i !== realIdx);
    });
  };

  const removeSlotAt = (idx: number) => {
    setSelectedEntries((prev) => prev.filter((_, i) => i !== idx));
  };

  const fillBalanced = () => {
    if (selectableProducts.length === 0) return;
    const next: SelectedSlotEntry[] = [];
    for (let i = 0; i < boxSize; i++) {
      const p = selectableProducts[i % selectableProducts.length];
      const pid = String(p.id);
      const opts = getProductOptions(p);
      const vKey = selectedVariantByProduct[pid] || opts[0]?.key || "base";
      uidCounterRef.current += 1;
      next.push({
        slotUid: `${pid}-${vKey}-auto-${uidCounterRef.current}`,
        productId: pid,
        variantKey: vKey,
      });
    }
    setSelectedEntries(next);
  };

  const handleSizeSwitch = (nextSize: 4 | 6) => {
    setBoxSize(nextSize);
    setSelectedEntries((prev) => prev.slice(0, nextSize));
  };

  const handleAddCompleteBox = () => {
    if (!isFull) return;
    onAddBoxToCart(
      activeSlots.map((item, idx) => ({
        product: item.product,
        variant: item.option.variant,
        unitPrice: discountedUnits[idx],
      })),
      boxSize,
      discountPct
    );
  };

  const handleShareBox = async () => {
    if (activeSlots.length === 0) return;
    const summary = `PEKEFE İspir ${boxSize}'lü Seçki Kutum: ${activeSlots
      .map((s) => (s.option.label ? `${s.product.name} (${s.option.label})` : s.product.name))
      .join(" · ")} — Toplam ₺${finalTotal.toLocaleString("tr-TR")}`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "PEKEFE İspir Seçki Kutum",
          text: summary,
          url: "https://www.pekefe.com/tasarim-onizleme",
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(`${summary} (https://www.pekefe.com)`);
        setCopied(true);
        onNotify?.("Seçki listeniz panoya kopyalandı, paylaşabilirsiniz.");
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // User dismissed native share dialog cleanly
    }
  };

  if (selectableProducts.length === 0) return null;

  return (
    <section
      id="kutu-olustur"
      className="relative py-16 md:py-24 px-5 md:px-12 bg-[#EAE3D2] text-[#261E18] border-y border-[#8B5E3C]/16 scroll-mt-24"
    >
      {/* Document-Body Portal Flying Layer: Spring Launch -> High Arc -> Gentle Glide Landing */}
      {typeof document !== "undefined" &&
        flights.length > 0 &&
        createPortal(
          <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden">
            <AnimatePresence>
              {flights.map((f) => {
                const half = 42;
                const jumpX = f.fromX - half;
                const jumpY = f.fromY - half - 44;
                const midX = f.fromX + (f.toX - f.fromX) * 0.42 - half;
                const arcPeakY = Math.min(f.fromY, f.toY) - half - 115;
                const glideX = f.fromX + (f.toX - f.fromX) * 0.85 - half;
                const glideY = f.toY - half - 26;
                const endX = f.toX - half;
                const endY = f.toY - half;

                return (
                  <motion.div
                    key={f.id}
                    initial={{
                      x: f.fromX - half,
                      y: f.fromY - half,
                      scale: 0.92,
                      rotate: 0,
                      opacity: 1,
                    }}
                    animate={{
                      x: [f.fromX - half, jumpX, midX, glideX, endX],
                      y: [f.fromY - half, jumpY, arcPeakY, glideY, endY],
                      scale: [0.92, 1.28, 1.18, 0.96, 0.82],
                      rotate: [0, -11, -5, 4, 0],
                      opacity: [1, 1, 1, 0.94, 0],
                    }}
                    transition={{
                      duration: 0.76,
                      times: [0, 0.18, 0.52, 0.84, 1],
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="fixed top-0 left-0 w-[84px] h-[84px] rounded-2xl bg-[#FFFDF9] border-2 border-[#C58B32] shadow-[0_22px_40px_rgba(107,29,47,0.34)] flex items-center justify-center p-1.5"
                  >
                    <div className="relative w-full h-full">
                      <Image
                        src={f.image}
                        alt=""
                        fill
                        sizes="84px"
                        className="object-contain mix-blend-multiply"
                      />
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>,
          document.body
        )}

      <div className="max-w-[1320px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">
          <div className="space-y-2.5 max-w-xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-sans font-bold uppercase tracking-[0.18em] text-[#6B1D2F]">
              <Sparkles className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" />
              Kişisel Seçki Tepsisi
            </span>
            <h2
              className="font-display font-bold tracking-[-0.02em] leading-[1.06] text-[#261E18]"
              style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}
            >
              Kendi İspir Kutunuzu Hazırlayın.
            </h2>
            <p className="font-sans text-sm text-[#4A3D36] leading-relaxed">
              Tüm PEKEFE yöresel ürün ailesinden ({selectableProducts.length} çeşit) dilediğiniz {boxSize}&apos;lü seçkiyi ve gramajı oluşturun, tepsi avantajını anında kazanın.
            </p>
          </div>

          {/* 4-slot / 6-slot selector */}
          <div className="inline-flex p-1.5 rounded-2xl bg-[#FAF6EE] border border-[#8B5E3C]/18 self-start md:self-auto shadow-xs">
            {([4, 6] as const).map((sz) => {
              const active = boxSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => handleSizeSwitch(sz)}
                  className={`px-4 py-2 rounded-xl font-sans text-xs font-semibold transition-all cursor-pointer ${
                    active ? "bg-[#6B1D2F] text-[#FFFDF8] shadow-xs" : "text-[#4A3D36] hover:text-[#6B1D2F]"
                  }`}
                >
                  {sz}&apos;lü Tepsi · %{sz === 6 ? 10 : 5} Avantaj
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: Wooden / Linen Tray Slots */}
          <div
            className={`lg:col-span-5 bg-[#FAF7F1] rounded-3xl p-6 border transition-all duration-500 shadow-[0_24px_48px_-16px_rgba(38,30,24,0.12)] lg:sticky lg:top-24 ${
              isFull ? "border-[#C58B32]/55 ring-2 ring-[#C58B32]/20" : "border-[#8B5E3C]/16"
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-sans font-bold text-sm text-[#261E18]">
                    Seçki Kutunuz ({activeSlots.length} / {boxSize})
                  </p>
                  {isFull && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E9C176]/35 text-[#6B1D2F] text-[10px] font-sans font-bold">
                      <Check className="w-3 h-3" />
                      Hazır
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] font-sans text-[#5A403C]/80 mt-0.5">
                  {isFull
                    ? `Kutunuz tamamlandı · %${discountPct} seçki avantajı uygulandı.`
                    : `Tamamlamak için ${boxSize - activeSlots.length} ürün daha seçin.`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fillBalanced}
                  className="text-[11.5px] font-sans font-semibold text-[#6B1D2F] hover:underline cursor-pointer"
                >
                  Örnek Doldur
                </button>
                {activeSlots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedEntries([])}
                    aria-label="Kutuyu sıfırla"
                    className="p-1.5 rounded-full border border-[#8B5E3C]/22 text-[#5A403C] hover:text-[#6B1D2F] hover:border-[#6B1D2F] cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Tray Progress Line */}
            <div className="w-full h-1.5 rounded-full bg-[#EAE0CE] overflow-hidden mb-3.5">
              <motion.div
                className="h-full rounded-full"
                animate={{
                  width: `${Math.round((activeSlots.length / boxSize) * 100)}%`,
                  backgroundColor: isFull ? "#6B1D2F" : "#C58B32",
                }}
                transition={{ type: "spring", stiffness: 220, damping: 26 }}
              />
            </div>

            {/* Tray Visual */}
            <div
              className={`grid gap-3 p-3.5 rounded-2xl bg-[#EAE0CE]/75 border border-[#8B5E3C]/16 ${
                boxSize === 6 ? "grid-cols-3" : "grid-cols-2"
              }`}
            >
              {Array.from({ length: boxSize }).map((_, idx) => {
                const slot = activeSlots[idx];
                const isLanded = justLandedSlot === idx;
                return (
                  <div
                    key={idx}
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    className={`relative aspect-[4/4.3] rounded-xl bg-[#FAF7F1] border flex flex-col items-center justify-center p-2 overflow-hidden transition-colors ${
                      slot
                        ? isLanded
                          ? "border-[#C58B32] shadow-[0_0_0_3px_rgba(197,139,50,0.22)]"
                          : "border-[#8B5E3C]/20 shadow-xs"
                        : "border-dashed border-[#8B5E3C]/28"
                    }`}
                  >
                    {/* Gold Landing Ripple */}
                    <AnimatePresence>
                      {isLanded && (
                        <motion.span
                          key={`ripple-${idx}-${slot?.slotUid}`}
                          initial={{ scale: 0.35, opacity: 0.8 }}
                          animate={{ scale: 1.75, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.65, ease: "easeOut" }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-2 rounded-full border-2 border-[#C58B32]"
                        />
                      )}
                    </AnimatePresence>

                    <AnimatePresence mode="popLayout">
                      {slot ? (
                        <motion.div
                          key={slot.slotUid}
                          initial={{ scale: 0.76, y: -20, opacity: 0 }}
                          animate={{ scale: 1, y: 0, opacity: 1 }}
                          exit={{ scale: 0.68, opacity: 0 }}
                          transition={{
                            delay: flights.length > 0 ? 0.52 : 0.05,
                            type: "spring",
                            stiffness: 290,
                            damping: 19,
                          }}
                          className="w-full h-full flex flex-col items-center justify-between gap-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => removeSlotAt(idx)}
                            aria-label={`${slot.product.name} çıkar`}
                            className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full bg-[#261E18]/80 text-white flex items-center justify-center hover:bg-[#6B1D2F] transition-colors cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <div
                            className={`relative flex-1 w-full rounded-lg bg-[#FFFDF9] border border-[#8B5E3C]/10 flex items-center justify-center p-1 ${
                              boxSize === 6 ? "max-h-[78px]" : "max-h-[108px] sm:max-h-[122px]"
                            }`}
                          >
                            <Image
                              src={slot.product.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                              alt={slot.product.name}
                              fill
                              sizes={boxSize === 6 ? "96px" : "130px"}
                              className="object-contain p-1 mix-blend-multiply drop-shadow-[0_4px_10px_rgba(38,30,24,0.08)]"
                            />
                          </div>
                          <div className="w-full px-0.5 text-center shrink-0">
                            <p className="text-[10.5px] font-sans font-semibold text-[#261E18] line-clamp-2 leading-tight">
                              {slot.product.name}
                            </p>
                            {slot.option.label && (
                              <span className="inline-block mt-0.5 text-[9.5px] font-sans font-bold text-[#6B1D2F]">
                                {slot.option.label}
                              </span>
                            )}
                          </div>
                        </motion.div>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1 text-[#8B5E3C]/50">
                          <span className="text-[10px] font-sans font-bold tabular-nums">0{idx + 1}</span>
                          <Plus className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Pricing & Actions */}
            <div className="mt-5 pt-4 border-t border-[#8B5E3C]/14 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-sans font-medium text-[#4A3D36]">
                  {isFull ? `%${discountPct} Seçki Avantajlı Toplam` : "Seçili Ürün Toplamı"}
                </span>
                <div className="flex items-baseline gap-2">
                  {isFull && subtotal > finalTotal && (
                    <span className="text-xs font-sans tabular-nums line-through text-[#5A403C]/55">
                      ₺{subtotal.toLocaleString("tr-TR")}
                    </span>
                  )}
                  <span className="text-xl font-sans font-bold tabular-nums text-[#261E18]">
                    ₺{finalTotal.toLocaleString("tr-TR")}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!isFull}
                  onClick={handleAddCompleteBox}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#6B1D2F] hover:bg-[#521120] disabled:bg-stone-300 disabled:text-stone-500 text-[#FFFDF8] font-sans text-xs font-semibold tracking-wide transition-all cursor-pointer disabled:cursor-not-allowed active:scale-[0.98] shadow-[0_6px_18px_rgba(107,29,47,0.18)]"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>
                    {isFull ? `${boxSize}'lü Kutuyu Sepete Ekle` : `${boxSize - activeSlots.length} Slot Kaldı`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={activeSlots.length === 0}
                  onClick={handleShareBox}
                  aria-label="Seçkimi paylaş"
                  className="w-11 h-11 rounded-xl border border-[#8B5E3C]/28 flex items-center justify-center text-[#261E18] hover:bg-[#6B1D2F] hover:text-white hover:border-[#6B1D2F] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Filterable Full Store Catalog with Variants & Flying Drop Animations */}
          <div className="lg:col-span-7 space-y-4">
            {/* Search & Category Tabs */}
            <div className="bg-[#FAF7F1] rounded-2xl p-3 border border-[#8B5E3C]/16 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#8B5E3C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Kutu için ürün veya kategori ara (örn. karadut, horis, pestil)..."
                    aria-label="Kutu için ürün ara"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#8B5E3C]/18 text-xs font-sans text-[#261E18] placeholder:text-[#5A403C]/55 focus:outline-none focus:border-[#6B1D2F]"
                  />
                </div>
                <span className="text-[11px] font-sans font-semibold text-[#8B5E3C] tabular-nums shrink-0 px-1">
                  {filteredCatalog.length} seçenek listeleniyor
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {BOX_CATEGORY_TABS.map((tab) => {
                  const isAct = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.key);
                        setShowAllCatalog(false);
                      }}
                      className={`px-3 py-1 rounded-full font-sans text-[11px] font-semibold border transition-all cursor-pointer ${
                        isAct
                          ? "bg-[#6B1D2F] text-[#FFFDF8] border-[#6B1D2F]"
                          : "bg-white/75 text-[#4A3D36] border-[#8B5E3C]/18 hover:border-[#6B1D2F]/45 hover:text-[#6B1D2F]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleCatalog.length === 0 ? (
              <div className="rounded-2xl bg-[#FAF7F1] border border-[#8B5E3C]/16 p-8 text-center space-y-2">
                <p className="font-display font-semibold text-base text-[#261E18]">
                  Aradığınız filtreyle eşleşen ürün bulunamadı.
                </p>
                <p className="font-sans text-xs text-[#5A403C]/75">
                  Diğer İspir kategorilerini görmek için filtreyi sıfırlayabilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("Tümü");
                    setSearchQuery("");
                  }}
                  className="mt-2 inline-flex items-center px-4 py-2 rounded-xl bg-[#6B1D2F] text-white text-xs font-semibold cursor-pointer"
                >
                  Tüm Ürünleri Göster
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {visibleCatalog.map((p) => {
                    const pid = String(p.id);
                    const options = getProductOptions(p);
                    const selectedKey = selectedVariantByProduct[pid] || options[0]?.key || "base";
                    const activeOpt = options.find((o: any) => o.key === selectedKey) || options[0];
                    const countInBox = activeSlots.filter((x) => String(x.product.id) === pid).length;
                    const isJustAdded = recentlyAddedId === pid;

                    return (
                      <motion.div
                        key={pid}
                        layout
                        animate={isJustAdded ? { scale: [1, 0.97, 1.01, 1] } : { scale: 1 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className={`group relative text-left bg-[#FAF7F1] hover:bg-white rounded-2xl p-3.5 border transition-all flex flex-col justify-between gap-2.5 overflow-hidden ${
                          isJustAdded
                            ? "border-[#C58B32] shadow-[0_10px_24px_rgba(197,139,50,0.20)]"
                            : countInBox > 0
                              ? "border-[#6B1D2F]/35 shadow-xs"
                              : "border-[#8B5E3C]/16 hover:border-[#6B1D2F]/40"
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <div
                            ref={(el) => {
                              tileImgRefs.current[pid] = el;
                            }}
                            className="relative w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-xl bg-[#FFFDF9] border border-[#8B5E3C]/16 shadow-[0_4px_12px_rgba(38,30,24,0.04)] shrink-0 p-1 flex items-center justify-center"
                          >
                            <Image
                              src={p.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                              alt={p.name}
                              fill
                              sizes="88px"
                              className="object-contain p-1 mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.08]"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="font-sans font-bold text-[13px] text-[#261E18] line-clamp-2 leading-snug">
                              {p.name}
                            </p>
                            <p className="text-xs font-sans font-bold tabular-nums text-[#6B1D2F] mt-1">
                              ₺{Number(activeOpt.price).toLocaleString("tr-TR")}
                              {activeOpt.label && (
                                <span className="ml-1.5 font-medium text-[#5A403C]/75">· {activeOpt.label}</span>
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Inline Weight / Variant Selector + Animated Add/Remove Stepper */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#8B5E3C]/12">
                          <div className="flex flex-wrap items-center gap-1 min-w-0">
                            {options.slice(0, 3).map((opt: any) => {
                              if (!opt.label) return null;
                              const act = opt.key === activeOpt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() =>
                                    setSelectedVariantByProduct((prev) => ({ ...prev, [pid]: opt.key }))
                                  }
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-sans font-semibold tabular-nums border transition-colors cursor-pointer ${
                                    act
                                      ? "bg-[#261E18] text-white border-[#261E18]"
                                      : "bg-white text-[#4A3D36] border-[#8B5E3C]/22 hover:border-[#6B1D2F]"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                            {countInBox > 0 && (
                              <button
                                type="button"
                                onClick={() => removeLastOfProduct(pid)}
                                aria-label={`${p.name} bir adet çıkar`}
                                className="w-7 h-7 rounded-lg border border-[#8B5E3C]/25 bg-white text-[#261E18] hover:border-[#6B1D2F] hover:text-[#6B1D2F] flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isFull}
                              onClick={() => addSlot(p)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-sans text-[11px] font-semibold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 active:scale-95 ${
                                isJustAdded
                                  ? "bg-[#C58B32] text-[#261E18]"
                                  : "bg-[#6B1D2F] hover:bg-[#521120] text-[#FFFDF8]"
                              }`}
                            >
                              {isJustAdded ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Eklendi</span>
                                </>
                              ) : countInBox > 0 ? (
                                <>
                                  <Plus className="w-3 h-3" />
                                  <span>{countInBox} · Ekle</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3 h-3" />
                                  <span>Kutuya Ekle</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {activeTab === "Tümü" && searchQuery.trim().length === 0 && filteredCatalog.length > 12 && (
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllCatalog((prev) => !prev)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FAF7F1] border border-[#8B5E3C]/24 hover:border-[#6B1D2F] text-xs font-sans font-semibold text-[#261E18] hover:text-[#6B1D2F] transition-colors cursor-pointer"
                    >
                      {showAllCatalog
                        ? "Daha Az Ürün Göster"
                        : `Tüm Çeşitleri Göster (${filteredCatalog.length} Ürün)`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
