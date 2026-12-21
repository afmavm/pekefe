"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Plus, RotateCcw, Share2, ShoppingBag, Sparkles, X } from "lucide-react";

interface TastingBoxBuilderProps {
  products: any[];
  onAddBoxToCart: (items: { product: any; unitPrice: number }[], boxSize: 4 | 6, discountPct: number) => void;
  onNotify?: (msg: string) => void;
}

const CURATED_HINTS = [
  { key: "dut-pekmezi", label: "Dut Gün Pekmezi", test: (n: string) => n.includes("dut pekmezi") && !n.includes("karadut") },
  { key: "karadut", label: "Karadut Pekmezi", test: (n: string) => n.includes("karadut") },
  { key: "yaprak-pestil", label: "Yaprak Dut Pestili", test: (n: string) => n.includes("pestil") },
  { key: "kome", label: "Cevizli Dut Kömesi", test: (n: string) => n.includes("köme") },
  { key: "fasulye", label: "Coğrafi İşaretli Şeker Fasulyesi", test: (n: string) => n.includes("fasulye") },
  { key: "horis", label: "Horis (Peynir Helvası)", test: (n: string) => n.includes("horis") || n.includes("peynir helva") },
];

export function TastingBoxBuilder({ products, onAddBoxToCart, onNotify }: TastingBoxBuilderProps) {
  const [boxSize, setBoxSize] = useState<4 | 6>(4);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const selectableProducts = useMemo(() => {
    const valid = (products || []).filter((p) => p && Number(p.numericPrice) > 0 && p.stock !== 0);
    if (valid.length === 0) return [];
    const prioritized: any[] = [];
    const seen = new Set<string>();

    for (const hint of CURATED_HINTS) {
      const match = valid.find((p) => hint.test(String(p.name || "").toLocaleLowerCase("tr-TR")) && !seen.has(String(p.id)));
      if (match) {
        seen.add(String(match.id));
        prioritized.push(match);
      }
    }
    for (const p of valid) {
      if (prioritized.length >= 8) break;
      const id = String(p.id);
      if (!seen.has(id)) {
        seen.add(id);
        prioritized.push(p);
      }
    }
    return prioritized;
  }, [products]);

  const productMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const p of selectableProducts) map.set(String(p.id), p);
    return map;
  }, [selectableProducts]);

  const activeSlots = selectedIds.slice(0, boxSize).map((id) => productMap.get(id)).filter(Boolean);
  const discountPct = boxSize === 6 ? 10 : 5;
  const isFull = activeSlots.length === boxSize;

  const subtotal = activeSlots.reduce((acc, p) => acc + (Number(p?.numericPrice) || 0), 0);
  const finalTotal = isFull ? Math.max(1, Math.round(subtotal * (1 - discountPct / 100))) : subtotal;

  const addSlot = (productId: string) => {
    if (selectedIds.length >= boxSize) return;
    setSelectedIds((prev) => [...prev.slice(0, boxSize), productId]);
  };

  const removeSlotAt = (idx: number) => {
    setSelectedIds((prev) => prev.filter((_, i) => i !== idx));
  };

  const fillBalanced = () => {
    if (selectableProducts.length === 0) return;
    const next: string[] = [];
    for (let i = 0; i < boxSize; i++) {
      next.push(String(selectableProducts[i % selectableProducts.length].id));
    }
    setSelectedIds(next);
  };

  const handleSizeSwitch = (nextSize: 4 | 6) => {
    setBoxSize(nextSize);
    setSelectedIds((prev) => prev.slice(0, nextSize));
  };

  const handleAddCompleteBox = () => {
    if (!isFull) return;
    onAddBoxToCart(
      activeSlots.map((product) => ({
        product,
        unitPrice: Math.max(1, Math.round((Number(product.numericPrice) || 0) * (1 - discountPct / 100))),
      })),
      boxSize,
      discountPct
    );
  };

  const handleShareBox = async () => {
    if (activeSlots.length === 0) return;
    const summary = `PEKEFE İspir ${boxSize}'lü Seçki Kutum: ${activeSlots.map((p) => p.name).join(" · ")} — Toplam ₺${finalTotal.toLocaleString("tr-TR")}`;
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
      className="py-16 md:py-24 px-5 md:px-12 bg-[#EAE3D2] text-[#1D1A16] border-y border-[#1D1A16]/10 scroll-mt-24"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2.5 max-w-xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.22em] text-[#9F3524] font-semibold">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Kişisel Seçki Tepsisi
            </span>
            <h2
              className="font-display font-bold tracking-[-0.025em] leading-[1.04] text-[#1D1A16]"
              style={{ fontSize: "clamp(2rem, 4vw, 3.1rem)" }}
            >
              Kendi İspir Kutunuzu Hazırlayın.
            </h2>
            <p className="text-sm text-[#1D1A16]/75 leading-relaxed">
              Kavanoz pekmezden yaprak pestile, İspir ceviziyle işlenmiş kömeden şeker fasulyesine dilediğiniz {boxSize}&apos;lü seçkiyi oluşturun.
            </p>
          </div>

          {/* 4-slot / 6-slot selector */}
          <div className="inline-flex p-1 rounded-full bg-[#FAF7F0] border border-[#1D1A16]/15 self-start md:self-auto">
            {([4, 6] as const).map((sz) => {
              const active = boxSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => handleSizeSwitch(sz)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active ? "bg-[#1D1A16] text-[#FAF7F0]" : "text-[#1D1A16]/75 hover:text-[#1D1A16]"
                  }`}
                >
                  {sz}&apos;lü Tepsi · %{sz === 6 ? 10 : 5} Avantaj
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Wooden / Linen Tray Slots (Sprig Fridge Tray Concept Adapted to Pekefe Craft) */}
          <div className="lg:col-span-5 bg-[#FAF7F0] rounded-3xl p-6 border border-[#1D1A16]/12 shadow-[0_24px_48px_-16px_rgba(29,26,22,0.12)] lg:sticky lg:top-24">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-sans font-bold text-sm text-[#1D1A16]">
                  Seçki Kutunuz ({activeSlots.length} / {boxSize})
                </p>
                <p className="text-[11px] text-[#1D1A16]/65">
                  {isFull
                    ? `Kutunuz tamamlandı · %${discountPct} seçki avantajı uygulandı.`
                    : `Tamamlamak için ${boxSize - activeSlots.length} ürün daha ekleyin.`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={fillBalanced}
                  className="text-[11px] font-semibold text-[#9F3524] hover:underline cursor-pointer"
                >
                  Örnek Doldur
                </button>
                {activeSlots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    aria-label="Kutuyu sıfırla"
                    className="p-1.5 rounded-full border border-[#1D1A16]/15 text-[#1D1A16]/70 hover:text-[#1D1A16] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Tray Visual */}
            <div
              className={`grid gap-3 p-3.5 rounded-2xl bg-[#E4DAC7]/75 border border-[#493326]/15 ${
                boxSize === 6 ? "grid-cols-3" : "grid-cols-2"
              }`}
            >
              {Array.from({ length: boxSize }).map((_, idx) => {
                const item = activeSlots[idx];
                return (
                  <div
                    key={idx}
                    className="relative aspect-[4/4.3] rounded-xl bg-[#FAF7F0]/90 border border-[#493326]/12 flex flex-col items-center justify-center p-2 overflow-hidden"
                  >
                    <AnimatePresence mode="popLayout">
                      {item ? (
                        <motion.div
                          key={`${item.id}-${idx}`}
                          initial={{ scale: 0.72, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.72, opacity: 0 }}
                          transition={{ type: "spring", stiffness: 360, damping: 24 }}
                          className="w-full h-full flex flex-col items-center justify-between"
                        >
                          <button
                            type="button"
                            onClick={() => removeSlotAt(idx)}
                            aria-label={`${item.name} çıkar`}
                            className="absolute top-1.5 right-1.5 z-10 w-5 h-5 rounded-full bg-[#1D1A16]/80 text-white flex items-center justify-center hover:bg-[#9F3524] transition-colors cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <div className="relative w-12 h-12 sm:w-14 sm:h-14 mt-1">
                            <Image
                              src={item.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                              alt={item.name}
                              fill
                              unoptimized
                              sizes="56px"
                              className="object-contain"
                            />
                          </div>
                          <p className="text-[10px] font-semibold text-center text-[#1D1A16] line-clamp-2 leading-tight px-0.5">
                            {item.name}
                          </p>
                        </motion.div>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1 text-[#493326]/35">
                          <span className="text-[10px] font-mono tabular-nums">0{idx + 1}</span>
                          <Plus className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Pricing & Actions */}
            <div className="mt-5 pt-4 border-t border-[#1D1A16]/10 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#1D1A16]/70">
                  {isFull ? `%${discountPct} Seçki Avantajlı Toplam` : "Seçili Ürün Toplamı"}
                </span>
                <div className="flex items-baseline gap-2">
                  {isFull && subtotal > finalTotal && (
                    <span className="text-xs font-mono line-through text-[#1D1A16]/45">
                      ₺{subtotal.toLocaleString("tr-TR")}
                    </span>
                  )}
                  <span className="text-xl font-mono font-bold text-[#1D1A16]">
                    ₺{finalTotal.toLocaleString("tr-TR")}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!isFull}
                  onClick={handleAddCompleteBox}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#9F3524] hover:bg-[#82291b] disabled:bg-[#1D1A16]/20 disabled:text-[#1D1A16]/50 text-white text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed active:scale-95"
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
                  className="w-11 h-11 rounded-full border border-[#1D1A16]/25 flex items-center justify-center text-[#1D1A16] hover:bg-[#1D1A16] hover:text-white disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Pickable Curated Product Tiles */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {selectableProducts.map((p) => {
              const countInBox = activeSlots.filter((x) => String(x.id) === String(p.id)).length;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={isFull}
                  onClick={() => addSlot(String(p.id))}
                  className="group relative text-left bg-[#FAF7F0] hover:bg-white disabled:opacity-60 rounded-2xl p-4 border border-[#1D1A16]/10 hover:border-[#9F3524]/45 transition-all flex items-center gap-4 cursor-pointer disabled:cursor-not-allowed overflow-hidden"
                >
                  <div className="relative w-16 h-16 rounded-xl bg-[#EAE3D2]/60 shrink-0 p-1.5 flex items-center justify-center">
                    <Image
                      src={p.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                      alt={p.name}
                      fill
                      unoptimized
                      sizes="64px"
                      className="object-contain p-1.5 transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-sans font-semibold text-sm text-[#1D1A16] line-clamp-2 leading-snug">
                      {p.name}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs font-mono font-bold text-[#9F3524]">{p.price}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D1A16]/75 group-hover:text-[#9F3524]">
                        {countInBox > 0 ? `${countInBox} ekli · + Ekle` : "+ Kutuya Ekle"}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
