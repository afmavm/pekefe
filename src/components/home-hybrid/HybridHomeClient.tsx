"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
import { ArrowDown, ArrowRight } from "lucide-react";
import { useCMS } from "@/context/CMSContext";
import { Toast } from "@/components/ui/Toast";
import { getProducts, fetchProductsFromApi, parseNumericPrice } from "@/utils/productsStorage";
import { addToCart } from "@/utils/cartStorage";
import { CategoryMedallionStrip } from "@/components/home/CategoryMedallionStrip";
import {
  CategoryMiniIcon,
  ExpressCargoIcon,
  IspirOriginSunIcon,
  ProtectedShippingIcon,
} from "@/components/ui/PekefeArtisanIcons";
import { HybridShowcaseHero } from "./HybridShowcaseHero";
import { EditorialProductCard } from "./EditorialProductCard";

const TastingBoxBuilder = dynamic(() => import("./TastingBoxBuilder").then((m) => m.TastingBoxBuilder));
const IspirBundlesSection = dynamic(() =>
  import("@/components/home/IspirBundlesSection").then((m) => m.IspirBundlesSection)
);
const FormaCraftShowcase = dynamic(() =>
  import("./FormaCraftShowcase").then((m) => m.FormaCraftShowcase)
);
const HeritageFunnelShowcase = dynamic(() =>
  import("./HeritageFunnelShowcase").then((m) => m.HeritageFunnelShowcase)
);
const LiquidWordmarkOutro = dynamic(() =>
  import("./LiquidWordmarkOutro").then((m) => m.LiquidWordmarkOutro)
);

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

export default function HybridHomeClient({
  initialProducts = [],
  initialScenes = [],
}: {
  initialProducts?: any[];
  initialScenes?: any[];
}) {
  const { cmsData } = useCMS();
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

  const dealProducts = useMemo(() => {
    const rawFlag = cmsData?.dealSectionActive as boolean | string | undefined;
    const isActive = rawFlag === true || rawFlag === "true";
    if (!isActive || products.length === 0) return [];
    let targetIds: string[] = [];
    if (cmsData?.dealProductIds) {
      try {
        const parsed =
          typeof cmsData.dealProductIds === "string"
            ? JSON.parse(cmsData.dealProductIds)
            : cmsData.dealProductIds;
        if (Array.isArray(parsed)) targetIds = parsed.map(String);
      } catch {}
    }
    if (targetIds.length > 0) {
      const matched = products.filter((p) => targetIds.includes(String(p.id)));
      return matched.length > 0 ? matched : products.slice(0, 3);
    }
    return products.slice(0, 3);
  }, [cmsData, products]);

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

  const handleQuickAddSingle = (
    p: any,
    selectedVar?: any,
    overridePrice?: number,
    extraMeta?: { tastingBoxSize?: 4 | 6 }
  ) => {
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
      ...(extraMeta?.tastingBoxSize ? { tastingBoxSize: extraMeta.tastingBoxSize } : {}),
    });
    if (!overridePrice) {
      notify(`${p.name}${varLabel ? ` (${varLabel})` : ""} sepete eklendi.`);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("pekefe_open_cart_drawer"));
      }
    }
  };

  const handleAddCustomBox = (
    items: { product: any; variant?: any; unitPrice: number }[],
    boxSize: 4 | 6,
    discountPct: number
  ) => {
    items.forEach(({ product, variant, unitPrice }) => {
      handleQuickAddSingle(product, variant, unitPrice, { tastingBoxSize: boxSize });
    });
    notify(`${boxSize}'lü İspir Seçki Kutunuz (%${discountPct} avantajla) sepete eklendi.`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("pekefe_open_cart_drawer"));
    }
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
        ...(bundle?.id ? { bundleId: String(bundle.id) } : {}),
        ...(bundle?.title ? { bundleTitle: String(bundle.title) } : {}),
      });
    });
    notify(`${bundle.title} (${bundle.items.length} ürün) paket avantajıyla sepete eklendi.`);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("pekefe_open_cart_drawer"));
    }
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
        {/* 1. AÇILIŞ VİTRİNİ (SHIZUKU + SPRIG + FIRST CRACK HERO) */}
        <HybridShowcaseHero
          products={products}
          initialScenes={initialScenes}
          onQuickAdd={(p, selectedVar) => handleQuickAddSingle(p, selectedVar)}
        />

        {/* 2. HIZLI HÜNİ ŞERİDİ (LOJİSTİK GÜVEN RAYI + KATEGORİ MADALYONLARI) */}
        <section className="bg-[#F2EDE3] border-b border-[#8B5E3C]/16 relative z-20">
          <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-5 md:py-7 space-y-5">
            {/* Editoryal Lojistik Güvence Rayı + Direkt Koleksiyona İn */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-5 border-b border-[#8B5E3C]/15">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 flex-1">
                {/* 1. Aynı Gün Kargo */}
                <div className="pekefe-trust-card pekefe-trust-card-1 group relative overflow-hidden flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#FFFDF9] via-[#FAF4E8] to-[#F3E9D7] border border-[#C58B32]/28 hover:border-[#6B1D2F]/35 px-3.5 py-2.5 shadow-[0_6px_18px_rgba(42,31,27,0.05)] hover:shadow-[0_12px_26px_rgba(107,29,47,0.10)] hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200">
                  <span className="pekefe-trust-sheen" aria-hidden="true" />
                  <span className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-[#FFFFFF] via-[#FBF1DF] to-[#EAD7B7] border border-[#C58B32]/40 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_3px_10px_rgba(107,29,47,0.10)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <ExpressCargoIcon className="w-5 h-5 sm:w-6 sm:h-6" stroke="#6B1D2F" />
                  </span>
                  <div className="relative z-10 min-w-0 leading-tight">
                    <span className="block text-[9.5px] font-sans font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                      Hafta İçi 15:00&apos;e Kadar
                    </span>
                    <span className="block text-[12px] sm:text-[12.5px] font-sans font-bold text-[#2A1F1B] mt-0.5 truncate">
                      Aynı Gün Hızlı Kargo
                    </span>
                  </div>
                </div>

                {/* 2. Ücretsiz & Korumalı Gönderim */}
                <div className="pekefe-trust-card pekefe-trust-card-2 group relative overflow-hidden flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#FFFDF9] via-[#FAF4E8] to-[#F3E9D7] border border-[#C58B32]/28 hover:border-[#6B1D2F]/35 px-3.5 py-2.5 shadow-[0_6px_18px_rgba(42,31,27,0.05)] hover:shadow-[0_12px_26px_rgba(107,29,47,0.10)] hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200">
                  <span className="pekefe-trust-sheen" aria-hidden="true" />
                  <span className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-[#FFFFFF] via-[#FBF1DF] to-[#EAD7B7] border border-[#C58B32]/40 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_3px_10px_rgba(107,29,47,0.10)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <ProtectedShippingIcon className="w-5 h-5 sm:w-6 sm:h-6" stroke="#6B1D2F" />
                  </span>
                  <div className="relative z-10 min-w-0 leading-tight">
                    <span className="block text-[9.5px] font-sans font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                      5.000 TL Üzeri Ücretsiz
                    </span>
                    <span className="block text-[12px] sm:text-[12.5px] font-sans font-bold text-[#2A1F1B] mt-0.5 truncate">
                      Çift Kat Korumalı Kargo
                    </span>
                  </div>
                </div>

                {/* 3. Doğrudan İspir Üreticisinden */}
                <div className="pekefe-trust-card pekefe-trust-card-3 group relative overflow-hidden flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#FFFDF9] via-[#FAF4E8] to-[#F3E9D7] border border-[#C58B32]/28 hover:border-[#6B1D2F]/35 px-3.5 py-2.5 shadow-[0_6px_18px_rgba(42,31,27,0.05)] hover:shadow-[0_12px_26px_rgba(107,29,47,0.10)] hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200">
                  <span className="pekefe-trust-sheen" aria-hidden="true" />
                  <span className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-[#FFFFFF] via-[#FBF1DF] to-[#EAD7B7] border border-[#C58B32]/40 shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_3px_10px_rgba(107,29,47,0.10)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <IspirOriginSunIcon className="w-5 h-5 sm:w-6 sm:h-6" stroke="#6B1D2F" />
                  </span>
                  <div className="relative z-10 min-w-0 leading-tight">
                    <span className="block text-[9.5px] font-sans font-bold uppercase tracking-[0.14em] text-[#9A5B13]">
                      Erzurum · İspir · 2014
                    </span>
                    <span className="block text-[12px] sm:text-[12.5px] font-sans font-bold text-[#2A1F1B] mt-0.5 truncate">
                      Doğrudan Üreticisinden
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleQuickCategoryJump("Tümü")}
                className="hidden lg:inline-flex items-center gap-2.5 px-4.5 py-3 rounded-2xl bg-gradient-to-b from-[#731F33] to-[#591324] text-[#FAF7F0] text-xs font-sans font-semibold tracking-wide hover:brightness-110 transition-all shadow-[0_8px_20px_rgba(107,29,47,0.18)] cursor-pointer active:scale-[0.98] shrink-0"
              >
                <span>Koleksiyona İnin</span>
                <span className="px-2 py-0.5 rounded-full bg-[#E9C176] text-[#360C16] text-[10.5px] font-sans font-bold tabular-nums leading-none">
                  {products.length}
                </span>
                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <CategoryMedallionStrip
              categories={categories}
              activeCategory={activeCategory}
              onSelect={handleQuickCategoryJump}
              fadeFromClass="from-[#F2EDE3] via-[#F2EDE3]/75"
              ringBgHex="#F2EDE3"
            />
          </div>
        </section>

        {/* 3. ADMİN ÖNE ÇIKAN SEÇKİ (Yalnızca admin panelinden aktifse görünür — aciliyet/geri sayım yok) */}
        {dealProducts.length > 0 && (
          <section className="py-12 md:py-16 px-5 md:px-12 bg-[#EAE3D2]/65 border-b border-[#1D1A16]/10">
            <div className="max-w-[1320px] mx-auto space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#9F3524] font-semibold block">
                    HAFTANIN ÖZEL SEÇKİSİ
                  </span>
                  <h2
                    className="font-display font-bold tracking-[-0.02em] text-[#1D1A16]"
                    style={{ fontSize: "clamp(1.8rem, 3.2vw, 2.5rem)" }}
                  >
                    Öne Çıkan Rekolte Ürünleri
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-[#1D1A16]/75 max-w-md">
                  İspir yaylalarından mevsimin öne çıkan seçili mahsulleri.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {dealProducts.map((p) => (
                  <EditorialProductCard
                    key={`deal-${p.id}`}
                    product={p}
                    eyebrow="Öne Çıkan Seçki"
                    onAddToCart={(prod, v) => handleQuickAddSingle(prod, v)}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 4. DOĞRUDAN DÖNÜŞÜM: İNTERAKTİF VARYANTLI İSPİR KOLEKSİYONU */}
        <section
          id="koleksiyon"
          className="py-14 md:py-20 px-5 md:px-12 max-w-[1320px] mx-auto space-y-8 scroll-mt-24"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#8B5E3C]/16 pb-6">
            <div className="space-y-2">
              <span className="font-sans text-[11px] uppercase tracking-[0.18em] text-[#6B1D2F] font-bold block">
                ÖZEL YÖRESEL SEÇKİ
              </span>
              <h2
                className="font-display font-bold tracking-[-0.02em] leading-[1.06] text-[#261E18]"
                style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}
              >
                İspir Koleksiyonu
              </h2>
            </div>
            <div className="space-y-1.5 md:text-right max-w-md">
              <p className="font-sans text-xs sm:text-sm text-[#4A3D36] leading-relaxed">
                Hasavan bezinde toplanan beyaz dut şırası, yabani karadut özütü, yaprak pestil, cevizli köme ve yayla mahsulleri.
              </p>
              <p className="font-sans text-[11px] font-semibold text-[#8B5E3C] tabular-nums">
                {activeCategory === "Tümü"
                  ? `Gösterilen: ${visibleProducts.length} / ${filteredProducts.length} Seçkin Ürün`
                  : `${activeCategory}: ${filteredProducts.length} Ürün`}
              </p>
            </div>
          </div>

          {categories.length > 1 && (
            <div className="flex justify-start lg:justify-center">
              <div
                className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#FAF6EE]/95 border border-[#8B5E3C]/16 shadow-[0_4px_18px_rgba(38,30,24,0.04)] overflow-x-auto max-w-full no-scrollbar"
                role="group"
                aria-label="Koleksiyon kategori filtresi"
              >
                {categories.map((cat) => {
                  const isAct = activeCategory === cat.name;
                  const shortLabel =
                    cat.name === "Tümü"
                      ? "Tümü"
                      : cat.name === "Doğal Yöresel Ürünler"
                        ? "Yöresel Ürünler"
                        : cat.name === "Diğer İspir Lezzetleri"
                          ? "İspir Lezzetleri"
                          : cat.name.replace(/\s+Çeşitleri$/, "");
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      aria-pressed={isAct}
                      onClick={() => {
                        setActiveCategory(cat.name);
                        setShowAllProducts(false);
                      }}
                      className={`group shrink-0 min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl font-sans text-xs font-semibold transition-all duration-200 border cursor-pointer whitespace-nowrap ${
                        isAct
                          ? "bg-gradient-to-b from-[#731F33] to-[#591324] text-[#FFFDF8] border-[#6B1D2F] shadow-[0_3px_12px_rgba(107,29,47,0.18)]"
                          : "bg-transparent text-[#2A1F1B] border-transparent hover:bg-white hover:border-[#8B5E3C]/18 hover:text-[#6B1D2F]"
                      }`}
                    >
                      <span
                        className={`w-[22px] h-[22px] rounded-full flex items-center justify-center shrink-0 transition-all duration-200 border ${
                          isAct
                            ? "bg-white/12 border-[#E9C176]/45"
                            : "bg-gradient-to-br from-[#FFFDF8] to-[#EFE1C6] border-[#C58B32]/28 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] group-hover:border-[#C58B32]/50 group-hover:scale-105"
                        }`}
                      >
                        <CategoryMiniIcon name={cat.name} isActive={isAct} className="w-3.5 h-3.5 shrink-0" />
                      </span>
                      <span>{shortLabel}</span>
                      <span
                        className={`text-[10.5px] font-sans font-bold tabular-nums px-1.5 py-0.5 rounded-full leading-none ${
                          isAct
                            ? "bg-[#E9C176] text-[#360C16]"
                            : "bg-[#EDE3D2] text-[#4A3B34] group-hover:bg-[#6B1D2F]/10 group-hover:text-[#6B1D2F]"
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleProducts.map((p, idx) => (
              <EditorialProductCard
                key={p.id}
                product={p}
                className={
                  idx === 8 && !showAllProducts && activeCategory === "Tümü"
                    ? "md:hidden lg:flex"
                    : ""
                }
                onAddToCart={(prod, v) => handleQuickAddSingle(prod, v)}
              />
            ))}
          </div>

          {activeCategory === "Tümü" && filteredProducts.length > INITIAL_VISIBLE_COUNT && (
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setShowAllProducts((prev) => !prev)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#6B1D2F] text-[#FFFDF8] font-sans font-semibold text-xs uppercase tracking-wider hover:bg-[#521120] transition-all shadow-[0_8px_20px_rgba(107,29,47,0.16)] cursor-pointer active:scale-[0.98]"
              >
                <span>
                  {showAllProducts
                    ? "Daha Az Ürün Göster"
                    : `Tüm Koleksiyonu Gör (${filteredProducts.length} Ürün)`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* 5. VİRAL SEPET BÜYÜTME: SPRIG 4'LÜ / 6'LI KİŞİSEL SEÇKİ TEPSİSİ */}
        <TastingBoxBuilder products={products} onAddBoxToCart={handleAddCustomBox} onNotify={notify} />

        {/* 6. HAZIR SOFRALAR & PAKETLER (EDİTORYAL UYUMLU TEMA) */}
        <IspirBundlesSection products={products} onAddBundle={handleAddBundleToCart} theme="editorial" />

        {/* 7. ZANAAT VE ŞEFFAF ÜRETİM İLKELERİ (BORDO ATÖLYE) */}
        <FormaCraftShowcase />

        {/* 8. İLHAN EFE MİRASI, 5 ADIM, 4 MEVSİM, MİKROKLİMA, SUNUM REHBERİ, MÜŞTERİ DENEYİMİ & ATÖLYE */}
        <HeritageFunnelShowcase />

        {/* 9. HASAT LİSTESİ, TR-25-K-006126, MENŞEİ DOĞRULAMA & SHIZUKU KEHRİBAR KAPANIŞ */}
        <LiquidWordmarkOutro onNotify={notify} />

        <Toast isOpen={toastOpen} message={toastMsg} type="success" onClose={() => setToastOpen(false)} />
      </div>
    </MotionConfig>
  );
}
