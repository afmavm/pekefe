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
      <h2 className="font-display-lg text-primary text-2xl md:text-3xl font-bold mb-8 tracking-tight">
        Seçkin Mahsuller Koleksiyonu
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-6">
        {recommendations.map((rec) => {
          const recStock = Number(rec.stock ?? rec.stock_quantity ?? 0);
          const isOutOfStock = recStock <= 0;
          const productHref = `/urun/${rec.slug || rec.id}`;

          return (
            <div key={rec.id} className="group">
              <div className="bg-white rounded-xl overflow-hidden border border-outline-variant/15 relative aspect-square p-2 flex items-center justify-center shadow-2xs">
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
                  className={`absolute top-2 right-2 p-2 sm:p-2.5 rounded-lg shadow-sm border transition-all flex items-center justify-center z-10 ${
                    isOutOfStock
                      ? "bg-slate-200 text-slate-400 border-slate-200 cursor-not-allowed"
                      : "bg-white/95 hover:bg-primary text-primary hover:text-white border-outline-variant/25 cursor-pointer"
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
