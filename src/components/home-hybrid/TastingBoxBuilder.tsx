"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Minus, Plus, RotateCcw, Search, Share2, ShoppingBag, Sparkles, X } from "lucide-react";
import { parseNumericPrice } from "@/utils/productsStorage";
import { getNormalizedVariantLabel, parseWeightGrams } from "@/lib/weight-utils";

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
  const [slotEntries, setSlotEntries] = useState<(SelectedSlotEntry | null)[]>([
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const [activeTab, setActiveTab] = useState<string>("Tümü");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAllCatalog, setShowAllCatalog] = useState<boolean>(false);
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<Record<string, string>>({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [justLandedSlot, setJustLandedSlot] = useState<number | null>(null);
  const [flights, setFlights] = useState<FlightParticle[]>([]);
  const [copied, setCopied] = useState(false);

  // Slot-tap quick picker modal state (eliminates mobile scroll up/down while filling slots)
  const [pickerSlotIdx, setPickerSlotIdx] = useState<number | null>(null);
  const [pickerTab, setPickerTab] = useState<string>("Tümü");
  const [pickerSearch, setPickerSearch] = useState<string>("");
  const [pickerFeedback, setPickerFeedback] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tileImgRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const uidCounterRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setMounted(true);
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (pickerSlotIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerSlotIdx(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [pickerSlotIdx]);

  const scheduleTimeout = (cb: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      cb();
    }, ms);
    timersRef.current.push(id);
  };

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

  const pickerCatalog = useMemo(() => {
    const q = pickerSearch.trim().toLocaleLowerCase("tr-TR");
    return selectableProducts.filter((p) => {
      if (!matchesBoxTab(p, pickerTab)) return false;
      if (!q) return true;
      const hay = `${p.name || ""} ${p.category || ""}`.toLocaleLowerCase("tr-TR");
      return hay.includes(q);
    });
  }, [selectableProducts, pickerTab, pickerSearch]);

  const productMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const p of selectableProducts) map.set(String(p.id), p);
    return map;
  }, [selectableProducts]);

  const resolvedSlots = useMemo(() => {
    return Array.from({ length: boxSize }).map((_, idx) => {
      const entry = slotEntries[idx];
      if (!entry) return null;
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
    });
  }, [slotEntries, boxSize, productMap]);

  const activeSlots = useMemo(() => {
    return resolvedSlots.filter((x): x is { slotUid: string; product: any; option: any } => Boolean(x));
  }, [resolvedSlots]);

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

    scheduleTimeout(() => {
      setFlights((prev) => prev.filter((f) => f.id !== fid));
    }, 820);
  };

  const addSlot = (product: any) => {
    const targetIdx = resolvedSlots.findIndex((s) => s === null);
    if (targetIdx === -1) return;
    const productId = String(product.id);
    const options = getProductOptions(product);
    const chosenKey = selectedVariantByProduct[productId] || options[0]?.key || "base";

    triggerFlightToSlot(product, targetIdx);

    setRecentlyAddedId(productId);
    scheduleTimeout(() => {
      setRecentlyAddedId((cur) => (cur === productId ? null : cur));
    }, 780);

    // Trigger tray landing ripple right as the gliding product arrives in the slot
    scheduleTimeout(() => {
      setJustLandedSlot(targetIdx);
      scheduleTimeout(() => {
        setJustLandedSlot((cur) => (cur === targetIdx ? null : cur));
      }, 650);
    }, 560);

    uidCounterRef.current += 1;
    const slotUid = `${productId}-${chosenKey}-${uidCounterRef.current}`;
    setSlotEntries((prev) => {
      const next = [...prev];
      next[targetIdx] = { slotUid, productId, variantKey: chosenKey };
      return next;
    });
  };

  const openPickerForSlot = (idx: number) => {
    setPickerFeedback(null);
    setPickerSlotIdx(idx);
  };

  const assignProductFromPicker = (product: any) => {
    if (pickerSlotIdx === null) return;
    const targetIdx = pickerSlotIdx;
    const productId = String(product.id);
    const options = getProductOptions(product);
    const chosenKey = selectedVariantByProduct[productId] || options[0]?.key || "base";
    const chosenOpt = options.find((o: any) => o.key === chosenKey) || options[0];

    uidCounterRef.current += 1;
    const slotUid = `${productId}-${chosenKey}-${uidCounterRef.current}`;

    const nextSlots = [...slotEntries];
    nextSlots[targetIdx] = { slotUid, productId, variantKey: chosenKey };
    setSlotEntries(nextSlots);

    setRecentlyAddedId(productId);
    scheduleTimeout(() => {
      setRecentlyAddedId((cur) => (cur === productId ? null : cur));
    }, 700);

    setJustLandedSlot(targetIdx);
    scheduleTimeout(() => {
      setJustLandedSlot((cur) => (cur === targetIdx ? null : cur));
    }, 650);

    // Find next empty slot circularly so user can fill all slots without closing/scrolling
    let nextEmptyIdx: number | null = null;
    for (let offset = 1; offset < boxSize; offset++) {
      const candidate = (targetIdx + offset) % boxSize;
      if (!nextSlots[candidate]) {
        nextEmptyIdx = candidate;
        break;
      }
    }

    const optSuffix = chosenOpt?.label ? ` (${chosenOpt.label})` : "";
    if (nextEmptyIdx === null) {
      setPickerFeedback(`${product.name}${optSuffix} · 0${targetIdx + 1}. bölmeye eklendi — Kutunuz hazır!`);
      scheduleTimeout(() => {
        setPickerSlotIdx(null);
        setPickerFeedback(null);
      }, 280);
    } else {
      setPickerFeedback(`${product.name}${optSuffix} · 0${targetIdx + 1}. bölmeye eklendi. Şimdi 0${nextEmptyIdx + 1}. bölme seçiliyor.`);
      setPickerSlotIdx(nextEmptyIdx);
    }
  };

  const removeLastOfProduct = (productId: string) => {
    setSlotEntries((prev) => {
      for (let i = boxSize - 1; i >= 0; i--) {
        if (prev[i]?.productId === productId) {
          const next = [...prev];
          next[i] = null;
          return next;
        }
      }
      return prev;
    });
  };

  const removeSlotAtIndex = (idx: number) => {
    setSlotEntries((prev) => {
      const next = [...prev];
      next[idx] = null;
      return next;
    });
  };

  const fillBalanced = () => {
    if (selectableProducts.length === 0) return;
    const next: (SelectedSlotEntry | null)[] = [null, null, null, null, null, null];
    for (let i = 0; i < boxSize; i++) {
      const p = selectableProducts[i % selectableProducts.length];
      const pid = String(p.id);
      const opts = getProductOptions(p);
      const vKey = selectedVariantByProduct[pid] || opts[0]?.key || "base";
      uidCounterRef.current += 1;
      next[i] = {
        slotUid: `${pid}-${vKey}-auto-${uidCounterRef.current}`,
        productId: pid,
        variantKey: vKey,
      };
    }
    setSlotEntries(next);
  };

  const handleSizeSwitch = (nextSize: 4 | 6) => {
    setBoxSize(nextSize);
    if (nextSize === 4) {
      setSlotEntries((prev) => prev.map((entry, idx) => (idx < 4 ? entry : null)));
      if (pickerSlotIdx !== null && pickerSlotIdx >= 4) {
        setPickerSlotIdx(0);
      }
    }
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
        scheduleTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // User dismissed native share dialog cleanly
    }
  };

  if (selectableProducts.length === 0) return null;

  return (
    <section
      id="kutu-olustur"
      className="relative py-16 md:py-24 px-5 sm:px-8 lg:px-14 bg-[#EAE3D2] text-[#261E18] border-y border-[#8B5E3C]/16 scroll-mt-24"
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
          <div className="inline-flex p-1.5 rounded-2xl bg-[#FAF6EE] border border-[#8B5E3C]/18 self-start md:self-auto shadow-xs shrink-0 max-w-full">
            {([4, 6] as const).map((sz) => {
              const active = boxSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => handleSizeSwitch(sz)}
                  className={`min-h-[40px] px-3 sm:px-4 py-2 rounded-xl font-sans text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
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
                    : `Bölmeye dokunarak ${boxSize - activeSlots.length} ürün daha seçin.`}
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
                    onClick={() => setSlotEntries([null, null, null, null, null, null])}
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

            {/* Tray Visual — Every slot is directly clickable to pick/change products without scrolling */}
            <div
              className={`grid gap-3 p-3.5 rounded-2xl bg-[#EAE0CE]/75 border border-[#8B5E3C]/16 ${
                boxSize === 6 ? "grid-cols-3" : "grid-cols-2"
              }`}
            >
              {resolvedSlots.map((slot, idx) => {
                const isLanded = justLandedSlot === idx;
                return (
                  <div
                    key={idx}
                    ref={(el) => {
                      slotRefs.current[idx] = el;
                    }}
                    className={`relative aspect-[4/4.3] rounded-xl bg-[#FAF7F1] border flex flex-col items-center justify-center p-2 overflow-hidden transition-all ${
                      slot
                        ? isLanded
                          ? "border-[#C58B32] shadow-[0_0_0_3px_rgba(197,139,50,0.22)]"
                          : "border-[#8B5E3C]/20 shadow-xs hover:border-[#6B1D2F]/45"
                        : "border-dashed border-[#8B5E3C]/32 hover:border-[#6B1D2F]/60 hover:bg-white"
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
                            onClick={(e) => {
                              e.stopPropagation();
                              removeSlotAtIndex(idx);
                            }}
                            aria-label={`${slot.product.name} çıkar`}
                            className="absolute top-1.5 right-1.5 z-10 w-6 h-6 sm:w-5 sm:h-5 rounded-full bg-[#261E18]/80 text-white flex items-center justify-center hover:bg-[#6B1D2F] transition-colors cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openPickerForSlot(idx)}
                            aria-label={`0${idx + 1}. bölmedeki ${slot.product.name} ürününü değiştir`}
                            className="w-full h-full flex flex-col items-center justify-between gap-1.5 text-center cursor-pointer focus:outline-none"
                          >
                            <div
                              className={`relative flex-1 w-full rounded-lg bg-[#FFFDF9] border border-[#8B5E3C]/10 flex items-center justify-center p-1 ${
                                boxSize === 6 ? "max-h-[78px]" : "max-h-[108px] sm:max-h-[122px]"
                              }`}
                            >
                              <Image
                                src={String(slot.product.image || "").trim() || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                                alt={slot.product.name}
                                fill
                                loading="eager"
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
                          </button>
                        </motion.div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openPickerForSlot(idx)}
                          aria-label={`0${idx + 1}. bölmeye ürün seç`}
                          className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#8B5E3C]/75 hover:text-[#6B1D2F] transition-colors cursor-pointer group/slot focus:outline-none"
                        >
                          <span className="text-[10px] font-sans font-bold tabular-nums">0{idx + 1}</span>
                          <span className="w-8 h-8 rounded-full bg-[#FAF0E2] border border-[#8B5E3C]/22 group-hover/slot:bg-[#6B1D2F] group-hover/slot:text-[#FFFDF8] group-hover/slot:border-[#6B1D2F] flex items-center justify-center transition-all">
                            <Plus className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] font-sans font-semibold text-[#6B1D2F]/85 group-hover/slot:text-[#6B1D2F]">
                            Ürün Seç
                          </span>
                        </button>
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
                              src={String(p.image || "").trim() || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                              alt={p.name}
                              fill
                              loading="eager"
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
                                  className={`min-h-[36px] md:min-h-[28px] px-2.5 py-1 md:py-0.5 rounded-md text-[10.5px] font-sans font-semibold tabular-nums border transition-colors cursor-pointer ${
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
                                className="w-10 h-10 md:w-7 md:h-7 rounded-lg border border-[#8B5E3C]/25 bg-white text-[#261E18] hover:border-[#6B1D2F] hover:text-[#6B1D2F] flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5 md:w-3 md:h-3" />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isFull}
                              onClick={() => addSlot(p)}
                              className={`min-h-[40px] md:min-h-[32px] inline-flex items-center gap-1 px-3.5 py-2 md:px-3 md:py-1.5 rounded-lg font-sans text-[11px] font-semibold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 active:scale-95 ${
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

      {/* Slot-Tap Product Picker Sheet/Modal — Scroll-free instant selection */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {pickerSlotIdx !== null && (
              <motion.div
                key="slot-picker-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center sm:p-6"
                role="dialog"
                aria-modal="true"
                aria-labelledby="slot-picker-title"
              >
            {/* Backdrop */}
            <div
              onClick={() => setPickerSlotIdx(null)}
              className="fixed inset-0 bg-[#1B130F]/60 backdrop-blur-[3px] transition-opacity"
              aria-hidden="true"
            />

            {/* Sheet / Dialog Card */}
            <motion.div
              initial={{ opacity: 0, y: 28, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full sm:max-w-2xl max-h-[88dvh] sm:max-h-[84vh] bg-[#FAF7F1] text-[#261E18] rounded-t-3xl sm:rounded-3xl border border-[#8B5E3C]/25 shadow-[0_28px_70px_rgba(20,12,10,0.35)] flex flex-col overflow-hidden"
            >
              {/* Sticky Sheet Header + Live Slot Strip */}
              <div className="px-4 sm:px-6 pt-3.5 pb-3 bg-[#FFFDF8] border-b border-[#8B5E3C]/16 shrink-0 space-y-3">
                {/* Mobile Drag Indicator */}
                <div className="sm:hidden w-10 h-1 rounded-full bg-[#8B5E3C]/25 mx-auto" />

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#6B1D2F] text-[#FFFDF8] text-[10px] font-sans font-bold tabular-nums">
                        0{pickerSlotIdx + 1}. Bölme
                      </span>
                      <span className="text-[11px] font-sans font-semibold text-[#8B5E3C] tabular-nums">
                        {activeSlots.length} / {boxSize} Dolu
                      </span>
                    </div>
                    <h3 id="slot-picker-title" className="font-display font-bold text-lg sm:text-xl text-[#261E18] mt-1">
                      {resolvedSlots[pickerSlotIdx] ? "Bölme Ürününü Değiştirin" : "Kutunuza Ürün Seçin"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickerSlotIdx(null)}
                    aria-label="Ürün seçiciyi kapat"
                    className="w-9 h-9 rounded-full bg-[#FAF0E2] border border-[#8B5E3C]/20 text-[#261E18] hover:bg-[#6B1D2F] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Mini Slot Bar inside sheet — jump to any slot with 1 tap */}
                <div className={`grid gap-1.5 ${boxSize === 6 ? "grid-cols-6" : "grid-cols-4"}`}>
                  {resolvedSlots.map((slot, idx) => {
                    const isActiveTarget = pickerSlotIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPickerSlotIdx(idx)}
                        className={`relative h-12 rounded-xl border p-1 flex items-center gap-1.5 transition-all cursor-pointer text-left ${
                          isActiveTarget
                            ? "bg-[#FFFDF8] border-[#6B1D2F] ring-2 ring-[#6B1D2F]/20"
                            : slot
                              ? "bg-[#FAF0E2]/70 border-[#8B5E3C]/25 hover:border-[#6B1D2F]/50"
                              : "bg-[#EAE0CE]/45 border-dashed border-[#8B5E3C]/30 hover:border-[#6B1D2F]/50"
                        }`}
                      >
                        <span
                          className={`text-[9.5px] font-sans font-bold tabular-nums shrink-0 px-1 rounded ${
                            isActiveTarget ? "text-[#6B1D2F]" : "text-[#8B5E3C]"
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        {slot ? (
                          <div className="relative w-7 h-7 rounded bg-white border border-[#8B5E3C]/12 shrink-0 overflow-hidden">
                            <Image
                              src={String(slot.product.image || "").trim() || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                              alt={slot.product.name}
                              fill
                              sizes="28px"
                              className="object-contain p-0.5 mix-blend-multiply"
                            />
                          </div>
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-[#8B5E3C]/65 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Live Instant Feedback Banner */}
                {pickerFeedback && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#E9C176]/30 border border-[#C58B32]/40 text-[11px] font-sans font-semibold text-[#521120]">
                    <Check className="w-3.5 h-3.5 text-[#6B1D2F] shrink-0" />
                    <span className="truncate">{pickerFeedback}</span>
                  </div>
                )}

                {/* Search & Category Tabs inside Picker */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#8B5E3C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={pickerSearch}
                      onChange={(e) => setPickerSearch(e.target.value)}
                      placeholder="Ürün veya kategori ara (örn. pekmez, pestil, köme, horis)..."
                      aria-label="Seçici içinde ürün ara"
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#8B5E3C]/22 text-xs font-sans text-[#261E18] placeholder:text-[#5A403C]/55 focus:outline-none focus:border-[#6B1D2F]"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                    {BOX_CATEGORY_TABS.map((tab) => {
                      const isAct = pickerTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setPickerTab(tab.key)}
                          className={`px-3 py-1 rounded-full font-sans text-[11px] font-semibold border whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                            isAct
                              ? "bg-[#6B1D2F] text-[#FFFDF8] border-[#6B1D2F]"
                              : "bg-white text-[#4A3D36] border-[#8B5E3C]/18 hover:border-[#6B1D2F]/45"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Scrollable Product List inside Sheet */}
              <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-2.5">
                {pickerCatalog.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-[#8B5E3C]/16 p-8 text-center space-y-2">
                    <p className="font-display font-semibold text-sm text-[#261E18]">
                      Aradığınız kritere uygun ürün bulunamadı.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPickerTab("Tümü");
                        setPickerSearch("");
                      }}
                      className="px-4 py-2 rounded-xl bg-[#6B1D2F] text-white text-xs font-semibold cursor-pointer"
                    >
                      Tüm Ürünleri Göster
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {pickerCatalog.map((p) => {
                      const pid = String(p.id);
                      const options = getProductOptions(p);
                      const selectedKey = selectedVariantByProduct[pid] || options[0]?.key || "base";
                      const activeOpt = options.find((o: any) => o.key === selectedKey) || options[0];
                      const countInBox = activeSlots.filter((x) => String(x.product.id) === pid).length;

                      return (
                        <div
                          key={pid}
                          className={`rounded-2xl bg-white p-3 border transition-all flex flex-col justify-between gap-2.5 ${
                            countInBox > 0 ? "border-[#6B1D2F]/40 shadow-xs" : "border-[#8B5E3C]/16 hover:border-[#6B1D2F]/45"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="relative w-16 h-16 rounded-xl bg-[#FAF7F1] border border-[#8B5E3C]/14 shrink-0 p-1 flex items-center justify-center">
                              <Image
                                src={String(p.image || "").trim() || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                                alt={p.name}
                                fill
                                sizes="64px"
                                className="object-contain p-1 mix-blend-multiply"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-sans font-bold text-[12.5px] text-[#261E18] line-clamp-2 leading-snug">
                                {p.name}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs font-sans font-bold tabular-nums text-[#6B1D2F]">
                                  ₺{Number(activeOpt.price).toLocaleString("tr-TR")}
                                </span>
                                {activeOpt.label && (
                                  <span className="text-[11px] font-sans font-medium text-[#5A403C]/75">
                                    · {activeOpt.label}
                                  </span>
                                )}
                                {countInBox > 0 && (
                                  <span className="ml-auto px-1.5 py-0.5 rounded bg-[#FAF0E2] text-[#6B1D2F] text-[9.5px] font-bold">
                                    Kutuda: {countInBox}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#8B5E3C]/10">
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
                                    className={`min-h-[30px] px-2 py-0.5 rounded-md text-[10px] font-sans font-semibold tabular-nums border transition-colors cursor-pointer ${
                                      act
                                        ? "bg-[#261E18] text-white border-[#261E18]"
                                        : "bg-[#FAF7F1] text-[#4A3D36] border-[#8B5E3C]/22 hover:border-[#6B1D2F]"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() => assignProductFromPicker(p)}
                              className="min-h-[36px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#6B1D2F] hover:bg-[#521120] text-[#FFFDF8] font-sans text-[11px] font-semibold transition-all cursor-pointer active:scale-95 shrink-0 ml-auto"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>0{pickerSlotIdx + 1}&apos;e Seç</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sticky Footer Action Strip */}
              <div className="px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#FFFDF8] border-t border-[#8B5E3C]/16 flex items-center justify-between gap-3 shrink-0">
                <div className="text-xs font-sans">
                  <span className="text-[#5A403C]/80">Kutunuz: </span>
                  <strong className="text-[#261E18] tabular-nums">
                    {activeSlots.length}/{boxSize} · ₺{finalTotal.toLocaleString("tr-TR")}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerSlotIdx(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#261E18] hover:bg-[#6B1D2F] text-[#FFFDF8] font-sans text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isFull ? "Kutuya Dön (Hazır)" : "Seçimi Tamamla"}
                </button>
              </div>
            </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
