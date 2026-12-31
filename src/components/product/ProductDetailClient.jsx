"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { trackViewItem } from "@/lib/gtm-ecommerce";
import { Toast } from "@/components/ui/Toast";
import JsonLd from "@/components/seo/JsonLd";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductConfigurator } from "@/components/product/ProductConfigurator";
import { ProductProofBento } from "@/components/product/ProductProofBento";
import { ProductTabs } from "@/components/product/ProductTabs";
import { HmfInfoSection } from "@/components/product/HmfInfoSection";
import { ProductModals } from "@/components/product/ProductModals";
import { ProductRecommendations } from "@/components/product/ProductRecommendations";
import { useProductDetailState, getVariantLabel } from "@/components/product/useProductDetailState";
import { PEKEFE_DEFAULT_CATEGORIES, resolveProductCategories } from "@/lib/category-utils";

export default function UrunDetay({
  params,
  initialProduct = null,
  initialReviews = [],
  shippingThreshold = 5000,
  shippingFee = 150,
}) {
  const state = useProductDetailState(params, initialProduct, initialReviews);
  const trackedProductIdRef = useRef(null);
  const [showStickyAtc, setShowStickyAtc] = useState(false);

  const jumpToProductTab = (tabKey) => {
    state.setActiveTab(tabKey);
    if (typeof document !== "undefined") {
      const el = document.getElementById("product-tabs");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  useEffect(() => {
    const onScroll = () => {
      setShowStickyAtc(window.scrollY > 380);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const p = state.product;
    if (!p || !p.id || trackedProductIdRef.current === p.id) return;
    trackedProductIdRef.current = p.id;
    trackViewItem({
      id: p.id,
      sku: p.sku || p.id,
      name: p.name,
      category: p.categoryDisplay || p.category,
      price: state.activePrice || p.price,
    });
  }, [state.product, state.activePrice]);

  // ── Loading Guard ─────────────────────────────────────────────────────────
  if (state.isLoading) {
    return (
      <div className="relative w-full min-h-screen bg-background flex flex-col items-center justify-center gap-6">
        <div className="animate-pulse flex flex-col lg:flex-row gap-10 w-full max-w-5xl px-6">
          <div className="bg-surface-container-low rounded-2xl w-full lg:w-1/2 aspect-square" />
          <div className="flex flex-col gap-4 flex-1 py-4">
            <div className="h-4 bg-surface-container-low rounded-full w-1/3" />
            <div className="h-8 bg-surface-container-low rounded-full w-3/4" />
            <div className="h-4 bg-surface-container-low rounded-full w-1/2" />
            <div className="h-12 bg-surface-container-low rounded-2xl w-1/4 mt-4" />
            <div className="h-10 bg-surface-container rounded-2xl w-full mt-4" />
            <div className="h-10 bg-primary/20 rounded-2xl w-full" />
          </div>
        </div>
      </div>
    );
  }

  // ── Not-Found Guard ───────────────────────────────────────────────────────
  if (!state.product) {
    return (
      <div className="relative w-full min-h-screen bg-background flex flex-col items-center justify-center gap-6 text-center px-6">
        <span className="material-symbols-outlined text-6xl text-outline-variant">inventory_2</span>
        <h1 className="font-display text-2xl text-on-surface">Ürün Bulunamadı</h1>
        <p className="text-on-surface-variant">Bu ürün mevcut değil veya kaldırılmış olabilir.</p>
        <Link
          href="/kategoriler"
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-2xl font-label-md hover:bg-primary/90 transition-colors"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          Tüm Ürünlere Dön
        </Link>
      </div>
    );
  }

  // ── Main Page Render ──────────────────────────────────────────────────────
  return (
    <div className="relative w-full min-h-screen bg-background text-on-surface pb-24 overflow-hidden">
      <div className="absolute inset-0 bg-surface-container/30 pointer-events-none opacity-40 mix-blend-multiply" />

      <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-base relative z-10">
        {/* Breadcrumbs */}
        {(() => {
          const resolved = resolveProductCategories(state.product, PEKEFE_DEFAULT_CATEGORIES);
          return (
            <nav aria-label="Sayfa konumu" className="flex items-center flex-wrap gap-2 py-8 text-on-surface-variant font-label-sm text-[11px] uppercase tracking-widest">
              <Link className="hover:text-primary transition-colors" href="/">Ana Sayfa</Link>
              <span className="material-symbols-outlined text-[12px] text-outline">chevron_right</span>
              {resolved.main ? (
                <Link className="hover:text-primary transition-colors" href={`/${resolved.main.slug}`}>
                  {resolved.main.name}
                </Link>
              ) : (
                <Link className="hover:text-primary transition-colors" href="/kategoriler">
                  {state.product?.categoryDisplay || state.product?.category || "Ürünler"}
                </Link>
              )}
              {resolved.main && resolved.sub && (
                <>
                  <span className="material-symbols-outlined text-[12px] text-outline">chevron_right</span>
                  <Link className="hover:text-primary transition-colors" href={`/${resolved.main.slug}/${resolved.sub.slug}`}>
                    {resolved.sub.name}
                  </Link>
                </>
              )}
              <span className="material-symbols-outlined text-[12px] text-outline">chevron_right</span>
              <span className="text-primary font-bold">{state.product?.name}</span>
            </nav>
          );
        })()}

        {/* ── Showcase Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start mb-16">
          <ProductGallery
            product={state.product}
            mediaList={state.mediaList}
            selectedMedia={state.selectedMedia}
            setSelectedMedia={state.setSelectedMedia}
            mainImage={state.mainImage}
            onImageClick={() => { state.setIsZoomModalOpen(true); state.setZoomScale(1); }}
          />

          <ProductConfigurator
            product={state.product}
            variantsList={state.variantsList}
            selectedVariant={state.selectedVariant}
            setSelectedVariant={state.setSelectedVariant}
            getVariantLabel={getVariantLabel}
            displayPrice={state.displayPrice}
            displayOldPrice={state.displayOldPrice}
            discountPercent={state.discountPercent}
            summaryDescription={state.summaryDescription}
            quantity={state.quantity}
            handleQuantityChange={state.handleQuantityChange}
            handleAddToCart={state.handleAddToCart}
            isFavorite={state.isFavorite}
            handleFavoriteToggle={state.handleFavoriteToggle}
            handleShareClick={state.handleShareClick}
            reviewsList={state.reviewsList}
            onReviewsClick={() => jumpToProductTab("yorumlar")}
            onReportClick={() => jumpToProductTab("besin")}
            shippingThreshold={shippingThreshold}
            shippingFee={shippingFee}
          />
        </div>

        {/* ── Tabless Bento Proof + Product-Specific Micro FAQ ── */}
        <ProductProofBento
          product={state.product}
          ingredientsText={state.ingredientsText}
          specificationsList={state.specificationsList}
          usageGuideText={state.usageGuideText}
        />

        {/* ── Tabs ── */}
        <ProductTabs
          product={state.product}
          activeTab={state.activeTab}
          setActiveTab={state.setActiveTab}
          fullDescriptionText={state.fullDescriptionText}
          specificationsList={state.specificationsList}
          harvestStoryText={state.harvestStoryText}
          ingredientsText={state.ingredientsText}
          nutrientsData={state.nutrientsData}
          hmfLevelText={state.hmfLevelText}
          ritualText={state.ritualText}
          usageGuideText={state.usageGuideText}
          reviewsList={state.reviewsList}
          setIsReviewModalOpen={state.setIsReviewModalOpen}
        />

        {/* ── HMF Bilgi Bloğu (Sadece PEKEFE Geleneksel İspir Dut Gün Pekmezi için) ── */}
        {(state.product?.slug === "ispir-dut-gun-pekmezi" ||
          state.product?.id === "PKF-DUT-PEKMEZI" ||
          state.product?.sku === "PKF-DUT-001" ||
          state.product?.name?.toLowerCase().includes("dut gün pekmezi")) && (
          <HmfInfoSection
            productName={state.product?.name}
            isMulberryMolasses={true}
          />
        )}

        {/* ── Recommendations ── */}
        <ProductRecommendations
          recommendations={state.recommendations}
          failedImages={state.failedImages}
          setFailedImages={state.setFailedImages}
          setToastMsg={state.setToastMsg}
          setToastOpen={state.setToastOpen}
        />
      </div>

      {/* ── All Modals ── */}
      <ProductModals
        product={state.product}
        isZoomModalOpen={state.isZoomModalOpen}
        setIsZoomModalOpen={state.setIsZoomModalOpen}
        zoomScale={state.zoomScale}
        setZoomScale={state.setZoomScale}
        mousePos={state.mousePos}
        setMousePos={state.setMousePos}
        isHoveringZoom={state.isHoveringZoom}
        setIsHoveringZoom={state.setIsHoveringZoom}
        selectedMedia={state.selectedMedia}
        setSelectedMedia={state.setSelectedMedia}
        mediaList={state.mediaList}
        mainImage={state.mainImage}
        isReviewModalOpen={state.isReviewModalOpen}
        setIsReviewModalOpen={state.setIsReviewModalOpen}
        newReview={state.newReview}
        setNewReview={state.setNewReview}
        handleAddReviewSubmit={state.handleAddReviewSubmit}
        isShareModalOpen={state.isShareModalOpen}
        setIsShareModalOpen={state.setIsShareModalOpen}
        displayPrice={state.displayPrice}
        getPublicShareUrl={state.getPublicShareUrl}
        getWhatsAppShareText={state.getWhatsAppShareText}
        setToastMsg={state.setToastMsg}
        setToastOpen={state.setToastOpen}
      />

      <Toast message={state.toastMsg} isOpen={state.toastOpen} onClose={() => state.setToastOpen(false)} />

      {/* ── Mobile Sticky Add-to-Cart Bar (MOFU → BOFU Conversion Booster) ── */}
      {showStickyAtc && state.product && (() => {
        const activeStock = Number(state.selectedVariant?.stock ?? state.product?.stock ?? state.product?.stock_quantity ?? 1);
        const outOfStock = activeStock <= 0;
        const vLabel = state.selectedVariant ? getVariantLabel(state.selectedVariant) : "";
        return (
          <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-[#FDFAF5]/95 dark:bg-[#1E150F]/95 backdrop-blur-md border-t border-[#B69A76]/40 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(44,29,21,0.12)] flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[#493326] dark:text-[#F2EBDD] truncate">
                {state.product.name}
              </p>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-base font-extrabold text-[#493326] dark:text-[#C58B32] tabular-nums">
                  ₺{Number(state.displayPrice || 0).toLocaleString("tr-TR")}
                </span>
                {vLabel && (
                  <span className="text-[11px] text-[#292A28]/70 dark:text-[#B69A76] truncate">· {vLabel}</span>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={outOfStock}
              onClick={state.handleAddToCart}
              className="shrink-0 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#493326] hover:bg-[#38251B] disabled:bg-stone-300 text-[#F2EBDD] text-xs font-bold tracking-wide shadow-md active:scale-95 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px]">shopping_bag</span>
              {outOfStock ? "Tükendi" : "Sepete Ekle"}
            </button>
          </div>
        );
      })()}
    </div>
  );
}
