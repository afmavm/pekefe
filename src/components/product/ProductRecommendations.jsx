"use client";

import Image from "next/image";
import Link from "next/link";
import { addToCart } from "@/utils/cartStorage";

/**
 * ProductRecommendations
 * Bottom grid section showing related boutique items.
 * Extracted from urun/[slug]/page.js for AGENTS.md §4 compliance.
 */
export function ProductRecommendations({
  recommendations,
  failedImages,
  setFailedImages,
  setToastMsg,
  setToastOpen,
}) {
  if (!recommendations || recommendations.length === 0) return null;

  return (
    <section className="mt-24 border-t border-outline-variant/15 pt-16">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C58B32] block mb-1">
            Sofrada Birlikte Yakışır
          </span>
          <h2 className="font-display text-[#493326] dark:text-[#F2EBDD] text-2xl md:text-3xl font-bold tracking-tight">
            Seçkin Mahsuller Koleksiyonu
          </h2>
        </div>
        <Link href="/kategoriler" className="text-xs font-bold text-[#493326] dark:text-[#C58B32] hover:underline">
          Tüm Ürünleri Gör →
        </Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-6">
        {recommendations.map((rec) => {
          const recStock = Number(rec.stock ?? rec.stock_quantity ?? 0);
          const isOutOfStock = recStock <= 0;
          const productHref = `/urun/${rec.slug || rec.id}`;

          return (
            <div key={rec.id} className="group">
              <div className="bg-[#FDFAF5] dark:bg-[#241B15] rounded-2xl overflow-hidden border border-[#B69A76]/30 relative aspect-square p-2 flex items-center justify-center shadow-xs">
                <Link href={productHref} className="absolute inset-0 z-0" aria-label={rec.name}>
                  {failedImages[rec.id] ? (
                    <div className="absolute inset-0 bg-primary/5 flex flex-col items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-3xl">eco</span>
                    </div>
                  ) : (
                    <Image
                      className="object-contain p-2 sm:p-3 group-hover:scale-105 transition-transform duration-700"
                      src={rec.image}
                      alt={rec.name}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      onError={() => setFailedImages((prev) => ({ ...prev, [rec.id]: true }))}
                    />
                  )}
                </Link>
                {rec.tag && (
                  <span className="absolute top-4 left-4 bg-secondary text-white text-[8px] px-2.5 py-1 rounded-full font-bold uppercase tracking-widest z-10 pointer-events-none">
                    {rec.tag}
                  </span>
                )}
                <button
                  type="button"
                  disabled={isOutOfStock}
                  aria-label={isOutOfStock ? `${rec.name} stokta yok` : `${rec.name} sepete ekle`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isOutOfStock) {
                      setToastMsg("Üzgünüz, bu ürün şu an stokta tükenmiştir.");
                      setToastOpen(true);
                      return;
                    }
                    const priceVal = Number(rec.price || 0);
                    if (priceVal <= 0) {
                      setToastMsg("Fiyat bilgisi olmayan ürünler sepete eklenemez.");
                      setToastOpen(true);
                      return;
                    }
                    const ok = addToCart(
                      {
                        ...rec,
                        id: String(rec.id),
                        productId: String(rec.id),
                        price: priceVal,
                        stock: recStock,
                      },
                      1
                    );
                    if (ok !== false) {
                      setToastMsg(`${rec.name} sepete eklendi!`);
                      setToastOpen(true);
                    }
                  }}
                  className={`absolute top-2.5 right-2.5 w-10 h-10 rounded-xl shadow-sm border transition-all flex items-center justify-center z-10 ${
                    isOutOfStock
                      ? "bg-stone-200 text-stone-400 border-stone-200 cursor-not-allowed"
                      : "bg-[#FDFAF5]/95 hover:bg-[#493326] text-[#493326] hover:text-[#F2EBDD] border-[#B69A76]/40 cursor-pointer"
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">
                    {isOutOfStock ? "block" : "shopping_cart"}
                  </span>
                </button>
              </div>
              <div className="mt-4 space-y-1">
                <h3 className="font-display-lg text-primary text-sm font-bold leading-snug group-hover:underline">
                  <Link href={productHref}>{rec.name}</Link>
                </h3>
                <div className="text-secondary font-bold text-xs font-mono">₺{rec.price}</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
