"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { slugifyTr } from "@/lib/category-utils";
import { parseNumericPrice } from "@/utils/productsStorage";

interface EditorialProductCardProps {
  product: any;
  onAddToCart: (product: any, selectedVariant?: any) => void;
  eyebrow?: string;
}

function parseWeightGrams(raw: string): number {
  const clean = raw
    .replace(/\s*Cam Kavanoz|\s*Vakumlu Paket/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const m = clean.match(/(\d+(?:[.,]\d+)?)\s*(kg|gr|g)\b/i);
  if (!m) return 999999;
  const num = Number(m[1].replace(",", "."));
  return m[2].toLowerCase() === "kg" ? num * 1000 : num;
}

function getVariantLabel(v: any): string {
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
  if (m) {
    return `${m[1]} ${m[2].toLowerCase() === "kg" ? "kg" : "g"}`;
  }
  return raw;
}

function sanitizeCardCopy(raw: unknown): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .replace(/<[^>]*>?/gm, " ")
    .replace(/\s+/g, " ")
    .replace(/Odun ateşinde veya yüksek ısıda kaynatılmadan/gi, "Yüksek ısıda kaynatılmadan")
    .trim();
}

export function EditorialProductCard({ product, onAddToCart, eyebrow }: EditorialProductCardProps) {
  const sortedVariants = useMemo(() => {
    const raw = Array.isArray(product?.variants) ? product.variants : [];
    return [...raw]
      .map((v, originalIndex) => {
        const label = getVariantLabel(v);
        return { variant: v, label, grams: parseWeightGrams(label), originalIndex };
      })
      .sort((a, b) => a.grams - b.grams || a.originalIndex - b.originalIndex);
  }, [product]);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const safeSelectedIdx = sortedVariants.length > 0 ? Math.min(selectedIdx, sortedVariants.length - 1) : 0;
  const activeEntry = sortedVariants.length > 0 ? sortedVariants[safeSelectedIdx] : null;
  const activeVariant = activeEntry ? activeEntry.variant : null;

  const effectivePrice = useMemo(() => {
    const varPrice = parseNumericPrice(activeVariant?.price);
    if (varPrice > 0) return varPrice;
    return (
      Number(product?.numericPrice) ||
      parseNumericPrice(product?.price) ||
      parseNumericPrice(product?.sale_price) ||
      0
    );
  }, [activeVariant, product]);

  const oldNumeric = useMemo(() => {
    const varListPrice = parseNumericPrice(activeVariant?.list_price || activeVariant?.oldPrice);
    if (varListPrice > effectivePrice) return varListPrice;
    const baseOld = parseNumericPrice(product?.oldPrice || product?.list_price);
    return baseOld > effectivePrice ? baseOld : 0;
  }, [activeVariant, product, effectivePrice]);

  const currentStock = activeVariant?.stock ?? product?.stock;
  const isOutOfStock = Number(currentStock) === 0;
  const href = `/urun/${product?.slug || slugifyTr(product?.name) || product?.id}`;
  const visibleVariants = sortedVariants.slice(0, 4);
  const hiddenVariantCount = Math.max(0, sortedVariants.length - 4);
  const cleanShortDesc = sanitizeCardCopy(product?.shortDesc);
  const cleanMeta = sanitizeCardCopy(product?.meta);

  return (
    <article className="group relative rounded-2xl bg-[#FAF7F1] border border-[#8B5E3C]/16 overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:border-[#6B1D2F]/25 hover:shadow-[0_20px_44px_-16px_rgba(38,30,24,0.14)]">
      <Link href={href} className="relative z-10 block pt-5 px-5">
        <div className="flex items-center justify-between gap-2 text-[10.5px] font-sans font-bold uppercase tracking-[0.14em] text-[#6B1D2F]/85 mb-2.5">
          <span className="truncate">{eyebrow || product?.category || "İspir Yöresel"}</span>
          {isOutOfStock ? (
            <span className="px-2 py-0.5 rounded-full bg-stone-200/80 text-stone-700 text-[9.5px] font-semibold tracking-wider shrink-0">
              Stokta Yok
            </span>
          ) : (
            cleanMeta && <span className="truncate max-w-[135px] text-[#8B5E3C] font-semibold">{cleanMeta}</span>
          )}
        </div>

        {/* Warm Linen Tray with mix-blend-multiply so white product photos integrate seamlessly */}
        <div className="relative h-56 w-full rounded-xl bg-[#EFE7DA] border border-[#8B5E3C]/12 overflow-hidden flex items-center justify-center">
          <Image
            src={product?.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
            alt={product?.name || "PEKEFE Ürünü"}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-contain p-4 mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </div>
      </Link>

      <div className="relative z-10 p-5 pt-4 flex-1 flex flex-col justify-between gap-4">
        <div>
          <Link href={href} className="inline-block py-0.5">
            <h3 className="font-display font-bold text-[19px] text-[#261E18] leading-snug group-hover:text-[#6B1D2F] transition-colors line-clamp-2">
              {product?.name}
            </h3>
          </Link>

          {cleanShortDesc && (
            <p className="font-sans text-[13px] text-[#4A3D36] mt-1.5 line-clamp-2 leading-[1.55]">
              {cleanShortDesc}
            </p>
          )}

          {visibleVariants.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-3.5" role="group" aria-label="Gramaj veya paket seçeneği">
              {visibleVariants.map((item, idx) => {
                if (!item.label) return null;
                const isAct = idx === safeSelectedIdx;
                return (
                  <button
                    key={item.variant?.id || idx}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    aria-pressed={isAct}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-[11.5px] font-sans font-semibold tabular-nums border transition-all cursor-pointer ${
                      isAct
                        ? "bg-[#6B1D2F] text-[#FFFDF8] border-[#6B1D2F] shadow-xs"
                        : "bg-white/80 text-[#261E18] border-[#8B5E3C]/22 hover:border-[#6B1D2F]/50 hover:text-[#6B1D2F]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              {hiddenVariantCount > 0 && (
                <Link
                  href={href}
                  className="text-[11px] font-sans font-semibold text-[#8B5E3C] hover:text-[#6B1D2F] px-1.5 transition-colors"
                >
                  +{hiddenVariantCount}
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="pt-3.5 border-t border-[#8B5E3C]/14 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-[20px] font-sans font-bold tabular-nums tracking-tight text-[#261E18]">
              ₺{effectivePrice.toLocaleString("tr-TR")}
            </span>
            {oldNumeric > 0 && (
              <span className="text-xs font-sans tabular-nums line-through text-[#5A403C]/55">
                ₺{oldNumeric.toLocaleString("tr-TR")}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={href}
              className="inline-flex items-center justify-center min-h-[38px] px-3.5 py-2 rounded-xl border border-[#8B5E3C]/28 font-sans text-xs font-semibold text-[#261E18] hover:border-[#6B1D2F] hover:text-[#6B1D2F] hover:bg-[#FAF2E5] transition-colors"
            >
              İncele
            </Link>
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => onAddToCart(product, activeVariant || undefined)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl bg-[#6B1D2F] hover:bg-[#521120] disabled:bg-stone-300 text-[#FFFDF8] font-sans text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed active:scale-[0.97] shadow-[0_4px_12px_rgba(107,29,47,0.16)]"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isOutOfStock ? "Tükendi" : "Ekle"}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
