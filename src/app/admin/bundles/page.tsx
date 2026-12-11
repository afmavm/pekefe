"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useProduct } from "@/context/ProductContext";
import { parseNumericPrice } from "@/utils/productsStorage";
import {
  Package,
  Plus,
  Save,
  Trash2,
  ArrowUp,
  ArrowDown,
  Search,
  Check,
  X,
  Eye,
  EyeOff,
  RotateCcw,
  ExternalLink,
  Sparkles,
  Percent,
} from "lucide-react";
import { toast } from "sonner";

interface BundleConfigItem {
  id: string;
  eyebrow: string;
  title: string;
  badge: string;
  discountPct: number;
  active: boolean;
  sortOrder: number;
  productIds: string[];
}

const trNorm = (str: string) =>
  String(str || "")
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");

const MEASURE_REGEX = /\b\d+(?:[.,]\d+)?\s*(?:kg|gr|g|ml|lt|l|adet|paket|kavanoz)\b/i;

function getProductMeasure(product: any): string {
  if (!product) return "";
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length > 0) {
    const v = variants[0];
    let vAttrs = v?.attributes;
    if (typeof vAttrs === "string") {
      try { vAttrs = JSON.parse(vAttrs); } catch { vAttrs = {}; }
    }
    const lbl = String(vAttrs?.size || vAttrs?.gramaj || vAttrs?.weight || v?.size || v?.name || "").trim();
    if (lbl) return lbl;
  }
  if (product.weight && Number(product.weight) > 0) {
    return `${product.weight} ${product.unit || "gr"}`;
  }
  const m = String(product.meta || product.name || "").match(MEASURE_REGEX);
  if (m) return m[0].trim();
  if (product.unit) {
    const u = String(product.unit).toLocaleUpperCase("tr-TR");
    if (u === "KG") return "1 Kg";
    if (u === "ADET") return "1 Adet";
    if (u === "PKT" || u === "PAKET") return "1 Paket";
    return String(product.unit);
  }
  return "1 Adet";
}

function buildDefaultBundlesFromCatalog(catalog: any[]): BundleConfigItem[] {
  const findId = (pred: (lower: string) => boolean) => {
    const found = catalog.find((p) => pred(String(p.name || "").toLocaleLowerCase("tr-TR")));
    return found ? String(found.id) : null;
  };

  const defs = [
    {
      id: "bundle-kahvalti",
      eyebrow: "Sabahların en özel ritüeli",
      title: "İspir Kahvaltı Sofrası",
      badge: "En Çok Tercih Edilen",
      discountPct: 10,
      matchers: [
        (n: string) => n.includes("dut pekmezi") && !n.includes("karadut"),
        (n: string) => n.includes("kuru kaymak"),
        (n: string) => n.includes("horis"),
        (n: string) => n.includes("yayla tereya"),
      ],
    },
    {
      id: "bundle-kis-enerji",
      eyebrow: "Katkısız & ilave şekersiz",
      title: "İspir Kış & İkram Paketi",
      badge: "Kış Favorisi",
      discountPct: 10,
      matchers: [
        (n: string) => n.includes("dut pekmezi") && !n.includes("karadut"),
        (n: string) => n.includes("tek çekim") && n.includes("köme"),
        (n: string) => n.includes("sade dut pestili"),
        (n: string) => n.includes("ceviz içi") || n.includes("ceviz ici"),
      ],
    },
    {
      id: "bundle-peynir-sofrasi",
      eyebrow: "Yayla sütünden olgunlaşmış",
      title: "Erzurum Peynir Seçkisi",
      badge: "Yöresel Seçki",
      discountPct: 10,
      matchers: [
        (n: string) => n.includes("civil peynir"),
        (n: string) => n.includes("göğermiş") || n.includes("gogermis"),
        (n: string) => n.includes("eski kaşar") || n.includes("eski kasar"),
        (n: string) => n.includes("köy tereya") || n.includes("koy tereya"),
      ],
    },
    {
      id: "bundle-ispir-kiler",
      eyebrow: "Çoruh Vadisi'nden mutfağınıza",
      title: "İspir Yöresel Kiler Paketi",
      badge: "Coğrafi İşaretli Seçki",
      discountPct: 10,
      matchers: [
        (n: string) => n.includes("fasulye"),
        (n: string) => n.includes("reyhan"),
        (n: string) => n.includes("aşma") || n.includes("asma"),
        (n: string) => n.includes("dut kurusu"),
      ],
    },
  ];

  return defs.map((d, idx) => ({
    id: d.id,
    eyebrow: d.eyebrow,
    title: d.title,
    badge: d.badge,
    discountPct: d.discountPct,
    active: true,
    sortOrder: idx,
    productIds: d.matchers.map((fn) => findId(fn)).filter(Boolean) as string[],
  }));
}

export default function AdminBundlesPage() {
  const { products: contextProducts } = useProduct();
  const [fallbackProducts, setFallbackProducts] = useState<any[]>([]);
  const [sectionActive, setSectionActive] = useState<boolean>(true);
  const [bundles, setBundles] = useState<BundleConfigItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [productSearch, setProductSearch] = useState<string>("");
  const [usingDefaultsNotice, setUsingDefaultsNotice] = useState<boolean>(false);

  // Fallback fetch if ProductContext isn't populated yet
  useEffect(() => {
    if (Array.isArray(contextProducts) && contextProducts.length > 0) return;
    fetch("/api/products?published=true", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.products || [];
        setFallbackProducts(list);
      })
      .catch(() => {});
  }, [contextProducts]);

  const catalog = useMemo(() => {
    const src = Array.isArray(contextProducts) && contextProducts.length > 0 ? contextProducts : fallbackProducts;
    return src.filter((p) => p && !p.isRawMaterial && p.isDeleted !== true && p.active !== false);
  }, [contextProducts, fallbackProducts]);

  const productMap = useMemo(() => {
    const map = new Map<string, any>();
    for (const p of catalog) {
      map.set(String(p.id), p);
    }
    return map;
  }, [catalog]);

  // Load saved bundles from /api/bundles
  useEffect(() => {
    let mounted = true;
    fetch("/api/bundles", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { active: true, bundles: [] }))
      .then((data) => {
        if (!mounted) return;
        setSectionActive(data?.active !== false);
        if (Array.isArray(data?.bundles) && data.bundles.length > 0) {
          setBundles(data.bundles);
          setEditingId(data.bundles[0].id);
          setUsingDefaultsNotice(false);
        } else if (catalog.length > 0) {
          const defaults = buildDefaultBundlesFromCatalog(catalog);
          setBundles(defaults);
          setEditingId(defaults[0]?.id || null);
          setUsingDefaultsNotice(true);
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [catalog.length]);

  const editingBundle = useMemo(
    () => bundles.find((b) => b.id === editingId) || null,
    [bundles, editingId]
  );

  const filteredCatalog = useMemo(() => {
    const q = trNorm(productSearch).trim();
    if (!q) return catalog;
    const tokens = q.split(/\s+/).filter(Boolean);
    return catalog.filter((p) => {
      const hay = trNorm(`${p.name || ""} ${p.category || ""} ${p.sku || ""}`);
      return tokens.every((t) => hay.includes(t));
    });
  }, [catalog, productSearch]);

  const updateBundle = (id: string, patch: Partial<BundleConfigItem>) => {
    setBundles((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    setIsDirty(true);
  };

  const handleAddBundle = () => {
    const newId = `bundle-${Date.now()}`;
    const newItem: BundleConfigItem = {
      id: newId,
      eyebrow: "İspir'den özel seçki",
      title: "Yeni Yöresel Paket",
      badge: "Özel Paket",
      discountPct: 10,
      active: true,
      sortOrder: bundles.length,
      productIds: [],
    };
    setBundles((prev) => [...prev, newItem]);
    setEditingId(newId);
    setIsDirty(true);
  };

  const handleDeleteBundle = (id: string) => {
    setBundles((prev) => {
      const next = prev.filter((b) => b.id !== id).map((b, idx) => ({ ...b, sortOrder: idx }));
      if (editingId === id) setEditingId(next[0]?.id || null);
      return next;
    });
    setIsDirty(true);
  };

  const handleMoveBundle = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= bundles.length) return;
    setBundles((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy.map((b, i) => ({ ...b, sortOrder: i }));
    });
    setIsDirty(true);
  };

  const toggleProductInEditing = (prodId: string) => {
    if (!editingBundle) return;
    const exists = editingBundle.productIds.includes(prodId);
    if (exists) {
      updateBundle(editingBundle.id, {
        productIds: editingBundle.productIds.filter((id) => id !== prodId),
      });
    } else {
      if (editingBundle.productIds.length >= 4) {
        toast.warning("Bir pakete en fazla 4 ürün ekleyebilirsiniz.");
        return;
      }
      updateBundle(editingBundle.id, {
        productIds: [...editingBundle.productIds, prodId],
      });
    }
  };

  const handleResetDefaults = () => {
    const defaults = buildDefaultBundlesFromCatalog(catalog);
    setBundles(defaults);
    setEditingId(defaults[0]?.id || null);
    setSectionActive(true);
    setIsDirty(true);
    toast.info("Varsayılan 4 İspir paketi yüklendi. Kaydet butonuna basarak yayınlayabilirsiniz.");
  };

  const handleSave = async () => {
    const invalid = bundles.find((b) => b.active && b.productIds.length < 2);
    if (invalid) {
      toast.error(`"${invalid.title}" paketi aktif ama en az 2 ürün seçilmemiş.`);
      setEditingId(invalid.id);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/bundles", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          active: sectionActive,
          bundles: bundles.map((b, idx) => ({ ...b, sortOrder: idx })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Kaydedilemedi");
      setIsDirty(false);
      setUsingDefaultsNotice(false);
      toast.success("Yöresel Paketler başarıyla kaydedildi ve mağazada güncellendi!");
    } catch (err: any) {
      toast.error(err?.message || "Kaydetme sırasında hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const calcBundlePrices = (b: BundleConfigItem) => {
    const items = b.productIds.map((id) => productMap.get(id)).filter(Boolean);
    const originalTotal = items.reduce(
      (sum, p) => sum + (parseNumericPrice(p.sale_price ?? p.price ?? p.list_price) || 0),
      0
    );
    const discountedTotal = Math.round(originalTotal * (1 - (b.discountPct || 0) / 100));
    const savings = Math.max(0, originalTotal - discountedTotal);
    return { items, originalTotal, discountedTotal, savings };
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/70">
            <Sparkles className="w-3.5 h-3.5" />
            Ana Sayfa Satış Kurgusu
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Yöresel Paketler Yönetimi</h1>
          <p className="text-sm text-slate-500">
            Ana sayfadaki &ldquo;Özenle Eşleştirilmiş Yöresel Paketler&rdquo; kartlarını, ürünlerini ve indirim oranlarını buradan yönetin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Global Section Toggle */}
          <button
            type="button"
            onClick={() => {
              setSectionActive((v) => !v);
              setIsDirty(true);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              sectionActive
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
            }`}
          >
            {sectionActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {sectionActive ? "Ana Sayfada Yayında" : "Ana Sayfada Gizli"}
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Varsayılanları Yükle
          </button>

          <button
            type="button"
            onClick={handleAddBundle}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#610000] bg-[#FAF0E2] border border-[#8B5E3C]/25 hover:bg-[#F3E2CA] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Yeni Paket Ekle
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-sm transition-all cursor-pointer ${
              isDirty
                ? "bg-[#610000] hover:bg-[#4A0000] ring-2 ring-amber-400/50"
                : "bg-slate-800 hover:bg-slate-900"
            } disabled:opacity-60`}
          >
            <Save className="w-4 h-4" />
            {saving ? "Kaydediliyor..." : isDirty ? "Değişiklikleri Kaydet" : "Kaydet"}
          </button>
        </div>
      </div>

      {usingDefaultsNotice && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-900 flex items-center justify-between gap-3">
          <span>
            Şu an mağazadaki <strong>varsayılan 4 İspir paketi</strong> önizleniyor. Düzenleme yapıp <strong>Değişiklikleri Kaydet</strong> butonuna bastığınızda veritabanına kaydedilerek tamamen dinamik yönetime geçilir.
          </span>
          <Link
            href="/#paketler"
            target="_blank"
            className="shrink-0 inline-flex items-center gap-1 font-bold text-[#610000] hover:underline"
          >
            Mağazada Gör <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Paketler yükleniyor...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT: Bundle Cards List (5 cols) */}
          <div className="xl:col-span-5 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                Tanımlı Paketler ({bundles.length})
              </h2>
              <span className="text-xs text-slate-400">Düzenlemek için seçin</span>
            </div>

            {bundles.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
                <Package className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-600">Henüz paket eklenmedi</p>
                <button
                  type="button"
                  onClick={handleAddBundle}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#610000] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> İlk Paketi Oluştur
                </button>
              </div>
            ) : (
              bundles.map((b, idx) => {
                const { items, originalTotal, discountedTotal, savings } = calcBundlePrices(b);
                const isSelected = editingId === b.id;
                return (
                  <div
                    key={b.id}
                    onClick={() => setEditingId(b.id)}
                    className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#FFFDF9] border-[#610000] ring-2 ring-[#610000]/15 shadow-sm"
                        : "bg-white border-slate-200 hover:border-slate-300"
                    } ${!b.active ? "opacity-65" : ""}`}
                  >
                    <div className="flex items-start gap-3.5">
                      {/* 2x2 Mini Collage */}
                      <div className="w-20 h-20 rounded-xl bg-[#F6EFE4] border border-[#8B5E3C]/15 p-1 grid grid-cols-2 gap-1 shrink-0">
                        {[0, 1, 2, 3].map((slot) => {
                          const prod = items[slot];
                          return (
                            <div
                              key={slot}
                              className="relative bg-white rounded-md overflow-hidden border border-slate-100"
                            >
                              {prod?.image ? (
                                <Image
                                  src={prod.image}
                                  alt={prod.name || "Ürün"}
                                  fill
                                  sizes="40px"
                                  className="object-contain p-0.5"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-300">
                                  +
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full bg-[#610000] text-white text-[10px] font-bold">
                            {b.badge || "Paket"}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-300 text-slate-900 text-[10px] font-black">
                            -%{b.discountPct}
                          </span>
                          {!b.active && (
                            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                              Pasif
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-sm text-slate-900 truncate">{b.title}</h3>
                        <p className="text-[11px] text-slate-500">
                          {items.length} ürün ·{" "}
                          <span className="line-through text-slate-400">
                            ₺{originalTotal.toLocaleString("tr-TR")}
                          </span>{" "}
                          <strong className="text-[#610000]">
                            ₺{discountedTotal.toLocaleString("tr-TR")}
                          </strong>
                          {savings > 0 && (
                            <span className="ml-1 text-emerald-700 font-semibold">
                              (₺{savings.toLocaleString("tr-TR")} kazanç)
                            </span>
                          )}
                        </p>
                      </div>

                      {/* Quick Actions */}
                      <div
                        className="flex flex-col items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveBundle(idx, -1)}
                            disabled={idx === 0}
                            title="Yukarı Taşı"
                            className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveBundle(idx, 1)}
                            disabled={idx === bundles.length - 1}
                            title="Aşağı Taşı"
                            className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateBundle(b.id, { active: !b.active })}
                            title={b.active ? "Pasife Al" : "Aktif Et"}
                            className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:text-emerald-700 cursor-pointer"
                          >
                            {b.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBundle(b.id)}
                            title="Paketi Sil"
                            className="p-1 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* RIGHT: Active Bundle Editor (7 cols) */}
          <div className="xl:col-span-7">
            {!editingBundle ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                Soldan bir paket seçin veya yeni paket oluşturun.
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-6 py-4 bg-[#FAF5EC] border-b border-[#8B5E3C]/15 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A5B13]">
                      Paket Düzenleyici
                    </span>
                    <h2 className="text-lg font-bold text-[#5D1924]">{editingBundle.title}</h2>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingBundle.active}
                      onChange={(e) => updateBundle(editingBundle.id, { active: e.target.checked })}
                      className="w-4 h-4 accent-[#610000] rounded"
                    />
                    Yayında
                  </label>
                </div>

                <div className="p-6 space-y-6">
                  {/* Text Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Paket Başlığı</label>
                      <input
                        type="text"
                        value={editingBundle.title}
                        onChange={(e) => updateBundle(editingBundle.id, { title: e.target.value })}
                        placeholder="Örn: İspir Kahvaltı Sofrası"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:outline-none focus:border-[#610000]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Üst Kısa Not (İtalik)</label>
                      <input
                        type="text"
                        value={editingBundle.eyebrow}
                        onChange={(e) => updateBundle(editingBundle.id, { eyebrow: e.target.value })}
                        placeholder="Örn: Sabahların en özel ritüeli"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#610000]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">Sol Üst Rozet</label>
                      <input
                        type="text"
                        value={editingBundle.badge}
                        onChange={(e) => updateBundle(editingBundle.id, { badge: e.target.value })}
                        placeholder="Örn: En Çok Tercih Edilen"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#610000]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                        <span>Paket İndirim Oranı (%)</span>
                        <span className="text-[#610000] font-black">%{editingBundle.discountPct}</span>
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={40}
                          step={1}
                          value={editingBundle.discountPct}
                          onChange={(e) =>
                            updateBundle(editingBundle.id, { discountPct: Number(e.target.value) })
                          }
                          className="flex-1 accent-[#610000]"
                        />
                        <div className="relative w-20">
                          <input
                            type="number"
                            min={0}
                            max={60}
                            value={editingBundle.discountPct}
                            onChange={(e) =>
                              updateBundle(editingBundle.id, {
                                discountPct: Math.min(60, Math.max(0, Number(e.target.value) || 0)),
                              })
                            }
                            className="w-full pl-3 pr-6 py-2 rounded-xl border border-slate-200 text-sm font-bold text-center"
                          />
                          <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live Price Summary */}
                  {(() => {
                    const { items, originalTotal, discountedTotal, savings } = calcBundlePrices(editingBundle);
                    return (
                      <div className="bg-[#FAF5EC] rounded-xl border border-[#8B5E3C]/20 p-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#9A5B13]">
                            Seçili Ürünler ({items.length} / 4)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {items.length === 0 ? (
                              <span className="text-xs text-slate-500">Aşağıdan en az 2 ürün seçin</span>
                            ) : (
                              items.map((p) => (
                                <span
                                  key={p.id}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#8B5E3C]/20 text-xs font-semibold text-slate-800"
                                >
                                  {p.name}
                                  <button
                                    type="button"
                                    onClick={() => toggleProductInEditing(String(p.id))}
                                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs text-slate-400 line-through">
                            ₺{originalTotal.toLocaleString("tr-TR")}
                          </div>
                          <div className="text-xl font-black text-[#610000]">
                            ₺{discountedTotal.toLocaleString("tr-TR")}
                          </div>
                          {savings > 0 && (
                            <span className="inline-block text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                              ₺{savings.toLocaleString("tr-TR")} kazanç
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Catalog Product Picker */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        Katalogdan Ürün Seç (En az 2, en fazla 4 ürün)
                      </label>
                      <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="search"
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="Ürün veya kategori ara..."
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#610000]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                      {filteredCatalog.map((p) => {
                        const pid = String(p.id);
                        const isPicked = editingBundle.productIds.includes(pid);
                        const priceNum = parseNumericPrice(p.sale_price ?? p.price ?? p.list_price);
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => toggleProductInEditing(pid)}
                            className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              isPicked
                                ? "bg-[#FAF0E2] border-[#610000] shadow-xs"
                                : "bg-white border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            <div className="relative w-12 h-12 rounded-lg bg-white border border-slate-100 overflow-hidden shrink-0">
                              <Image
                                src={p.image || "/pekefe-dut-pekmezi-kavanoz-tr.jpg"}
                                alt={p.name || "Ürün"}
                                fill
                                sizes="48px"
                                className="object-contain p-1"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/70">
                                  {getProductMeasure(p)}
                                </span>
                                <span className="text-[11px] text-slate-500 truncate">{p.category}</span>
                              </div>
                              <p className="text-xs font-extrabold text-[#610000] mt-0.5">
                                ₺{priceNum.toLocaleString("tr-TR")}
                              </p>
                            </div>
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                                isPicked
                                  ? "bg-[#610000] text-white border-[#610000]"
                                  : "bg-slate-50 text-slate-300 border-slate-200"
                              }`}
                            >
                              {isPicked ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
