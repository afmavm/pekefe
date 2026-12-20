"use client";

import { useEffect, useMemo, useState } from "react";
import { MotionConfig } from "framer-motion";
import { ProductCard } from "@/components/ui/ProductCard";
import { Toast } from "@/components/ui/Toast";
import { getProducts, fetchProductsFromApi, parseNumericPrice } from "@/utils/productsStorage";
import { addToCart } from "@/utils/cartStorage";
import { DealSection } from "@/components/home/DealSection";
import { IspirBundlesSection } from "@/components/home/IspirBundlesSection";
import { CategoryMedallionStrip } from "@/components/home/CategoryMedallionStrip";
import { HomeNewsletterSection } from "@/components/home/HomeNewsletterSection";
import { CategoryMiniIcon } from "@/components/ui/PekefeArtisanIcons";
import { HybridShowcaseHero } from "./HybridShowcaseHero";
import { FormaCraftShowcase } from "./FormaCraftShowcase";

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

  const handleQuickAddSingle = (p: any, selectedVar?: any) => {
    const effectivePrice =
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
    setToastMsg(`${p.name}${varLabel ? ` (${varLabel})` : ""} sepete eklendi!`);
    setToastOpen(true);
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
    setToastMsg(`${bundle.title} (${bundle.items.length} ürün) paket avantajıyla sepete eklendi!`);
    setToastOpen(true);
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
        {/* 1. SHIZUKU-Inspired Interactive Liquid Showcase Hero */}
        <HybridShowcaseHero products={products} onQuickAdd={(p) => handleQuickAddSingle(p)} />

        {/* 2. FORMA-Inspired Editorial Color-Blocked Scrollytelling + Straddling Order Card */}
        <FormaCraftShowcase products={products} onQuickAdd={(p) => handleQuickAddSingle(p)} />

        {/* 3. Bespoke Category Medallion Strip (Directly on matching Cream surface) */}
        <section className="bg-[#F2EDE3] border-y border-[#1D1A16]/10 relative z-20">
          <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-8 md:py-10">
            <CategoryMedallionStrip
              categories={categories}
              activeCategory={activeCategory}
              onSelect={handleQuickCategoryJump}
            />
          </div>
        </section>

        {/* 4. Deals & Bundles */}
        <DealSection />
        <IspirBundlesSection products={products} onAddBundle={handleAddBundleToCart} />

        {/* 5. Full Product Collection Grid */}
        <section
          id="koleksiyon"
          className="py-14 md:py-20 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto space-y-8 md:space-y-12 scroll-mt-24"
        >
          <div className="text-center space-y-3 px-2">
            <span className="text-secondary font-label-md text-xs sm:text-sm uppercase tracking-[0.2em] font-semibold block">
              Özel Yöresel Seçki
            </span>
            <h2 className="font-display-lg text-primary text-3xl md:text-headline-lg font-bold leading-tight">
              Özel Reçeteli Mahsullerimiz
            </h2>
            <div className="w-12 h-[1px] bg-secondary mx-auto" />
          </div>

          {categories.length > 1 && (
            <div className="flex md:flex-wrap items-center justify-start md:justify-center gap-2 md:gap-2.5 overflow-x-auto md:overflow-visible no-scrollbar pb-1 -mx-4 px-4 md:mx-0 md:px-0">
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
                    className={`group shrink-0 relative overflow-hidden inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold border transition-all duration-300 cursor-pointer ${
                      isAct
                        ? "bg-[#7A1422] text-white border-[#610000] shadow-md -translate-y-0.5 is-active"
                        : "bg-[#FFFDF9] text-[#4A2F26] border-[#8B5E3C]/20 hover:border-[#610000]/45 hover:text-[#610000]"
                    }`}
                    style={
                      isAct
                        ? { backgroundImage: "linear-gradient(to right, #7A1422, #560712)", color: "#ffffff" }
                        : undefined
                    }
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center ${
                        isAct ? "bg-white/15" : "bg-[#FAF2E6]"
                      }`}
                    >
                      <CategoryMiniIcon name={cat.name} isActive={isAct} className="w-4 h-4" />
                    </span>
                    <span>{cat.name}</span>
                    <span
                      className={`min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-extrabold inline-flex items-center justify-center ${
                        isAct ? "bg-[#FED488] text-[#4E050E]" : "bg-[#F5ECE0] text-[#7A5430]"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 items-stretch">
            {visibleProducts.map((p) => (
              <ProductCard
                key={p.id}
                id={p.id}
                name={p.name}
                desc={p.desc}
                shortDesc={p.shortDesc}
                meta={p.meta}
                price={p.price}
                priceMin={p.priceMin}
                priceMax={p.priceMax}
                oldPrice={p.oldPrice || p.list_price}
                list_price={p.list_price}
                b2b_price={p.b2b_price}
                isCampaignActive={p.isCampaignActive}
                discount_end_date={p.discount_end_date}
                discount_start_date={p.discount_start_date}
                badgeText1={p.badgeText1 || p.attributes?.badgeText1}
                badgeText2={p.badgeText2 || p.attributes?.badgeText2}
                attributes={p.attributes}
                variants={p.variants || []}
                image={p.image}
                tag={p.tag}
                stock={p.stock}
                createdAt={p.createdAt}
                onAddToCart={(selectedVar: any) => handleQuickAddSingle(p, selectedVar)}
              />
            ))}
          </div>

          {activeCategory === "Tümü" && filteredProducts.length > INITIAL_VISIBLE_COUNT && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllProducts((prev) => !prev)}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-primary text-white font-bold text-sm shadow-sm hover:bg-primary/90 transition-all cursor-pointer"
              >
                {showAllProducts
                  ? "Daha Az Ürün Göster"
                  : `Tüm Koleksiyonu Gör (${filteredProducts.length} Ürün)`}
              </button>
            </div>
          )}
        </section>

        {/* 6. Newsletter Club */}
        <HomeNewsletterSection
          onNotify={(msg: string) => {
            setToastMsg(msg);
            setToastOpen(true);
          }}
        />

        <Toast
          isOpen={toastOpen}
          message={toastMsg}
          type="success"
          onClose={() => setToastOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
