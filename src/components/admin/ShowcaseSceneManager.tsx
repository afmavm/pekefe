"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Edit,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_SHOWCASE_SCENES,
  SHOWCASE_THEME_PRESETS,
  type ShowcaseMediaItem,
  type ShowcasePropItem,
  type ShowcaseScene,
} from "@/lib/showcase-scenes";

const BUILTIN_CUTOUT_SUGGESTIONS = [
  { label: "İspir Gün Pekmezi", url: "/cutouts/pekmez-jar.webp" },
  { label: "İspir Karadut Pekmezi", url: "/cutouts/karadut-jar.webp" },
  { label: "Çift Çekim Köme", url: "/cutouts/kome-cift-cekim.webp" },
  { label: "Yayla Sade Yağ (1 Kg)", url: "/cutouts/sade-yag-1kg.webp" },
  { label: "İspir Fasulyesi (Kâse)", url: "/cutouts/ispir-fasulye-bowl.webp" },
  { label: "İspir Kuru Kaymak", url: "/cutouts/kuru-kaymak.webp" },
  { label: "Yaprak Dut Pestili", url: "/cutouts/pestil-yaprak.webp" },
];

const BUILTIN_PROP_SUGGESTIONS = [
  { label: "İspir Fasulyesi Tanesi", url: "/cutouts/prop-fasulye-single.webp" },
  { label: "Üçlü Fasulye & Yaprak", url: "/cutouts/prop-fasulye-trio.webp" },
  { label: "Kuru Kaymak Yaprağı", url: "/cutouts/prop-kaymak-piece.webp" },
  { label: "Yayla Kekik Dalı", url: "/cutouts/prop-thyme-sprig.webp" },
  { label: "Beyaz Dut Salkımı", url: "/cutouts/prop-mulberries.webp" },
  { label: "Karadut Çifti", url: "/cutouts/prop-karadut-pair.webp" },
  { label: "Köme Dilimi", url: "/cutouts/prop-kome-coin.webp" },
  { label: "Sade Yağ Buklesi", url: "/cutouts/prop-sade-yag-curl.webp" },
];

const DEFAULT_FLOATING_BY_KEY: Record<string, ShowcasePropItem[]> = {
  "gun-pekmezi": [
    { id: "def-p-1", src: "/cutouts/prop-mulberries.webp", position: "top-left" },
    { id: "def-p-2", src: "/cutouts/prop-dut-single.webp", position: "top-right" },
    { id: "def-p-3", src: "/cutouts/prop-dut-single.webp", position: "bottom-right" },
    { id: "def-p-4", src: "/cutouts/prop-dut-single.webp", position: "bottom-left" },
  ],
  karadut: [
    { id: "def-k-1", src: "/cutouts/prop-karadut-pair.webp", position: "top-left" },
    { id: "def-k-2", src: "/cutouts/prop-karadut-single.webp", position: "top-right" },
    { id: "def-k-3", src: "/cutouts/prop-karadut-single.webp", position: "bottom-right" },
    { id: "def-k-4", src: "/cutouts/prop-karadut-single.webp", position: "bottom-left" },
  ],
  kome: [
    { id: "def-ko-1", src: "/cutouts/prop-kome-coin.webp", position: "top-left" },
    { id: "def-ko-2", src: "/cutouts/prop-kome-slices.webp", position: "top-right" },
    { id: "def-ko-3", src: "/cutouts/prop-kome-coin.webp", position: "bottom-right" },
    { id: "def-ko-4", src: "/cutouts/prop-dut-single.webp", position: "bottom-left" },
  ],
  "sade-yag": [
    { id: "def-s-1", src: "/cutouts/prop-wheat-stalks.webp", position: "top-left" },
    { id: "def-s-2", src: "/cutouts/prop-sade-yag-curl.webp", position: "bottom-left" },
    { id: "def-s-3", src: "/cutouts/prop-baklava-piece.webp", position: "bottom-right" },
  ],
};

function createEmptyScene(nextNum: number): ShowcaseScene {
  const theme = SHOWCASE_THEME_PRESETS[3];
  const padded = String(nextNum).padStart(2, "0");
  return {
    id: `scene-${Date.now()}`,
    num: padded,
    key: `vitrin-${Date.now()}`,
    wordmark: "YENİ ÜRÜN",
    eyebrow: `İSPİR SEÇKİSİ · NO. ${padded}`,
    titleTop: "İspir Yöresel",
    titleBottom: "Özel Mahsul",
    italicTagline: "Doğrudan Erzurum İspir yaylalarından sofranıza ulaşan saf lezzet.",
    desc: "Geleneksel yöntemlerle özenle hazırlanan, katkısız ve doğal İspir mahsulü.",
    chips: ["Doğal & Katkısız", "İspir Menşei", "Yeni Mahsul"],
    harvestStages: [
      { id: 0, code: "01 · Hasat", shortTab: "01 · Hasat", title: "Özenli Seçim", detail: "Mevsiminde toplanan en seçkin mahsuller." },
      { id: 1, code: "02 · Üretim", shortTab: "02 · Üretim", title: "Geleneksel İşleme", detail: "Katkı ve koruyucu olmadan doğal yöntemle hazırlanır." },
      { id: 2, code: "03 · Sunum", shortTab: "03 · Sunum", title: "Taze Sevkiyat", detail: "Korumalı ambalajla aynı gün kargoya verilir." },
    ],
    cutoutSrc: "/cutouts/ispir-fasulye-bowl.webp",
    canvasBg: theme.canvasBg,
    floodHex: theme.floodHex,
    waveHex: theme.waveHex,
    inkHex: theme.inkHex,
    mutedHex: theme.mutedHex,
    glassBg: theme.glassBg,
    glassBorder: theme.glassBorder,
    ctaBgHex: theme.ctaBgHex,
    ctaTextHex: theme.ctaTextHex,
    isDark: theme.isDark,
    storyImgSrc: "/uploads/ispir-fasulye-kase.webp",
    storyImgCaption: "İspir Geleneksel Hasat",
    storyMedia: [],
    floatingProps: [],
    fallbackSpecs: [
      { label: "Menşei", value: "İspir / Erzurum" },
      { label: "Hasat", value: "Yeni Mahsul" },
      { label: "İçindekiler", value: "%100 Doğal & Katkısız" },
      { label: "Paketleme", value: "Özel Korumalı Ambalaj" },
    ],
    matchKeywords: [],
    active: true,
  };
}

export default function ShowcaseSceneManager() {
  const [scenes, setScenes] = useState<ShowcaseScene[]>(DEFAULT_SHOWCASE_SCENES);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<ShowcaseScene | null>(null);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [manualMediaUrl, setManualMediaUrl] = useState("");
  const [manualMediaCaption, setManualMediaCaption] = useState("");
  const [manualMediaType, setManualMediaType] = useState<"image" | "video">("image");

  const cutoutInputRef = useRef<HTMLInputElement>(null);
  const heroVideoInputRef = useRef<HTMLInputElement>(null);
  const storyMediaInputRef = useRef<HTMLInputElement>(null);
  const propInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/showcase-scenes?all=1&t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`/api/products?t=${Date.now()}`, { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([sceneData, prodData]) => {
        if (Array.isArray(sceneData?.scenes) && sceneData.scenes.length > 0) {
          setScenes(sceneData.scenes);
        }
        const prodArr = Array.isArray(prodData) ? prodData : prodData?.products || [];
        setProducts(prodArr.filter((p: any) => p && !p.isDeleted));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const persistScenes = async (updated: ShowcaseScene[], message?: string) => {
    setSaving(true);
    try {
      const normalized = updated.map((s, idx) => ({
        ...s,
        num: String(idx + 1).padStart(2, "0"),
      }));
      const res = await fetch("/api/showcase-scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenes: normalized }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Kayıt başarısız");
      }
      setScenes(data.scenes || normalized);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("pekefe_showcase_scenes_changed"));
      }
      toast.success(message || "Ana vitrin sahneleri kaydedildi ve yayına alındı.");
    } catch (err: any) {
      toast.error(err?.message || "Vitrin sahneleri kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const uploadFile = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok || !data?.url) {
      throw new Error(data?.error || "Dosya yüklenemedi");
    }
    return String(data.url);
  };

  const handleOpenAdd = () => {
    setEditingIdx(null);
    setForm(createEmptyScene(scenes.length + 1));
    setManualMediaUrl("");
    setManualMediaCaption("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (idx: number) => {
    const target = scenes[idx];
    const cloned: ShowcaseScene = JSON.parse(JSON.stringify(target));
    if ((!cloned.floatingProps || cloned.floatingProps.length === 0) && DEFAULT_FLOATING_BY_KEY[cloned.key]) {
      cloned.floatingProps = JSON.parse(JSON.stringify(DEFAULT_FLOATING_BY_KEY[cloned.key]));
    }
    if (!Array.isArray(cloned.storyMedia) || cloned.storyMedia.length === 0) {
      cloned.storyMedia = cloned.storyImgSrc
        ? [{ id: `m-${Date.now()}`, type: "image", url: cloned.storyImgSrc, caption: cloned.storyImgCaption || "" }]
        : [];
    }
    setEditingIdx(idx);
    setForm(cloned);
    setManualMediaUrl("");
    setManualMediaCaption("");
    setIsModalOpen(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (!form.titleTop.trim() || !form.wordmark.trim()) {
      toast.error("Sekme Adı ve Başlık zorunludur.");
      return;
    }

    const mediaList = Array.isArray(form.storyMedia) ? form.storyMedia : [];
    const primaryImg =
      mediaList.find((m) => m.type === "image")?.url ||
      mediaList[0]?.poster ||
      form.storyImgSrc ||
      form.cutoutSrc;

    const syncedForm: ShowcaseScene = {
      ...form,
      wordmark: form.wordmark.trim().toUpperCase(),
      storyImgSrc: primaryImg || "/uploads/ispir-saf-beyaz-dut-toplama.webp",
      storyImgCaption: form.storyImgCaption || mediaList[0]?.caption || `${form.titleTop} ${form.titleBottom}`,
    };

    const next =
      editingIdx === null
        ? [...scenes, syncedForm]
        : scenes.map((item, idx) => (idx === editingIdx ? syncedForm : item));

    await persistScenes(next, editingIdx === null ? "Yeni vitrin ürünü eklendi." : "Vitrin sahnesi güncellendi.");
    setIsModalOpen(false);
  };

  const handleCutoutUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    setUploadingField("cutout");
    try {
      const url = await uploadFile(file);
      if (url) {
        setForm({ ...form, cutoutSrc: url });
        toast.success("Ana vitrin ürün görseli yüklendi.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Görsel yüklenemedi.");
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  };

  const handleHeroVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    setUploadingField("heroVideo");
    try {
      const url = await uploadFile(file);
      if (url) {
        setForm({ ...form, heroVideoSrc: url, heroVideoPoster: form.heroVideoPoster || form.storyImgSrc });
        toast.success("Merkez vitrin videosu yüklendi.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Video yüklenemedi.");
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  };

  const handleStoryMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !form) return;
    setUploadingField("storyMedia");
    try {
      const uploadedItems: ShowcaseMediaItem[] = [];
      for (const file of files) {
        const url = await uploadFile(file);
        if (!url) continue;
        const isVid = file.type.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(file.name);
        uploadedItems.push({
          id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type: isVid ? "video" : "image",
          url,
          caption: manualMediaCaption.trim() || `${form.titleTop} ${form.titleBottom}`.trim(),
          ...(isVid && form.storyImgSrc ? { poster: form.storyImgSrc } : {}),
        });
      }
      if (uploadedItems.length > 0) {
        const nextMedia = [...(form.storyMedia || []), ...uploadedItems];
        const firstImage = nextMedia.find((m) => m.type === "image");
        setForm({
          ...form,
          storyMedia: nextMedia,
          storyImgSrc: firstImage ? firstImage.url : form.storyImgSrc,
        });
        toast.success(`${uploadedItems.length} medya öğesi Zanaat Günlüğü galerisine eklendi.`);
      }
    } catch (err: any) {
      toast.error(err?.message || "Medya yüklenemedi.");
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  };

  const handleAddManualMedia = () => {
    if (!form || !manualMediaUrl.trim()) return;
    const url = manualMediaUrl.trim();
    const isVid = manualMediaType === "video" || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
    const nextItem: ShowcaseMediaItem = {
      id: `media-${Date.now()}`,
      type: isVid ? "video" : "image",
      url,
      caption: manualMediaCaption.trim() || `${form.titleTop} ${form.titleBottom}`.trim(),
      ...(isVid && form.storyImgSrc ? { poster: form.storyImgSrc } : {}),
    };
    const nextMedia = [...(form.storyMedia || []), nextItem];
    setForm({
      ...form,
      storyMedia: nextMedia,
      storyImgSrc: !isVid && !form.storyImgSrc ? url : form.storyImgSrc,
    });
    setManualMediaUrl("");
    setManualMediaCaption("");
    toast.success("Medya eklendi.");
  };

  const handleRemoveStoryMedia = (mediaId: string) => {
    if (!form) return;
    const nextMedia = (form.storyMedia || []).filter((m) => m.id !== mediaId);
    const nextImg = nextMedia.find((m) => m.type === "image")?.url || form.cutoutSrc || "";
    setForm({ ...form, storyMedia: nextMedia, storyImgSrc: nextImg });
  };

  const handlePropUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    setUploadingField("prop");
    try {
      const url = await uploadFile(file);
      if (url) {
        const positions: ShowcasePropItem["position"][] = ["top-left", "top-right", "bottom-left", "bottom-right"];
        const currentProps = form.floatingProps || [];
        const nextPos = positions[currentProps.length % positions.length];
        setForm({
          ...form,
          floatingProps: [...currentProps, { id: `prop-${Date.now()}`, src: url, position: nextPos }],
        });
        toast.success("Uçuşan dekoratif görsel eklendi.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Dekoratif görsel yüklenemedi.");
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  };

  const handleAddBuiltInProp = (url: string) => {
    if (!form) return;
    const positions: ShowcasePropItem["position"][] = ["top-left", "top-right", "bottom-left", "bottom-right"];
    const currentProps = form.floatingProps || [];
    const nextPos = positions[currentProps.length % positions.length];
    setForm({
      ...form,
      floatingProps: [...currentProps, { id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, src: url, position: nextPos }],
    });
  };

  const handleRemoveProp = (propId: string) => {
    if (!form) return;
    setForm({
      ...form,
      floatingProps: (form.floatingProps || []).filter((p) => p.id !== propId),
    });
  };

  const handleLinkProduct = (productId: string) => {
    if (!form) return;
    if (!productId) {
      setForm({ ...form, productId: undefined });
      return;
    }
    const prod = products.find((p) => String(p.id) === String(productId));
    if (!prod) return;
    const cleanName = String(prod.name || "").replace(/^PEKEFE\s+/i, "").split(/[–-]/)[0].trim();
    const words = cleanName.split(/\s+/);
    const half = Math.max(1, Math.ceil(words.length / 2));
    setForm({
      ...form,
      productId: String(prod.id),
      matchKeywords: [cleanName.toLocaleLowerCase("tr-TR")],
      titleTop: words.slice(0, half).join(" "),
      titleBottom: words.slice(half).join(" ") || cleanName,
      fallbackHref: `/urun/${prod.slug}`,
      storyImgSrc: form.storyImgSrc || prod.image || "",
    });
    toast.success(`"${prod.name}" ürünü sahneye bağlandı.`);
  };

  const handleMove = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= scenes.length) return;
    const next = [...scenes];
    const tmp = next[target];
    next[target] = next[index];
    next[index] = tmp;
    persistScenes(next, "Sahne sırası güncellendi.");
  };

  const handleToggleActive = (index: number) => {
    const next = scenes.map((s, idx) => (idx === index ? { ...s, active: s.active === false } : s));
    persistScenes(next, "Sahne yayın durumu güncellendi.");
  };

  const handleDelete = (index: number) => {
    if (scenes.length <= 1) {
      toast.error("Ana vitrinde en az 1 sahne bulunmalıdır.");
      return;
    }
    if (confirm("Bu vitrin sahnesini ve görsel ayarlarını kaldırmak istediğinize emin misiniz?")) {
      const next = scenes.filter((_, idx) => idx !== index);
      persistScenes(next, "Vitrin sahnesi kaldırıldı.");
    }
  };

  const handleResetDefaults = async () => {
    if (!confirm("Tüm ana vitrin sahnelerini varsayılan 6 İspir seçkisine (İspir Fasulyesi ve Kuru Kaymak dahil) sıfırlamak istiyor musunuz?")) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/showcase-scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.scenes)) {
        setScenes(data.scenes);
        window.dispatchEvent(new Event("pekefe_showcase_scenes_changed"));
        toast.success("Vitrin sahneleri varsayılan 6 ürün seçkisine sıfırlandı.");
      }
    } catch {
      toast.error("Sıfırlama sırasında hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center text-sm text-slate-500">
        Ana vitrin sahneleri yükleniyor...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-900 text-xs font-bold rounded-full border border-amber-200/80">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            <span>Ana Sayfa Etkileşimli Ürün Vitrini (Görsel · Video · Uçuşan Dekor)</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Vitrin Sahneleri &amp; Medya Yönetimi ({scenes.length} Ürün)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Ana sayfada dönen niş ürün sahnelerini düzenleyebilir; her ürünün vitrin görselini, Zanaat Günlüğü fotoğraf/videolarını ve etrafında süzülen dekor görsellerini ekleyip çıkarabilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4 text-slate-500" />
            <span>Varsayılana Sıfırla (6 Ürün)</span>
          </button>
          <button
            type="button"
            onClick={handleOpenAdd}
            disabled={saving}
            className="px-5 py-2.5 bg-[#6b1d2f] hover:bg-[#521422] text-white text-xs font-bold rounded-xl transition shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Niş Ürün Ekle</span>
          </button>
        </div>
      </div>

      {/* Scene Cards */}
      <div className="space-y-4">
        {scenes.map((scene, idx) => {
          const mediaCount = Array.isArray(scene.storyMedia) && scene.storyMedia.length > 0 ? scene.storyMedia.length : scene.storyImgSrc ? 1 : 0;
          const hasVideo = Array.isArray(scene.storyMedia) && scene.storyMedia.some((m) => m.type === "video");
          const propsCount = Array.isArray(scene.floatingProps)
            ? scene.floatingProps.length
            : DEFAULT_FLOATING_BY_KEY[scene.key]?.length || 0;

          return (
            <div
              key={scene.id || scene.key || idx}
              className={`bg-white border rounded-2xl p-5 shadow-sm transition-all flex flex-col md:flex-row gap-5 items-start md:items-center justify-between ${
                scene.active !== false ? "border-slate-200/80 hover:border-amber-400" : "border-slate-200 bg-slate-50 opacity-60"
              }`}
            >
              {/* Visual Preview Thumbnail */}
              <div
                className="relative w-full md:w-52 h-36 rounded-xl overflow-hidden shrink-0 border border-black/10 flex items-center justify-center p-3"
                style={{ background: scene.canvasBg }}
              >
                {scene.cutoutSrc ? (
                  <img
                    src={scene.cutoutSrc}
                    alt={scene.wordmark}
                    className="max-h-28 max-w-full object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.28)]"
                  />
                ) : (
                  <span className="text-xs font-mono opacity-60">Görsel Yok</span>
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono font-bold">
                  {String(idx + 1).padStart(2, "0")} · {scene.wordmark}
                </span>
                {hasVideo && (
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1 shadow">
                    <Film className="w-3 h-3" /> Video
                  </span>
                )}
              </div>

              {/* Scene Summary */}
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900">
                    {scene.eyebrow}
                  </span>
                  {scene.active === false && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-rose-100 text-rose-800">
                      Pasif / Gizli
                    </span>
                  )}
                  <span className="text-[10px] font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    {mediaCount} Galeri Medyası · {propsCount} Uçuşan Dekor
                  </span>
                </div>

                <h3 className="text-base font-extrabold text-slate-900 truncate">
                  {scene.titleTop} <span className="text-[#6b1d2f]">{scene.titleBottom}</span>
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2">{scene.desc}</p>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {(scene.chips || []).map((chip, cIdx) => (
                    <span key={cIdx} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                      {chip}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex md:flex-col items-center justify-end gap-2 w-full md:w-auto shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0 || saving}
                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 disabled:opacity-30 cursor-pointer"
                    title="Yukarı Taşı"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === scenes.length - 1 || saving}
                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 disabled:opacity-30 cursor-pointer"
                    title="Aşağı Taşı"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(idx)}
                    disabled={saving}
                    className={`p-2 rounded-lg transition cursor-pointer ${
                      scene.active !== false ? "text-emerald-600 hover:bg-emerald-50" : "text-slate-400 hover:bg-slate-100"
                    }`}
                    title={scene.active !== false ? "Gizle" : "Yayınla"}
                  >
                    {scene.active !== false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(idx)}
                    className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Görseller &amp; Düzenle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(idx)}
                    disabled={saving}
                    className="p-2 hover:bg-rose-50 text-rose-600 rounded-lg transition cursor-pointer"
                    title="Sahneyi Kaldır"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit / Add Modal */}
      {isModalOpen && form && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl border border-slate-200 my-6 space-y-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {editingIdx !== null ? `Vitrin Sahnesi Düzenle (${form.wordmark})` : "Yeni Niş Ürün Vitrini Ekle"}
                </h3>
                <p className="text-xs text-slate-500">
                  Ana ürün görselini, Zanaat Günlüğü fotoğraf/videolarını ve etrafta süzülen objeleri aşağıdan ekleyip çıkarabilirsiniz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-6 text-xs">
              {/* 1. Katalog Ürünü Bağla */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2">
                <label className="block font-bold text-slate-900">Katalogdan Hızlı Ürün Bağla (Opsiyonel)</label>
                <select
                  value={form.productId || ""}
                  onChange={(e) => handleLinkProduct(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:border-[#6b1d2f] text-xs font-semibold"
                >
                  <option value="">-- Anahtar kelime eşleşmesini koru veya ürün seç --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku ? `[${p.sku}] ` : ""}{p.name} ({p.price} TL)
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Metinler ve Tema */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">Kısa Sekme Adı (Wordmark) *</label>
                  <input
                    type="text"
                    required
                    value={form.wordmark}
                    onChange={(e) => setForm({ ...form, wordmark: e.target.value })}
                    placeholder="Örn: FASULYE"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold uppercase"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">Başlık Satır 1 *</label>
                  <input
                    type="text"
                    required
                    value={form.titleTop}
                    onChange={(e) => setForm({ ...form, titleTop: e.target.value })}
                    placeholder="Örn: Hakiki İspir"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">Başlık Satır 2 *</label>
                  <input
                    type="text"
                    required
                    value={form.titleBottom}
                    onChange={(e) => setForm({ ...form, titleBottom: e.target.value })}
                    placeholder="Örn: Şeker Fasulyesi"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">Üst Küçük Etiket</label>
                  <input
                    type="text"
                    value={form.eyebrow}
                    onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-slate-800">Arka Plan &amp; Renk Teması</label>
                  <select
                    value={SHOWCASE_THEME_PRESETS.find((t) => t.floodHex === form.floodHex)?.id || ""}
                    onChange={(e) => {
                      const preset = SHOWCASE_THEME_PRESETS.find((t) => t.id === e.target.value);
                      if (!preset) return;
                      setForm({
                        ...form,
                        canvasBg: preset.canvasBg,
                        floodHex: preset.floodHex,
                        waveHex: preset.waveHex,
                        inkHex: preset.inkHex,
                        mutedHex: preset.mutedHex,
                        glassBg: preset.glassBg,
                        glassBorder: preset.glassBorder,
                        ctaBgHex: preset.ctaBgHex,
                        ctaTextHex: preset.ctaTextHex,
                        isDark: preset.isDark,
                      });
                    }}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                  >
                    <option value="">Mevcut Tema Korunsun</option>
                    {SHOWCASE_THEME_PRESETS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-800">İtalik İmza Söz</label>
                <input
                  type="text"
                  value={form.italicTagline}
                  onChange={(e) => setForm({ ...form, italicTagline: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl italic"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-800">Ürün Açıklama Metni</label>
                <textarea
                  rows={2}
                  value={form.desc}
                  onChange={(e) => setForm({ ...form, desc: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-800">Özellik Rozetleri (Virgül ile ayırın)</label>
                <input
                  type="text"
                  value={(form.chips || []).join(", ")}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      chips: e.target.value
                        .split(",")
                        .map((x) => x.trim())
                        .filter(Boolean)
                        .slice(0, 4),
                    })
                  }
                  placeholder="Coğrafi İşaretli, Yeni Mahsul İlk Hasat, İlave Şekersiz"
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              {/* 3. Ana Vitrin Görseli (Cutout) */}
              <div className="border border-slate-200 rounded-2xl p-4 space-y-3 bg-amber-50/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                    <ImageIcon className="w-4 h-4 text-[#6b1d2f]" />
                    Merkez Vitrin Görseli (Cutout / Ürün Fotoğrafı)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => cutoutInputRef.current?.click()}
                      disabled={uploadingField === "cutout"}
                      className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <UploadCloud className="w-3.5 h-3.5 text-amber-300" />
                      <span>{uploadingField === "cutout" ? "Yükleniyor..." : "Bilgisayardan Yükle"}</span>
                    </button>
                    {form.cutoutSrc && (
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, cutoutSrc: "" })}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-bold cursor-pointer"
                      >
                        Görseli Kaldır
                      </button>
                    )}
                    <input
                      ref={cutoutInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCutoutUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div
                    className="w-36 h-28 rounded-xl border border-black/10 flex items-center justify-center p-2 shrink-0"
                    style={{ background: form.canvasBg }}
                  >
                    {form.cutoutSrc ? (
                      <img src={form.cutoutSrc} alt="" className="max-h-24 max-w-full object-contain" />
                    ) : (
                      <span className="text-[11px] opacity-60">Görsel Seçilmedi</span>
                    )}
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="text"
                      value={form.cutoutSrc}
                      onChange={(e) => setForm({ ...form, cutoutSrc: e.target.value })}
                      placeholder="/cutouts/ispir-fasulye-bowl.webp"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-[11px]"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {BUILTIN_CUTOUT_SUGGESTIONS.map((item) => (
                        <button
                          key={item.url}
                          type="button"
                          onClick={() => setForm({ ...form, cutoutSrc: item.url })}
                          className={`px-2 py-1 rounded-md border text-[10px] font-semibold cursor-pointer ${
                            form.cutoutSrc === item.url
                              ? "bg-[#6b1d2f] text-white border-[#6b1d2f]"
                              : "bg-white text-slate-700 border-slate-200 hover:border-amber-500"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Merkez Sahne Öne Çıkan Video (İsteğe Bağlı - Dolu ise merkezde video ön planda oynar) */}
                <div className="pt-3 border-t border-amber-200/60 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-[#6b1d2f]" />
                      Merkez Vitrin Videosu (Ön Planda Otomatik Oynat — Opsiyonel)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => heroVideoInputRef.current?.click()}
                        disabled={uploadingField === "heroVideo"}
                        className="px-3 py-1 bg-[#6b1d2f] hover:bg-[#521422] text-white rounded-lg font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <UploadCloud className="w-3 h-3" />
                        <span>{uploadingField === "heroVideo" ? "Yükleniyor..." : "MP4 Video Yükle"}</span>
                      </button>
                      {form.heroVideoSrc && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, heroVideoSrc: "" })}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-bold text-[11px] cursor-pointer"
                        >
                          Videoyu Kaldır
                        </button>
                      )}
                      <input
                        ref={heroVideoInputRef}
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        onChange={handleHeroVideoUpload}
                        className="hidden"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={form.heroVideoSrc || ""}
                    onChange={(e) => setForm({ ...form, heroVideoSrc: e.target.value })}
                    placeholder="Örn: /uploads/ispir-fasulye-vitrin.mp4 (boş bırakılırsa cutout görsel ön planda durur)"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-mono text-[11px]"
                  />
                </div>
              </div>

              {/* 4. Zanaat Günlüğü Medya Galerisi (Görsel + Video Ekle / Çıkar) */}
              <div className="border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                      <Film className="w-4 h-4 text-[#6b1d2f]" />
                      Zanaat Günlüğü Görselleri &amp; Videoları ({(form.storyMedia || []).length})
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Sağ taraftaki hikâye/video kartında gösterilecek çoklu fotoğraf ve MP4/WebM video öğelerini buradan ekleyin veya çıkarın.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => storyMediaInputRef.current?.click()}
                    disabled={uploadingField === "storyMedia"}
                    className="px-3.5 py-2 bg-[#6b1d2f] hover:bg-[#521422] text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>{uploadingField === "storyMedia" ? "Yükleniyor..." : "+ Görsel / Video Yükle"}</span>
                  </button>
                  <input
                    ref={storyMediaInputRef}
                    type="file"
                    accept="image/*,video/mp4,video/webm,video/quicktime"
                    multiple
                    onChange={handleStoryMediaUpload}
                    className="hidden"
                  />
                </div>

                {/* Mevcut Medya Kartları */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {(form.storyMedia || []).map((media) => (
                    <div
                      key={media.id}
                      className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col"
                    >
                      <div className="relative h-28 bg-slate-900 flex items-center justify-center">
                        {media.type === "video" ? (
                          <video src={media.url} muted playsInline className="w-full h-full object-cover" />
                        ) : (
                          <img src={media.url} alt={media.caption || ""} className="w-full h-full object-cover" />
                        )}
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-mono font-bold uppercase">
                          {media.type === "video" ? "VIDEO" : "GÖRSEL"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveStoryMedia(media.id)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow cursor-pointer"
                          title="Bu görseli/videoyu çıkar"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="p-2">
                        <input
                          type="text"
                          value={media.caption || ""}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              storyMedia: (form.storyMedia || []).map((m) =>
                                m.id === media.id ? { ...m, caption: e.target.value } : m
                              ),
                            })
                          }
                          placeholder="Başlık / Altyazı..."
                          className="w-full px-2 py-1 bg-white border border-slate-200 rounded text-[11px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* URL ile Manuel Medya Ekleme */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <select
                    value={manualMediaType}
                    onChange={(e) => setManualMediaType(e.target.value as "image" | "video")}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold"
                  >
                    <option value="image">Görsel URL</option>
                    <option value="video">Video URL</option>
                  </select>
                  <input
                    type="text"
                    value={manualMediaUrl}
                    onChange={(e) => setManualMediaUrl(e.target.value)}
                    placeholder="/uploads/... veya https://..."
                    className="flex-1 min-w-[180px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px]"
                  />
                  <input
                    type="text"
                    value={manualMediaCaption}
                    onChange={(e) => setManualMediaCaption(e.target.value)}
                    placeholder="Kısa başlık (opsiyonel)"
                    className="w-44 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={handleAddManualMedia}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold cursor-pointer"
                  >
                    URL Ekle
                  </button>
                </div>
              </div>

              {/* 5. Uçuşan Dekoratif Objeler (Ekle / Çıkar) */}
              <div className="border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                      <Layers className="w-4 h-4 text-[#6b1d2f]" />
                      Etrafta Süzülen Ürün Objeleri ({(form.floatingProps || []).length})
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Merkez ürünün dört köşesinde süzülen şeffaf dekoratif görselleri buradan ekleyip çıkarabilirsiniz.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => propInputRef.current?.click()}
                    disabled={uploadingField === "prop"}
                    className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <UploadCloud className="w-3.5 h-3.5 text-amber-300" />
                    <span>{uploadingField === "prop" ? "Yükleniyor..." : "+ Şeffaf Obje Yükle"}</span>
                  </button>
                  <input
                    ref={propInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePropUpload}
                    className="hidden"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(form.floatingProps || []).map((prop) => (
                    <div key={prop.id} className="border border-slate-200 rounded-xl p-2 bg-slate-50 space-y-1.5 relative">
                      <button
                        type="button"
                        onClick={() => handleRemoveProp(prop.id)}
                        className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                        title="Çıkar"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <div className="h-14 flex items-center justify-center bg-white rounded-lg border border-slate-200/60 p-1">
                        <img src={prop.src} alt="" className="max-h-12 max-w-full object-contain" />
                      </div>
                      <select
                        value={prop.position}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            floatingProps: (form.floatingProps || []).map((p) =>
                              p.id === prop.id ? { ...p, position: e.target.value as ShowcasePropItem["position"] } : p
                            ),
                          })
                        }
                        className="w-full px-1.5 py-1 bg-white border border-slate-200 rounded text-[10px] font-semibold"
                      >
                        <option value="top-left">Sol Üst</option>
                        <option value="top-right">Sağ Üst</option>
                        <option value="bottom-left">Sol Alt</option>
                        <option value="bottom-right">Sağ Alt</option>
                      </select>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-slate-500 self-center mr-1">Hazır Ekle:</span>
                  {BUILTIN_PROP_SUGGESTIONS.map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => handleAddBuiltInProp(item.url)}
                      className="px-2 py-1 rounded-md border border-slate-200 bg-white hover:border-[#6b1d2f] text-[10px] font-semibold cursor-pointer"
                    >
                      + {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Footer */}
              <div className="flex gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-[#6b1d2f] hover:bg-[#521422] text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet & Yayınla"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
