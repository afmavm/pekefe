"use client";

import { use, useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import {
  getProductBySlug,
  fetchProductsFromApi,
  formatDbProductToStorefront,
  getProducts,
  resolveProductPrice,
} from "@/utils/productsStorage";
import { addToCart } from "@/utils/cartStorage";
import { resolveProductMediaItems } from "@/lib/utils";
import { slugifyTr } from "@/lib/category-utils";
import { getProductDetailProfile } from "@/lib/product-detail-pillars";

// Helper image translation
export const translateImage = (url) => {
  if (!url) return url;
  if (
    url.includes("/pekefe-dut-pekmezi-kavanoz.jpg") ||
    url.includes("/geleneksel-pekmez.jpg") ||
    url.includes("/geleneksel-pekmez.png")
  ) return "/pekefe-dut-pekmezi-kavanoz-tr.jpg";
  if (url.includes("/premium-pekefe-kavanoz.png")) return "/premium-pekefe-kavanoz-tr.png";
  return url;
};

// Helper variant label
export const getVariantLabel = (v) => {
  if (!v) return "";
  let attrs = v.attributes;
  if (typeof attrs === "string") { try { attrs = JSON.parse(attrs); } catch {} }
  if (attrs && typeof attrs === "object") {
    const size  = (attrs.size  || "").trim();
    const color = (attrs.color || "").trim();
    if (size && color && size !== color) return `${size} · ${color}`;
    if (size)  return size;
    if (color) return color;
    return attrs.name || v.name || v.size || "";
  }
  return v.size || v.name || "";
};

export function useProductDetailState(params, initialProduct = null, initialReviews = []) {
  const resolvedParams = use(params);
  const slugOrId = resolvedParams?.slug || resolvedParams?.id;

  const [productState, setProductState] = useState(initialProduct || null);
  const [isLoading,    setIsLoading]    = useState(!initialProduct);
  const [hasMounted,   setHasMounted]   = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    if (!initialProduct) {
      const cached = getProductBySlug(slugOrId);
      if (cached) { setProductState(cached); setIsLoading(false); }
    }

    const loadProduct = async () => {
      try {
        const res = await fetch(`/api/products/${slugOrId}?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const raw = await res.json();
          if (raw?.id) { setProductState(formatDbProductToStorefront(raw)); setIsLoading(false); return; }
        }
      } catch {}
      const all = await fetchProductsFromApi();
      const found = getProductBySlug(slugOrId);
      if (found) { setProductState(found); }
      else if (Array.isArray(all)) {
        const byId = all.find((p) => String(p.id) === String(slugOrId) || String(p.sku) === String(slugOrId) || String(p.slug) === String(slugOrId) || slugifyTr(p.name || "") === String(slugOrId));
        if (byId) setProductState(byId);
      }
      setIsLoading(false);
    };
    loadProduct();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchProductsFromApi().then(() => {
          const fresh = getProductBySlug(slugOrId);
          if (fresh) setProductState(fresh);
        });
      }
    };
    const handleUpdated = async () => {
      try {
        const res = await fetch(`/api/products/${slugOrId}?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const raw = await res.json();
          if (raw?.id) { setProductState(formatDbProductToStorefront(raw)); setIsLoading(false); return; }
        }
      } catch {}
      await fetchProductsFromApi();
      const fresh = getProductBySlug(slugOrId);
      if (fresh) setProductState(fresh);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pekefe_products_updated", handleUpdated);
    window.addEventListener("pekefe_products_changed", handleUpdated);
    window.addEventListener("storage", handleUpdated);
    window.addEventListener("focus", handleUpdated);

    // Modern BroadcastChannel for cross-tab instant 0ms synchronization
    let bc;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      try {
        bc = new BroadcastChannel("pekefe_live_sync_channel");
        bc.onmessage = () => handleUpdated();
      } catch (e) {}
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pekefe_products_updated", handleUpdated);
      window.removeEventListener("pekefe_products_changed", handleUpdated);
      window.removeEventListener("storage", handleUpdated);
      window.removeEventListener("focus", handleUpdated);
      if (bc) {
        try { bc.close(); } catch (e) {}
      }
    };
  }, [slugOrId]);

  const product = useMemo(() => {
    if (!productState) return null;
    return {
      ...productState,
      image:  productState.image  ? translateImage(productState.image)  : productState.image,
      images: productState.images ? productState.images.map(translateImage) : productState.images,
    };
  }, [productState]);

  useEffect(() => {
    if (product?.slug && typeof window !== "undefined" && slugOrId !== product.slug && slugOrId === product.id) {
      window.history.replaceState(null, "", `/urun/${product.slug}`);
    }
  }, [product, slugOrId]);

  const mediaList = useMemo(() => {
    if (!product) return [];
    const items = resolveProductMediaItems(product.image, product.images, product.videoUrl);
    const hasVideo = items.some((m) => m.type === "video");
    if (!hasVideo && /fasulye/i.test(`${product.name || ""} ${product.slug || ""}`)) {
      const heroPhoto = items[0];
      const videoItem = {
        id: "pekefe-ispir-fasulye-loop",
        type: "video",
        url: "/uploads/ispir-fasulye-loop.mp4?v=3",
        name: "İspir Şeker Fasulyesi Doku Videosu",
      };
      return heroPhoto ? [heroPhoto, videoItem, ...items.slice(1)] : [videoItem];
    }
    return items;
  }, [product]);

  const [selectedMedia, setSelectedMedia] = useState(() => (mediaList.length > 0 ? mediaList[0] : null));
  useEffect(() => {
    if (mediaList.length > 0) setSelectedMedia(mediaList[0]);
    else if (product) setSelectedMedia({ id: "def", type: "image", url: product.image || "/premium-pekefe-kavanoz.png", name: "Görsel" });
  }, [mediaList, product]);

  const variantsList = useMemo(() => {
    if (!product) return [];
    if (product.variants?.length > 0)             return product.variants;
    if (product.attributes?.variants?.length > 0) return product.attributes.variants;
    return [];
  }, [product]);

  const [selectedVariant, setSelectedVariant] = useState(() => (variantsList.length > 0 ? variantsList[0] : null));
  useEffect(() => {
    if (variantsList.length > 0) {
      setSelectedVariant((prev) => {
        if (!prev) return variantsList[0];
        const prevLabel = getVariantLabel(prev);
        return variantsList.find((v) => (v.id && prev.id && v.id === prev.id) || getVariantLabel(v) === prevLabel) || variantsList[0];
      });
    } else {
      setSelectedVariant(null);
    }
  }, [variantsList]);

  const displayPrice = useMemo(() => {
    const isB2B = Boolean(product?.is_b2b_user);
    if (selectedVariant) {
      let vAttrs = {};
      try {
        vAttrs = typeof selectedVariant.attributes === "string"
          ? JSON.parse(selectedVariant.attributes)
          : (selectedVariant.attributes || {});
      } catch {}
      if (isB2B) {
        const vB2b = Number(selectedVariant.b2bPrice ?? vAttrs.b2bPrice ?? 0);
        if (vB2b > 0) return vB2b;
      }
      if (selectedVariant.price && Number(selectedVariant.price) > 0) return Number(selectedVariant.price);
    }
    const resolved = resolveProductPrice(product);
    if (resolved > 0) return resolved;
    if (product?.price && Number(product.price) > 0) return Number(product.price);
    return 280;
  }, [selectedVariant, product]);

  const displayOldPrice = useMemo(() => {
    if (!product) return null;
    const prodSalePrice = Number(resolveProductPrice(product) || product.price || 0);
    const prodOldPrice = Number(product.oldPrice || product.list_price || product.attributes?.marketPrice || 0);

    if (selectedVariant) {
      let vAttrs = {};
      try {
        vAttrs = typeof selectedVariant.attributes === "string" 
          ? JSON.parse(selectedVariant.attributes) 
          : (selectedVariant.attributes || {});
      } catch {}

      const vOld = Number(
        selectedVariant.oldPrice || 
        selectedVariant.list_price || 
        selectedVariant.marketPrice || 
        vAttrs.oldPrice || 
        vAttrs.list_price || 
        vAttrs.marketPrice || 
        0
      );
      const vPrice = Number(selectedVariant.price || 0);

      // 1. Varyanta özel girilmiş eski liste fiyatı varsa onu göster
      if (vOld > vPrice) {
        return vOld;
      }

      // 2. Ana üründe indirim varsa, varyant fiyatına indirim oranını orantılı yansıt
      if (prodOldPrice > prodSalePrice && prodSalePrice > 0 && vPrice > 0) {
        const discountRatio = prodOldPrice / prodSalePrice;
        const dynamicOldPrice = Math.round(vPrice * discountRatio);
        if (dynamicOldPrice > vPrice) {
          return dynamicOldPrice;
        }
      }

      return null;
    }

    // Ana ürün modu: Veritabanındaki liste fiyatı satış fiyatından büyükse göster
    if (prodOldPrice > prodSalePrice) {
      return prodOldPrice;
    }
    return null;
  }, [selectedVariant, product]);

  const discountPercent = useMemo(() => {
    if (!displayOldPrice || !displayPrice || displayOldPrice <= displayPrice) return 0;
    return Math.round(((displayOldPrice - displayPrice) / displayOldPrice) * 100);
  }, [displayPrice, displayOldPrice]);

  const [quantity,          setQuantity]         = useState(1);
  const [mainImage,         setMainImage]        = useState(product?.images?.[0] ?? product?.image ?? "/premium-pekefe-kavanoz.png");
  const [activeTab,         setActiveTab]        = useState("urun_aciklamasi");
  const [failedImages,      setFailedImages]     = useState({});
  const [toastOpen,         setToastOpen]        = useState(false);
  const [toastMsg,          setToastMsg]         = useState("");
  const [isFavorite,        setIsFavorite]       = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen]= useState(false);
  const [isShareModalOpen,  setIsShareModalOpen] = useState(false);
  const [newReview,         setNewReview]        = useState({ author: "", rating: 5, comment: "" });
  const [reviewsList,       setReviewsList]      = useState(() => (Array.isArray(initialReviews) ? initialReviews : []));

  // Canlı onaylı müşteri yorumlarını veritabanından çek
  useEffect(() => {
    const slugParam = product?.slug || resolvedParams?.slug || "";
    if (!slugParam) return;
    let active = true;
    fetch(`/api/feedback?public=true&productSlug=${encodeURIComponent(slugParam)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (!active) return;
        if (!Array.isArray(rows) || rows.length === 0) {
          setReviewsList([]);
          return;
        }
        const mapped = rows.map((f) => ({
          id: String(f.id),
          author: f.name || "PEKEFE Müşterisi",
          rating: Number(f.rating || 5),
          date: f.createdAt ? new Date(f.createdAt).toLocaleDateString("tr-TR") : "",
          comment: f.message || "",
        }));
        setReviewsList(mapped);
      })
      .catch(() => {
        if (active) setReviewsList([]);
      });
    return () => { active = false; };
  }, [product?.slug, resolvedParams?.slug]);

  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [zoomScale,       setZoomScale]       = useState(1);
  const [mousePos,        setMousePos]        = useState({ x: 50, y: 50 });
  const [isHoveringZoom,  setIsHoveringZoom]  = useState(false);

  useEffect(() => {
    if (product) {
      setMainImage(product.images?.[0] ?? product.image);
      setQuantity(1);
    }
  }, [product]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isZoomModalOpen && e.key === "Escape") { setIsZoomModalOpen(false); setZoomScale(1); }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isZoomModalOpen]);

  const sessionResult = useSession();
  const session = sessionResult?.data;

  useEffect(() => {
    if (typeof window === "undefined" || !product) return;
    const key = session?.user?.email ? `favorites_${session.user.email}` : "favorites";
    const favs = JSON.parse(localStorage.getItem(key) || "[]");
    const targetId = String(product.id || slugOrId);
    setIsFavorite(favs.some((item) => String(item.id) === targetId || String(item.sku) === targetId));
  }, [product, slugOrId, session]);

  const getEffectiveAvailableStock = () => {
    const mainStock = Number(product?.stock ?? product?.stock_quantity ?? 0);
    const varStock =
      selectedVariant && selectedVariant.stock !== undefined && selectedVariant.stock !== null
        ? Number(selectedVariant.stock)
        : null;
    return varStock !== null ? Math.min(mainStock, varStock) : mainStock;
  };

  const handleQuantityChange = (val) => {
    const next = quantity + val;
    const maxAvail = getEffectiveAvailableStock();
    if (next < 1) return;
    if (maxAvail > 0 && next > maxAvail) {
      setToastMsg(`Stokta bu üründen en fazla ${maxAvail} adet bulunmaktadır.`);
      setToastOpen(true);
      setQuantity(maxAvail);
      return;
    }
    setQuantity(next);
  };

  const handleAddToCart = () => {
    if (!product) return;
    const effectiveStock = getEffectiveAvailableStock();
    if (effectiveStock <= 0) {
      setToastMsg("Üzgünüz, bu ürün şu an stokta tükenmiştir.");
      setToastOpen(true);
      return;
    }
    if (quantity > effectiveStock) {
      setToastMsg(`Stokta bu üründen sadece ${effectiveStock} adet bulunmaktadır.`);
      setToastOpen(true);
      return;
    }
    const finalPrice = selectedVariant?.price ? Number(selectedVariant.price) : Number(product.price);
    if (!finalPrice || finalPrice <= 0) {
      setToastMsg("Fiyatı 0 TL olan ürünler sepete eklenemez.");
      setToastOpen(true);
      return;
    }
    const variantLabel = getVariantLabel(selectedVariant);
    const variantId = selectedVariant?.id && String(selectedVariant.id) !== String(product.id)
      ? String(selectedVariant.id)
      : undefined;
    const uniqueCartId = variantId
      ? `${product.id}__${variantId}`
      : variantLabel
        ? `${product.id}__${variantLabel.toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, "-")}`
        : String(product.id);

    const success = addToCart(
      {
        ...product,
        id: uniqueCartId,
        productId: String(product.id),
        variantId,
        variantLabel,
        selectedVariant,
        price: finalPrice,
        stock: effectiveStock,
        sku: selectedVariant?.sku || product.sku || uniqueCartId,
      },
      quantity
    );
    if (success !== false) {
      const label = variantLabel ? ` · ${variantLabel}` : "";
      setToastMsg(`${product.name}${label} (${quantity} adet) sepete eklendi!`);
      setToastOpen(true);
    }
  };

  const handleFavoriteToggle = () => {
    if (!product) return;
    const key = session?.user?.email ? `favorites_${session.user.email}` : "favorites";
    const targetId = String(product.id || slugOrId);
    let favs = JSON.parse(localStorage.getItem(key) || "[]");
    const exists = favs.some((item) => String(item.id) === targetId || String(item.sku) === targetId);
    if (exists) {
      favs = favs.filter((item) => String(item.id) !== targetId && String(item.sku) !== targetId);
      setIsFavorite(false);
      setToastMsg(`${product.name} favorilerinizden çıkarıldı.`);
    } else {
      favs.push({
        id: targetId, name: product.name,
        price: `₺${Number(product.price).toLocaleString("tr-TR")}`,
        img: selectedMedia?.url || product.image || "/premium-pekefe-kavanoz.png",
        image: selectedMedia?.url || product.image || "/premium-pekefe-kavanoz.png",
        sku: product.sku || targetId,
        weight: product.attributes?.specsWeight || "1 Kg",
      });
      setIsFavorite(true);
      setToastMsg(`${product.name} favorilerinize eklendi! ❤️`);
    }
    localStorage.setItem(key, JSON.stringify(favs));
    setToastOpen(true);
    window.dispatchEvent(new Event("pekefe_favorites_changed"));
  };

  const getPublicShareUrl = () => {
    const slug = product?.slug || slugOrId;
    if (typeof window === "undefined") return `https://www.pekefe.com/urun/${slug}`;
    let href = window.location.origin + `/urun/${slug}`;
    if (href.includes("localhost") || href.includes("127.0.0.1")) {
      href = href.replace(/http:\/\/(localhost|127\.0\.0\.1):3000/, "https://www.pekefe.com");
    }
    return href;
  };

  const getWhatsAppShareText = () => {
    const shareUrl = getPublicShareUrl();
    const priceText = product?.price ? `₺${Number(product.price).toLocaleString("tr-TR")}` : "";
    const altitude = product?.altitude || product?.attributes?.altitude || "2000 Metre";
    const harvest  = product?.harvestSeason || product?.attributes?.harvestSeason || "Temmuz - Ağustos";
    return (
      `*${product?.name || "Pekefe Yöresel Mahsul"}*\n` +
      `✨ *Pekefe Asırlık Erzurum Mahsulleri*\n` +
      (priceText ? `💰 *Fiyat:* ${priceText}\n` : "") +
      `🏔️ *Rakım / Hasat:* ${altitude} · ${harvest}\n` +
      `🌿 *Kalite:* %100 Doğal & Coğrafi İşaretli\n\n` +
      `📸 *Ürünü İncele & Sipariş Ver:* \n${shareUrl}`
    );
  };

  const handleShareClick = async () => {
    const shareUrl  = getPublicShareUrl();
    const shareText = getWhatsAppShareText();
    if (typeof window !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: product?.name || "Pekefe Erzurum Mahsulleri", text: shareText, url: shareUrl });
        return;
      } catch (err) {
        if (err.name !== "AbortError") setIsShareModalOpen(true);
        return;
      }
    }
    setIsShareModalOpen(true);
  };

  const handleAddReviewSubmit = async (e) => {
    e.preventDefault();
    if (!newReview.author.trim() || !newReview.comment.trim()) {
      setToastMsg("Lütfen adınızı ve yorumunuzu doldurunuz.");
      setToastOpen(true);
      return;
    }
    if (newReview.comment.trim().length < 5) {
      setToastMsg("Yorumunuz en az 5 karakter olmalıdır.");
      setToastOpen(true);
      return;
    }

    const authorName = newReview.author.trim();
    const commentText = newReview.comment.trim();
    const ratingVal = Number(newReview.rating || 5);
    const targetSlug = product?.slug || resolvedParams?.slug || "";

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: authorName,
          rating: ratingVal,
          message: commentText,
          productSlug: targetSlug,
          productName: product?.name || "",
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setToastMsg(errData.error || "Yorum gönderilemedi. Lütfen tekrar deneyin.");
        setToastOpen(true);
        return;
      }
    } catch {
      setToastMsg("Bağlantı hatası. Lütfen tekrar deneyin.");
      setToastOpen(true);
      return;
    }

    setReviewsList((prev) => [
      { id: `local-${Date.now()}`, author: authorName, rating: ratingVal, date: new Date().toLocaleDateString("tr-TR"), comment: commentText },
      ...prev,
    ]);
    setIsReviewModalOpen(false);
    setNewReview({ author: "", rating: 5, comment: "" });
    setToastMsg("Değerlendirmeniz kaydedildi, yönetici onayından sonra yayına alınacaktır. Teşekkür ederiz!");
    setToastOpen(true);
  };

  const detailProfile = useMemo(() => getProductDetailProfile(product), [product]);

  const fullDescriptionText = useMemo(() => {
    if (!product) return "";
    const attrs = product.attributes || {};
    const c = product.desc || attrs.desc || product.description || attrs.description || product.recipeDetails || attrs.recipeDetails || attrs.harvestStory || product.details;
    return c?.trim() || detailProfile.defaultDescFallback;
  }, [product, detailProfile]);

  const summaryDescription = useMemo(() => {
    if (!product) return "";
    const attrs = product.attributes || {};
    const c = product.shortDesc || attrs.shortDesc || product.desc || attrs.desc || product.description || attrs.harvestStory || attrs.details || product.details;
    return c?.trim().replace(/<[^>]*>?/gm, " ").replace(/\s+/g, " ") || detailProfile.defaultDescFallback;
  }, [product, detailProfile]);

  const harvestStoryText = useMemo(() => {
    if (!product) return "";
    const attrs = product.attributes || {};
    const c = attrs.harvestStory || product.harvestStory || attrs.details || product.details || product.desc || attrs.desc || product.description;
    return c?.trim() || detailProfile.defaultStoryFallback;
  }, [product, detailProfile]);

  const ingredientsText = product?.attributes?.ingredients || product?.ingredients || detailProfile.defaultIngredients;
  const ritualText      = product?.attributes?.ritual || product?.ritual || "Serin ve kuru ortamda muhafaza edilmesi, doğal tazeliğiyle tüketilmesi tavsiye edilir.";
  const usageGuideText  = product?.attributes?.usageGuide || product?.usageGuide || ritualText;
  
  const nutrientsData = useMemo(() => {
    const raw = product?.attributes?.nutrients || product?.nutrients || {};
    return {
      energy: raw.energy || raw.nutrients_energy || "293 kcal",
      carb: raw.carb || raw.nutrients_carb || "70.2 g",
      protein: raw.protein || raw.nutrients_protein || "0.8 g",
      calcium: raw.calcium || raw.nutrients_calcium || "400 mg",
      iron: raw.iron || raw.nutrients_iron || "10.2 mg",
    };
  }, [product]);

  const hmfLevelText = product?.attributes?.hmfLevel || product?.hmfLevel || (detailProfile.isHmfApplicable ? "< 10 mg/kg (Analiz Raporlu)" : "Akredite Laboratuvar Onaylı (Katkısız)");

  const specificationsList = useMemo(() => {
    const attrs = product?.attributes || {};
    if (attrs.specifications?.length > 0)  return attrs.specifications;
    if (product?.specifications?.length > 0) return product.specifications;
    return [
      { key: "Menşei",                        value: attrs.specsMaterial   || product?.specsMaterial   || "Erzurum / İspir" },
      { key: detailProfile.specMethodLabel,   value: attrs.specsBellows    || product?.specsBellows    || detailProfile.defaultSpecMethod },
      { key: "Şeker & Katkı Durumu",          value: attrs.specsWeight     || product?.specsWeight     || detailProfile.defaultSpecSugar },
      { key: "Ambalaj Özelliği",              value: attrs.specsDimensions || product?.specsDimensions || detailProfile.defaultSpecPackaging },
      { key: detailProfile.isHmfApplicable ? "HMF Seviyesi" : "Kalite Analizi", value: hmfLevelText },
    ];
  }, [product, hmfLevelText, detailProfile]);

  const recommendations = useMemo(() => {
    // Wait until client mount before reading localStorage-backed products to avoid SSR/CSR hydration mismatch (#418)
    if (!hasMounted) return [];
    const allProds = getProducts();
    const candidates = allProds.filter(
      (p) =>
        p.id !== (product?.id || slugOrId) &&
        p.slug !== slugOrId &&
        Number(p.price || 0) > 0
    );
    const inStock = candidates.filter((p) => Number(p.stock ?? p.stock_quantity ?? 0) > 0);
    const pool = inStock.length >= 4 ? inStock : candidates;
    return pool
      .slice(0, 4)
      .map((p) => ({
        ...p,
        image:  p.image  ? translateImage(p.image)  : p.image,
        images: p.images ? p.images.map(translateImage) : p.images,
      }));
  }, [hasMounted, slugOrId, product]);

  const productSchema = product ? {
    "@context": "https://schema.org/",
    "@type":    "Product",
    name:       product.name,
    image:      product.images?.[0] ? `https://www.pekefe.com${product.images[0]}` : "https://www.pekefe.com/pekefe-dut-pekmezi-kavanoz-tr.jpg",
    description: product.seoDesc || product.shortDesc || product.description || product.details,
    sku:        product.sku || product.id,
    brand:      { "@type": "Brand", name: "PEKEFE" },
    offers:     { "@type": "Offer", url: `https://www.pekefe.com/urun/${product.slug || product.id}`, priceCurrency: "TRY", price: displayPrice, itemCondition: "https://schema.org/NewCondition", availability: "https://schema.org/InStock" },
  } : null;

  return {
    slugOrId, product, isLoading, mediaList, selectedMedia, setSelectedMedia,
    variantsList, selectedVariant, setSelectedVariant, displayPrice, displayOldPrice, discountPercent, quantity, handleQuantityChange,
    mainImage, activeTab, setActiveTab, failedImages, setFailedImages, toastOpen, setToastOpen,
    toastMsg, setToastMsg, isFavorite, handleFavoriteToggle, handleAddToCart,
    isReviewModalOpen, setIsReviewModalOpen, isShareModalOpen, setIsShareModalOpen,
    newReview, setNewReview, reviewsList, handleAddReviewSubmit, handleShareClick,
    getPublicShareUrl, getWhatsAppShareText, isZoomModalOpen, setIsZoomModalOpen,
    zoomScale, setZoomScale, mousePos, setMousePos, isHoveringZoom, setIsHoveringZoom,
    fullDescriptionText, summaryDescription, harvestStoryText, ingredientsText,
    ritualText, usageGuideText, nutrientsData, hmfLevelText, specificationsList, recommendations, productSchema,
  };
}
