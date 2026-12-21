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
  return String(attrs?.size || v.size || attrs?.weight || v.weight || attrs?.name || v.name || "").trim();
}

export function EditorialProductCard({ product, onAddToCart, eyebrow }: EditorialProductCardProps) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];

  const [selectedIdx, setSelectedIdx] = useState(0);
  const activeVariant = variants.length > 0 ? variants[Math.min(selectedIdx, variants.length - 1)] : null;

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

  return (
    <article className="group relative rounded-3xl bg-[#FAF7F0] border border-[#1D1A16]/12 overflow-hidden flex flex-col justify-between transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_24px_48px_-16px_rgba(29,26,22,0.16)]">
      {/* Subtle SHIZUKU Warm Flood Layer on Hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#EAE3D2] opacity-0 group-hover:opacity-65 transition-opacity duration-500"
      />

      <Link href={href} className="relative z-10 block pt-6 px-6">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-[#493326]/80 mb-3">
          <span>{eyebrow || product?.category || "İspir Yöresel"}</span>
          {product?.meta && <span className="truncate max-w-[140px]">{product.meta}</span>}
        </div>

        <div className="relative h-56 w-full rounded-2xl bg-[#F2EDE3]/70 overflow-hidden flex items-center justify-center">
          <Image
            src={product?.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
            alt={product?.name || "PEKEFE Ürünü"}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-contain p-3 transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      </Link>

      <div className="relative z-10 p-6 pt-4 flex-1 flex flex-col justify-between gap-4">
        <div>
          <Link href={href} className="inline-block py-0.5">
            <h3 className="font-display font-bold text-lg text-[#1D1A16] leading-snug group-hover:text-[#9F3524] transition-colors line-clamp-2">
              {product?.name}
            </h3>
          </Link>

          {product?.shortDesc && (
            <p className="text-xs text-[#1D1A16]/75 mt-1.5 line-clamp-2 leading-relaxed">
              {product.shortDesc}
            </p>
          )}

          {variants.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Gramaj / seçenek">
              {variants.slice(0, 4).map((v: any, idx: number) => {
                const label = getVariantLabel(v);
                if (!label) return null;
                const isAct = idx === selectedIdx;
                return (
                  <button
                    key={v.id || idx}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-full text-[11px] font-mono font-semibold border transition-all cursor-pointer ${
                      isAct
                        ? "bg-[#1D1A16] text-[#FAF7F0] border-[#1D1A16]"
                        : "bg-white/70 text-[#1D1A16]/80 border-[#1D1A16]/18 hover:border-[#9F3524]/60"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#1D1A16]/10 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-mono font-bold text-[#1D1A16]">
              ₺{effectivePrice.toLocaleString("tr-TR")}
            </span>
            {oldNumeric > 0 && (
              <span className="text-xs font-mono line-through text-[#1D1A16]/45">
                ₺{oldNumeric.toLocaleString("tr-TR")}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={href}
              className="px-3.5 py-2 rounded-full border border-[#1D1A16]/25 text-[11px] font-semibold text-[#1D1A16] hover:bg-[#1D1A16] hover:text-white transition-colors"
            >
              İncele
            </Link>
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => onAddToCart(product, activeVariant || undefined)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#9F3524] hover:bg-[#82291b] disabled:bg-[#1D1A16]/20 text-white text-[11px] font-semibold transition-all cursor-pointer disabled:cursor-not-allowed active:scale-95"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{isOutOfStock ? "Tükendi" : "Ekle"}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
