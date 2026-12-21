"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MotionConfig } from "framer-motion";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Toast } from "@/components/ui/Toast";
import { getProducts, fetchProductsFromApi, parseNumericPrice } from "@/utils/productsStorage";
import { addToCart } from "@/utils/cartStorage";
import { slugifyTr } from "@/lib/category-utils";
import { IspirBundlesSection } from "@/components/home/IspirBundlesSection";
import { CategoryMedallionStrip } from "@/components/home/CategoryMedallionStrip";
import { CategoryMiniIcon } from "@/components/ui/PekefeArtisanIcons";
import { HybridShowcaseHero } from "./HybridShowcaseHero";
import { FormaCraftShowcase } from "./FormaCraftShowcase";
import { TastingBoxBuilder } from "./TastingBoxBuilder";
import { LiquidWordmarkOutro } from "./LiquidWordmarkOutro";

const CATEGORY_ORDER = [
  "Pekmez Çeşitleri",
  "Pestil Çeşitleri",
  "Köme Çeşitleri",
  "Doğal Yöresel Ürünler",
  "Süt Ürünleri",
  "Bal Çeşitleri",
  "Diğer İspir Lezzetleri",
];

const INITIAL_VISIBLE_COUNT = 9;

export default function HybridHomeClient({ initialProducts = [] }: { initialProducts?: any[] }) {
  const [activeCategory, setActiveCategory] = useState("Tümü");
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [productsState, setProductsState] = useState<any[]>(() =>
    Array.isArray(initialProducts) ? initialProducts : []
  );

  useEffect(() => {
    let isMounted = true;

    const refreshLive = () => {
      fetchProductsFromApi().then((live) => {
        if (!isMounted) return;
        if (Array.isArray(live) && live.length > 0) {
          setProductsState(live);
        } else if (!Array.isArray(initialProducts) || initialProducts.length === 0) {
          const cached = getProducts();
          if (Array.isArray(cached) && cached.length > 0) {
            setProductsState(cached);
          }
        }
      });
    };
    refreshLive();

    const handleProductsChanged = () => {
      if (isMounted) {
        setProductsState(getProducts());
        refreshLive();
      }
    };

    window.addEventListener("pekefe_products_changed", handleProductsChanged);
    window.addEventListener("pekefe_products_updated", handleProductsChanged);
    return () => {
      isMounted = false;
      window.removeEventListener("pekefe_products_changed", handleProductsChanged);
      window.removeEventListener("pekefe_products_updated", handleProductsChanged);
    };
  }, [initialProducts]);

  const products = useMemo(() => {
    if (!Array.isArray(productsState)) return [];
    const translateImage = (url: string) => {
      if (!url || typeof url !== "string") return "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
      if (
        url.includes("/pekefe-dut-pekmezi-kavanoz.jpg") ||
        url.includes("/geleneksel-pekmez.jpg") ||
        url.includes("/geleneksel-pekmez.png")
      ) {
        return "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
      }
      if (url.includes("/premium-pekefe-kavanoz.png")) {
        return "/premium-pekefe-kavanoz-tr.png";
      }
      return url;
    };

    return productsState
      .filter(
        (p) =>
          p &&
          p.active !== false &&
          p.isPublished !== false &&
          p.isDeleted !== true &&
          p.isRawMaterial !== true &&
          p.attributes?.isActive !== false &&
          p.attributes?.isPublished !== false
      )
      .map((p) => {
        const numericPrice = parseNumericPrice(p.price);
        const formattedPrice = numericPrice > 0 ? `₺${numericPrice.toLocaleString("tr-TR")}` : "₺0";
        return {
          ...p,
          numericPrice,
          priceDisplay: formattedPrice,
          priceFormatted: formattedPrice,
          price: formattedPrice,
          image: translateImage(p.image),
          images: Array.isArray(p.images) ? p.images.map(translateImage) : [translateImage(p.image)],
        };
      });
  }, [productsState]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const cat = (p.category || "Diğer İspir Lezzetleri").trim();
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    const ordered = [
      ...CATEGORY_ORDER.filter((c) => counts.has(c)),
      ...Array.from(counts.keys()).filter((c) => !CATEGORY_ORDER.includes(c)),
    ];
    return [
      { name: "Tümü", count: products.length },
      ...ordered.map((name) => ({ name, count: counts.get(name) || 0 })),
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeCategory !== "Tümü") {
      return products.filter((p) => (p.category || "Diğer İspir Lezzetleri").trim() === activeCategory);
    }
    const getFlagshipRank = (p: any) => {
      const n = String(p.name || "").toLocaleLowerCase("tr-TR");
      const c = String(p.category || "").toLocaleLowerCase("tr-TR");
      if (n.includes("dut pekmezi") && !n.includes("karadut")) return 1;
      if (n.includes("karadut pekmezi")) return 2;
      if (n.includes("cevizli dut pestili") || n.includes("sade dut pestili")) return 3;
      if (n.includes("tek çekim") && n.includes("köme")) return 4;
      if (n.includes("fasulye")) return 5;
      if (n.includes("horis")) return 6;
      if (n.includes("kuru kaymak")) return 7;
      if (c.includes("pestil")) return 8;
      if (c.includes("köme")) return 9;
      if (c.includes("bal")) return 10;
      if (c.includes("süt")) return 11;
      if (n.includes("ceviz")) return 12;
      return 20;
    };
    return [...products].sort((a, b) => getFlagshipRank(a) - getFlagshipRank(b));
  }, [products, activeCategory]);

  const visibleProducts = useMemo(() => {
    if (activeCategory !== "Tümü" || showAllProducts) return filteredProducts;
    return filteredProducts.slice(0, INITIAL_VISIBLE_COUNT);
  }, [filteredProducts, activeCategory, showAllProducts]);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setToastOpen(true);
  };

  const handleQuickAddSingle = (p: any, selectedVar?: any, overridePrice?: number) => {
    const effectivePrice =
      overridePrice ||
      parseNumericPrice(selectedVar?.price) ||
      p.numericPrice ||
      parseNumericPrice(p.sale_price) ||
      parseNumericPrice(p.list_price) ||
      parseNumericPrice(p.oldPrice) ||
      0;

    let vAttrs: any = selectedVar?.attributes || {};
    if (typeof vAttrs === "string") {
      try {
        vAttrs = JSON.parse(vAttrs);
      } catch {
        vAttrs = {};
      }
    }
    const varLabel = String(vAttrs?.size || selectedVar?.size || vAttrs?.name || selectedVar?.name || "").trim();
    const variantId =
      selectedVar?.id && String(selectedVar.id) !== String(p.id) ? String(selectedVar.id) : undefined;
    const uniqueId = variantId
      ? `${p.id}__${variantId}`
      : varLabel
        ? `${p.id}__${varLabel.toLocaleLowerCase("tr-TR").replace(/[^a-z0-9ğüşıöç]+/gi, "-")}`
        : String(p.id);

    addToCart({
      id: uniqueId,
      productId: String(p.id),
      variantId,
      variantLabel: varLabel,
      name: p.name,
      price: effectivePrice,
      stock: selectedVar?.stock ?? p.stock,
      sku: selectedVar?.sku || p.sku || uniqueId,
      image: p.image,
      quantity: 1,
    });
    if (!overridePrice) {
      notify(`${p.name}${varLabel ? ` (${varLabel})` : ""} sepete eklendi.`);
    }
  };

  const handleAddCustomBox = (
    items: { product: any; unitPrice: number }[],
    boxSize: 4 | 6,
    discountPct: number
  ) => {
    items.forEach(({ product, unitPrice }) => {
      handleQuickAddSingle(product, undefined, unitPrice);
    });
    notify(`${boxSize}'lü İspir Seçki Kutunuz (%${discountPct} avantajla) sepete eklendi.`);
  };

  const handleAddBundleToCart = (bundle: any) => {
    if (!bundle?.items?.length) return;
    const factor = 1 - (bundle.discountPct || 0) / 100;
    bundle.items.forEach(({ product, unitPrice, measure, variant }: any) => {
      const discountedUnit = Math.max(1, Math.round((unitPrice || 0) * factor));
      const variantId =
        variant?.id && String(variant.id) !== String(product.id) ? String(variant.id) : undefined;
      const uniqueId = variantId
        ? `${product.id}__${variantId}`
        : measure
          ? `${product.id}__${String(measure).toLocaleLowerCase("tr-TR").replace(/[^a-z0-9ğüşıöç]+/gi, "-")}`
          : String(product.id);
      addToCart({
        id: uniqueId,
        productId: String(product.id),
        variantId,
        variantLabel: measure || "",
        name: product.name,
        price: discountedUnit,
        stock: variant?.stock ?? product.stock,
        sku: variant?.sku || product.sku || uniqueId,
        image: product.image,
        quantity: 1,
      });
    });
    notify(`${bundle.title} (${bundle.items.length} ürün) paket avantajıyla sepete eklendi.`);
  };

  const handleQuickCategoryJump = (categoryName: string) => {
    setActiveCategory(categoryName);
    setShowAllProducts(false);
    const el = document.getElementById("koleksiyon");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-[#F2EDE3] text-[#1D1A16] overflow-x-clip">
        {/* 1. SHIZUKU + SPRIG + FIRST CRACK Interactive Showcase Hero */}
        <HybridShowcaseHero products={products} onQuickAdd={(p) => handleQuickAddSingle(p)} />

        {/* 2. FORMA + COLDFRONT + HI-FIRE Editorial Scrollytelling & Harmoni Tray */}
        <FormaCraftShowcase products={products} onQuickAdd={(p) => handleQuickAddSingle(p)} />

        {/* 3. Harmonized Category Medallion Strip */}
        <section className="bg-[#F2EDE3] border-y border-[#1D1A16]/10 relative z-20">
          <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-10">
            <CategoryMedallionStrip
              categories={categories}
              activeCategory={activeCategory}
              onSelect={handleQuickCategoryJump}
              fadeFromClass="from-[#F2EDE3] via-[#F2EDE3]/75"
            />
          </div>
        </section>

        {/* 4. SPRIG-Inspired Interactive Tray Box Configurator */}
        <TastingBoxBuilder products={products} onAddBoxToCart={handleAddCustomBox} onNotify={notify} />

        {/* 5. Curated İspir Bundles */}
        <IspirBundlesSection products={products} onAddBundle={handleAddBundleToCart} />

        {/* 6. Editorial Hover-Flood Collection Grid (SHIZUKU Card Mechanics) */}
        <section
          id="koleksiyon"
          className="py-16 md:py-24 px-5 md:px-12 max-w-[1320px] mx-auto space-y-10 scroll-mt-24"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1D1A16]/12 pb-6">
            <div className="space-y-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#9F3524] font-semibold block">
                ÖZEL YÖRESEL SEÇKİ
              </span>
              <h2
                className="font-display font-bold tracking-[-0.025em] leading-[1.05] text-[#1D1A16]"
                style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}
              >
                İspir Koleksiyonu
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#1D1A16]/75 max-w-md">
              Hasavan bezinde toplanıp İspir güneşinde yoğunlaşan dut özleri, yaprak pestil, cevizli köme ve yayla mahsulleri.
            </p>
          </div>

          {categories.length > 1 && (
            <div className="flex md:flex-wrap items-center justify-start md:justify-center gap-2 overflow-x-auto md:overflow-visible no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0">
              {categories.map((cat) => {
                const isAct = activeCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.name);
                      setShowAllProducts(false);
                    }}
                    className={`group shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all duration-300 cursor-pointer ${
                      isAct
                        ? "bg-[#1D1A16] text-[#FAF7F0] border-[#1D1A16] shadow-sm"
                        : "bg-[#FAF7F0] text-[#1D1A16]/85 border-[#1D1A16]/15 hover:border-[#9F3524]/50 hover:text-[#9F3524]"
                    }`}
                  >
                    <CategoryMiniIcon name={cat.name} isActive={isAct} className="w-3.5 h-3.5" />
                    <span>{cat.name}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                        isAct ? "bg-[#C58B32] text-[#1D1A16] font-bold" : "bg-[#EAE3D2] text-[#493326]"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Editorial Cards with Hover Warm Color Flood */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProducts.map((p) => {
              const href = `/urun/${p.slug || slugifyTr(p.name) || p.id}`;
              const hasVariants = Array.isArray(p.variants) && p.variants.length > 0;
              const isOutOfStock = Number(p.stock) === 0;
              return (
                <article
                  key={p.id}
                  className="group relative rounded-3xl bg-[#FAF7F0] border border-[#1D1A16]/12 overflow-hidden flex flex-col justify-between transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_24px_48px_-16px_rgba(29,26,22,0.16)]"
                >
                  {/* Subtle SHIZUKU Radial Warm Flood Layer on Hover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[#EAE3D2] opacity-0 group-hover:opacity-60 transition-opacity duration-500"
                  />

                  <Link href={href} className="relative z-10 block pt-7 px-6">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-[#493326]/75 mb-4">
                      <span>{p.category || "İspir Yöresel"}</span>
                      {p.meta && <span className="truncate max-w-[140px]">{p.meta}</span>}
                    </div>

                    <div className="relative h-56 w-full flex items-center justify-center">
                      <Image
                        src={p.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                        alt={p.name}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  </Link>

                  <div className="relative z-10 p-6 pt-4 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <Link href={href}>
                        <h3 className="font-display font-bold text-lg text-[#1D1A16] leading-snug group-hover:text-[#9F3524] transition-colors line-clamp-2">
                          {p.name}
                        </h3>
                      </Link>
                      {p.shortDesc && (
                        <p className="text-xs text-[#1D1A16]/72 mt-1.5 line-clamp-2 leading-relaxed">
                          {p.shortDesc}
                        </p>
                      )}
                      {hasVariants && (
                        <div className="flex flex-wrap gap-1.5 mt-2.5">
                          {p.variants.slice(0, 3).map((v: any, idx: number) => {
                            const label = v?.size || v?.name || "";
                            return label ? (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-full text-[10px] font-mono border border-[#1D1A16]/15 text-[#1D1A16]/80"
                              >
                                {label}
                              </span>
                            ) : null;
                          })}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#1D1A16]/10 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-lg font-mono font-bold text-[#1D1A16]">{p.price}</span>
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
                          onClick={() => handleQuickAddSingle(p, hasVariants ? p.variants[0] : undefined)}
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
            })}
          </div>

          {activeCategory === "Tümü" && filteredProducts.length > INITIAL_VISIBLE_COUNT && (
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setShowAllProducts((prev) => !prev)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#1D1A16] text-[#FAF7F0] font-semibold text-xs uppercase tracking-wider hover:bg-[#9F3524] transition-colors cursor-pointer"
              >
                <span>
                  {showAllProducts
                    ? "Daha Az Ürün Göster"
                    : `Tüm Koleksiyonu Gör (${filteredProducts.length} Ürün)`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>

        {/* 7. SHIZUKU-Style Amber Liquid Fill PEKEFE Closing Band + Harvest Newsletter */}
        <LiquidWordmarkOutro onNotify={notify} />

        <Toast isOpen={toastOpen} message={toastMsg} type="success" onClose={() => setToastOpen(false)} />
      </div>
    </MotionConfig>
  );
}
