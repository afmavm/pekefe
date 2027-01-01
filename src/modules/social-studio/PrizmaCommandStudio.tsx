"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  Film,
  Flame,
  Globe,
  Heart,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  MessageCircle,
  PlaySquare,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import ReelsMotionStudio from "./ReelsMotionStudio";
import { downloadJson, PrizmaPageId, PublishTarget } from "./types";

interface PrizmaCommandStudioProps {
  products: any[];
  packs: any[];
  activePack: any;
  selectedProductId: string;
  onSelectProductId: (id: string) => void;
  onSelectPackId: (id: string) => void;
  selectedTone: "viral" | "heritage" | "promo" | "luxury" | "ugc";
  onSelectTone: (t: "viral" | "heritage" | "promo" | "luxury" | "ugc") => void;
  selectedPillar: "product_spotlight" | "educational" | "brand_story" | "campaign_sales";
  onSelectPillar: (p: "product_spotlight" | "educational" | "brand_story" | "campaign_sales") => void;
  selectedAudience: string;
  onChangeAudience: (a: string) => void;
  publishGoal: string;
  onChangePublishGoal: (g: string) => void;
  customBrief: string;
  onChangeCustomBrief: (val: string) => void;
  onGenerate: () => Promise<void> | void;
  generating: boolean;
  onPublishTarget: (packId: string, target: PublishTarget) => Promise<void> | void;
  publishingKey: string | null;
  onDeletePack: (packId: string) => Promise<void> | void;
  onSavePackPatch: (packId: string, patch: any) => Promise<void>;
  onRefreshData: () => Promise<void>;
  onNavigatePage: (page: PrizmaPageId) => void;
  aiCapabilities?: any;
}

type PreviewChannel = "ig-post" | "ig-carousel" | "reels" | "ig-story" | "facebook" | "whatsapp" | "youtube" | "x";
type VisualStyleId = "ispir-sunlight" | "marble-studio" | "rustic-table" | "golden-cinematic" | "minimal-cream";

const TONE_OPTIONS: Array<{ id: "viral" | "heritage" | "ugc" | "luxury" | "promo"; label: string }> = [
  { id: "viral", label: "Keşfet & Kanca" },
  { id: "heritage", label: "Zanaat & Hikâye" },
  { id: "ugc", label: "Sofra & Samimi" },
  { id: "luxury", label: "Şeffaf Üretim" },
  { id: "promo", label: "Sezon & Hasat" },
];

const PILLAR_OPTIONS: Array<{ id: "product_spotlight" | "educational" | "brand_story" | "campaign_sales"; label: string }> = [
  { id: "product_spotlight", label: "Ürün Vitrini" },
  { id: "educational", label: "Bilgi & İtiraz Giderme" },
  { id: "brand_story", label: "İspir & Marka Hikâyesi" },
  { id: "campaign_sales", label: "Sezonluk Seçki" },
];

const AUDIENCE_OPTIONS = [
  "Segment A: Doğal Sofra & Aile Alıcısı",
  "Segment B: Gurme & Hediyelik Seçici",
  "Segment C: Memleket Hasreti & Yöresel",
  "Segment D: B2B Şarküteri, Otel & Restoran",
];

const GOAL_OPTIONS = [
  "Kaydetme + Yorum Tetikleme & pekefe.com Trafiği",
  "İlk 3 Sn Keşfet Erişimi & Yeni Takipçi",
  "Marka Güveni & İtiraz Çözümü",
  "WhatsApp & B2B Toptan Talep Başlatma",
];

const VISUAL_THEMES = [
  { id: 0, label: "Kestane", hex: "#493326" },
  { id: 1, label: "Keten Kremi", hex: "#F2EBDD" },
  { id: 2, label: "Antrasit", hex: "#292A28" },
  { id: 3, label: "Toprak", hex: "#B69A76" },
  { id: 4, label: "Yayla", hex: "#C58B32" },
];

const AI_STYLES: Array<{ id: VisualStyleId; label: string }> = [
  { id: "ispir-sunlight", label: "İspir Gün Işığı" },
  { id: "rustic-table", label: "Anadolu Sofra" },
  { id: "minimal-cream", label: "Keten Bez" },
  { id: "marble-studio", label: "Traverten Podyum" },
  { id: "golden-cinematic", label: "Altın Saat" },
];

export default function PrizmaCommandStudio({
  products,
  packs,
  activePack,
  selectedProductId,
  onSelectProductId,
  onSelectPackId,
  selectedTone,
  onSelectTone,
  selectedPillar,
  onSelectPillar,
  selectedAudience,
  onChangeAudience,
  publishGoal,
  onChangePublishGoal,
  customBrief,
  onChangeCustomBrief,
  onGenerate,
  generating,
  onPublishTarget,
  publishingKey,
  onDeletePack,
  onSavePackPatch,
  onRefreshData,
  onNavigatePage,
  aiCapabilities,
}: PrizmaCommandStudioProps) {
  const [productFilter, setProductFilter] = useState("");
  const [previewChannel, setPreviewChannel] = useState<PreviewChannel>("ig-post");
  const [carouselMode, setCarouselMode] = useState<"4-card" | "8-viral">("4-card");
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [storyIdx, setStoryIdx] = useState(0);
  const [themeVariant, setThemeVariant] = useState(0);
  const [aiStyle, setAiStyle] = useState<VisualStyleId>("ispir-sunlight");
  const [aiMode, setAiMode] = useState<"branded" | "scene-only">("branded");
  const [generatingVisual, setGeneratingVisual] = useState(false);
  const [generatingHooks, setGeneratingHooks] = useState(false);
  const [bindingMedia, setBindingMedia] = useState(false);
  const [showReelsStudio, setShowReelsStudio] = useState(false);
  const [showAlgoModal, setShowAlgoModal] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<{ url: string; title: string } | null>(null);
  const [editingCopy, setEditingCopy] = useState(false);
  const [copyDraft, setCopyDraft] = useState("");
  const [savingCopy, setSavingCopy] = useState(false);
  const [schedulingQuick, setSchedulingQuick] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = productFilter.trim().toLocaleLowerCase("tr-TR");
    if (!q) return products || [];
    return (products || []).filter((p) =>
      `${p.name} ${p.category}`.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [products, productFilter]);

  const carouselUrls = useMemo(() => {
    if (!activePack) return [];
    const defaults: string[] =
      carouselMode === "8-viral"
        ? [1, 2, 3, 4, 5, 6, 7, 8].map(
            (sNo) =>
              `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&template=editorial-8-carousel&slide=${sNo}&v=${themeVariant}`
          )
        : [
            `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&template=premium-product-post&v=${themeVariant}`,
            `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&template=traditional-production&v=${(themeVariant + 1) % 5}`,
            `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&template=checklist-reel-card&dot=3&v=${(themeVariant + 2) % 5}`,
            `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&template=checklist-reel-card&dot=4&v=${themeVariant}`,
          ];
    if (activePack.selectedVisualUrl && carouselMode !== "8-viral") {
      return [activePack.selectedVisualUrl, ...defaults.slice(1)];
    }
    return defaults;
  }, [activePack, themeVariant, carouselMode]);

  const primaryVisualUrl = useMemo(() => {
    if (!activePack) return "";
    if (previewChannel === "ig-post" && activePack.selectedVisualUrl) return activePack.selectedVisualUrl;
    if (previewChannel === "reels") {
      return `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=ig-reels&v=${themeVariant}`;
    }
    if (previewChannel === "facebook") {
      return activePack.selectedVisualUrl || `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=fb-post&v=${themeVariant}`;
    }
    if (previewChannel === "whatsapp") {
      return `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=wa-card&v=${themeVariant}`;
    }
    if (previewChannel === "youtube") {
      return `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=yt-shorts&v=${themeVariant}`;
    }
    return `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&template=premium-product-post&v=${themeVariant}`;
  }, [activePack, previewChannel, themeVariant]);

  const activeChannelCopy = useMemo(() => {
    if (!activePack) return "";
    switch (previewChannel) {
      case "ig-post":
      case "ig-carousel":
        return [
          activePack.instagram?.post?.caption || "",
          Array.isArray(activePack.instagram?.post?.hashtags)
            ? activePack.instagram.post.hashtags.join(" ")
            : "",
        ]
          .filter(Boolean)
          .join("\n\n");
      case "reels":
        return [
          activePack.instagram?.reels?.hook0_3s ? `0–3 Sn Kanca: ${activePack.instagram.reels.hook0_3s}` : "",
          activePack.instagram?.reels?.body3_15s ? `3–15 Sn: ${activePack.instagram.reels.body3_15s}` : "",
          activePack.instagram?.reels?.cta15_25s ? `15–25 Sn CTA: ${activePack.instagram.reels.cta15_25s}` : "",
          activePack.instagram?.reels?.caption || "",
        ]
          .filter(Boolean)
          .join("\n\n");
      case "ig-story": {
        const slides: any[] = activePack.instagram?.story?.slides || [];
        const sl = slides[storyIdx % Math.max(1, slides.length)];
        return sl ? `${sl.headline}\n\n${sl.body}\n\nÇıkartma: ${sl.stickerSuggestion || ""}` : "";
      }
      case "facebook":
        return [activePack.facebook?.postText, activePack.facebook?.questionForEngagement]
          .filter(Boolean)
          .join("\n\n");
      case "whatsapp":
        return activePack.whatsapp?.broadcastText || "";
      case "youtube":
        return [
          activePack.youtube?.shortsTitle,
          activePack.youtube?.script0_30s,
          activePack.youtube?.timestamps,
        ]
          .filter(Boolean)
          .join("\n\n");
      case "x":
        return Array.isArray(activePack.extendedPlatforms?.x?.thread)
          ? activePack.extendedPlatforms.x.thread.join("\n\n")
          : activePack.extendedPlatforms?.x?.singlePost || "";
    }
  }, [activePack, previewChannel, storyIdx]);

  useEffect(() => {
    setEditingCopy(false);
    setCopyDraft(activeChannelCopy);
  }, [activePack?.id, previewChannel]);

  const handleSelectActiveVisual = async (url: string) => {
    if (!activePack) return;
    setBindingMedia(true);
    try {
      const nextCarousel =
        carouselMode === "8-viral"
          ? [url, ...carouselUrls.filter((u) => u !== url)]
          : [url, ...carouselUrls.slice(1)];
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "select-media",
          packId: activePack.id,
          selectedVisualUrl: url,
          carouselVisualUrls: nextCarousel,
        }),
      });
      if (res.ok) {
        toast.success("Aktif yayın ve Carousel kapak görseli güncellendi!");
        await onRefreshData();
      } else {
        toast.error("Görsel seçimi kaydedilemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setBindingMedia(false);
    }
  };

  const handleGenerateAiVisual = async () => {
    if (!activePack) {
      toast.error("Önce bir ürün seçip içerik paketi üretin.");
      return;
    }
    setGeneratingVisual(true);
    try {
      const fmt = previewChannel === "reels" || previewChannel === "ig-story" ? "ig-story" : previewChannel === "facebook" ? "fb-post" : "ig-post";
      const res = await fetch("/api/social-media/ai-visual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packId: activePack.id,
          format: fmt,
          style: aiStyle,
          mode: aiMode,
          engine: "auto",
          customPrompt: customBrief,
        }),
      });
      const json = await res.json();
      if (res.ok && json.visual?.url) {
        await handleSelectActiveVisual(json.visual.url);
        toast.success("Yeni AI görsel üretildi ve aktif yayın medyasına bağlandı!");
      } else {
        toast.error(json.error || "AI görsel şu an üretilemedi.");
      }
    } catch {
      toast.error("AI görsel servisinde bağlantı hatası.");
    } finally {
      setGeneratingVisual(false);
    }
  };

  const handleGenerateAbHooks = async () => {
    if (!activePack) return;
    setGeneratingHooks(true);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "generate-hooks", packId: activePack.id }),
      });
      if (res.ok) {
        toast.success("3 yeni A/B kanca açısı üretildi!");
        await onRefreshData();
      } else {
        toast.error("Kanca üretimi başarısız.");
      }
    } finally {
      setGeneratingHooks(false);
    }
  };

  const handleApplyHook = async (idx: number, hookObj: { hook: string; cta: string }) => {
    if (!activePack) return;
    try {
      const existingCaption = String(activePack.instagram?.post?.caption || "");
      const lines = existingCaption.split("\n");
      const nextCaption =
        lines.length > 1 ? [hookObj.hook, ...lines.slice(1)].join("\n") : `${hookObj.hook}\n\n${hookObj.cta}`;

      await onSavePackPatch(activePack.id, {
        selectedHookIndex: idx,
        instagram: {
          post: { hook: hookObj.hook, caption: nextCaption, cta: hookObj.cta },
          reels: { hook0_3s: hookObj.hook },
        },
        facebook: { hook: hookObj.hook },
      });
      toast.success("Seçilen kanca metinlere uygulandı!");
    } catch {
      toast.error("Kanca uygulanamadı.");
    }
  };

  const handleSaveChannelCopy = async () => {
    if (!activePack) return;
    setSavingCopy(true);
    try {
      let patch: any = {};
      if (previewChannel === "ig-post" || previewChannel === "ig-carousel") {
        patch = { instagram: { post: { caption: copyDraft } } };
      } else if (previewChannel === "reels") {
        patch = { instagram: { reels: { caption: copyDraft } } };
      } else if (previewChannel === "facebook") {
        patch = { facebook: { postText: copyDraft, questionForEngagement: "" } };
      } else if (previewChannel === "whatsapp") {
        patch = { whatsapp: { broadcastText: copyDraft } };
      } else if (previewChannel === "youtube") {
        patch = { youtube: { script0_30s: copyDraft } };
      } else if (previewChannel === "x") {
        const parts = copyDraft.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
        patch = {
          extendedPlatforms: {
            x: { singlePost: parts[0] || copyDraft.slice(0, 275), thread: parts },
          },
        };
      }
      await onSavePackPatch(activePack.id, patch);
      setEditingCopy(false);
      toast.success("Kanal metni kaydedildi ve Marka Anayasası ile denetlendi!");
    } catch {
      toast.error("Metin kaydedilemedi.");
    } finally {
      setSavingCopy(false);
    }
  };

  const handleQuickPrimeSchedule = async (hourStr: string) => {
    if (!activePack) return;
    setSchedulingQuick(true);
    try {
      const [hh, mm] = hourStr.split(":").map(Number);
      const target = new Date();
      if (target.getHours() >= hh) target.setDate(target.getDate() + 1);
      target.setHours(hh, mm, 0, 0);

      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set-workflow",
          packId: activePack.id,
          approvalStatus: "SCHEDULED",
          scheduledAt: target.toISOString(),
        }),
      });
      if (res.ok) {
        toast.success(`Otopilot kuyruğuna eklendi (${target.toLocaleDateString("tr-TR")} ${hourStr})!`);
        await onRefreshData();
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || "Zamanlama yapılamadı.");
      }
    } finally {
      setSchedulingQuick(false);
    }
  };

  const algo = activePack?.algorithmReport;
  const guardrail = activePack?.guardrailAudit;
  const abHooks: Array<{ angle: string; hook: string; cta: string }> = activePack?.abHooks || [];
  const aiVisuals: any[] = activePack?.aiGeneratedVisuals || [];

  return (
    <div className="space-y-6">
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#241916]/85 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="bg-[#FFF8F6] rounded-2xl p-4 max-w-3xl max-h-[92vh] relative space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-bold text-[#241916]">{lightboxUrl.title}</span>
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="p-2 rounded-full bg-[#2C221E] text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={lightboxUrl.url}
              alt={lightboxUrl.title}
              className="max-h-[80vh] w-auto object-contain rounded-xl mx-auto"
            />
          </div>
        </div>
      )}

      {/* 1. Üretim Kokpiti (Product + Brief + Strategy + Generate) */}
      <section className="prizma-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#DEC0B8]/40">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#241916] leading-tight">
              AI İçerik &amp; Çok Kanallı Yayın Stüdyosu
            </h1>
            <p className="text-xs sm:text-sm text-[#57423C] mt-1">
              Ürünü seçin, tek akışta metin + AI görsel + 4 kartlı Carousel + 9:16 Reels üretin ve canlı önizleyip yayınlayın.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/60 text-[11px] font-semibold text-[#241916]">
              <Sparkles className="w-3.5 h-3.5 text-[#973311]" />
              {aiCapabilities?.textModel || "Google Gemini 2.5 Pro + Flash"}
            </span>
            <button
              type="button"
              onClick={() => onNavigatePage("autopilot")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#DEC0B8] hover:bg-[#FFF1ED] text-xs font-semibold text-[#241916] cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5 text-[#973311]" />
              Takvim &amp; Otopilot
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-end">
          <div className="lg:col-span-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#241916]">pekefe.com Ürün Seçimi</label>
              <input
                type="search"
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                placeholder="Ürün ara..."
                className="w-32 rounded-full border border-[#DEC0B8] bg-white px-2.5 py-0.5 text-[11px] text-[#241916] focus:outline-none focus:border-[#973311]"
              />
            </div>
            <select
              value={selectedProductId}
              onChange={(e) => onSelectProductId(e.target.value)}
              className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
            >
              {filteredProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            <label className="block text-xs font-semibold text-[#241916]">
              Kampanya Vurgusu / Brief (Fiyatsız Marka Dili)
            </label>
            <input
              type="text"
              value={customBrief}
              onChange={(e) => onChangeCustomBrief(e.target.value)}
              placeholder="Örn. İspir güneşinde kurutma, keten hasavan hasadı, %0 ilave şeker..."
              className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs sm:text-sm text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-3">
            <button
              type="button"
              onClick={onGenerate}
              disabled={generating || !selectedProductId}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{generating ? "Üretiliyor..." : "Tam Paket Üret (AI)"}</span>
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-[#DEC0B8]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <select
            value={selectedPillar}
            onChange={(e) => onSelectPillar(e.target.value as any)}
            className="rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 text-xs font-medium text-[#241916]"
          >
            {PILLAR_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                Sütun: {p.label}
              </option>
            ))}
          </select>

          <select
            value={selectedAudience}
            onChange={(e) => onChangeAudience(e.target.value)}
            className="rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 text-xs font-medium text-[#241916]"
          >
            {AUDIENCE_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={publishGoal}
            onChange={(e) => onChangePublishGoal(e.target.value)}
            className="rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 text-xs font-medium text-[#241916]"
          >
            {GOAL_OPTIONS.map((g) => (
              <option key={g} value={g}>
                Hedef: {g}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1">
            {TONE_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTone(t.id)}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  selectedTone === t.id
                    ? "bg-[#973311] text-white"
                    : "bg-[#FFF1ED] text-[#57423C] hover:text-[#241916]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Üretilmiş Paketler Hızlı Geçiş Şeridi */}
        {packs.length > 0 && (
          <div className="pt-3 border-t border-[#DEC0B8]/40 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-bold text-[#57423C] shrink-0">
              Hazır Paketler ({packs.length}):
            </span>
            {packs.map((pk) => {
              const isSelected = activePack?.id === pk.id;
              const status = String(pk.approvalStatus || "AI_GENERATED");
              return (
                <div
                  key={pk.id}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-full pl-3 pr-2 py-1 text-xs font-semibold border transition ${
                    isSelected
                      ? "bg-[#2C221E] text-white border-[#2C221E]"
                      : "bg-white text-[#241916] border-[#DEC0B8]/60 hover:bg-[#FFF1ED]"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      status === "PUBLISHED"
                        ? "bg-emerald-500"
                        : status === "SCHEDULED"
                          ? "bg-amber-400"
                          : pk.guardrailAudit?.passed === false
                            ? "bg-rose-500"
                            : "bg-[#C58B32]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => onSelectPackId(pk.id)}
                    className="cursor-pointer whitespace-nowrap"
                  >
                    {pk.productName}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePack(pk.id)}
                    title="Paketi Sil"
                    className="p-0.5 rounded-full hover:bg-white/20 cursor-pointer opacity-75 hover:opacity-100"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Çift Sütunlu Aktif Çalışma Alanı: Sol (A/B Kanca + Medya + Reels Video) | Sağ (Canlı Cihaz Önizleme + Yayın) */}
      {activePack ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* SOL SÜTUN (7/12): A/B Kanca, Görsel & Carousel Stüdyosu + 9:16 Video */}
          <div className="xl:col-span-7 space-y-6">
            {/* A/B Kanca Motoru */}
            <article className="prizma-card p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-[#973311]" />
                  <h2 className="text-sm font-bold text-[#241916]">
                    A/B Reklam &amp; İlk 3 Sn Kanca Testi
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateAbHooks}
                  disabled={generatingHooks}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF1ED] hover:bg-[#FFE9E4] text-xs font-semibold text-[#973311] cursor-pointer disabled:opacity-50"
                >
                  {generatingHooks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  3 Yeni Kanca Üret
                </button>
              </div>

              {abHooks.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {abHooks.map((h, i) => {
                    const selected = (activePack.selectedHookIndex ?? 0) === i;
                    return (
                      <div
                        key={i}
                        className={`rounded-xl p-3 border text-xs space-y-2 flex flex-col justify-between transition ${
                          selected
                            ? "bg-[#FFF1ED] border-[#973311]"
                            : "bg-[#FFF8F6] border-[#DEC0B8]/60 hover:border-[#973311]/50"
                        }`}
                      >
                        <div className="space-y-1">
                          <span className="font-mono text-[10px] font-bold text-[#973311] block">
                            {h.angle}
                          </span>
                          <p className="font-semibold text-[#241916] leading-snug">{h.hook}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleApplyHook(i, h)}
                          className={`w-full py-1.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                            selected
                              ? "bg-[#973311] text-white"
                              : "bg-white border border-[#DEC0B8] text-[#241916] hover:bg-[#973311] hover:text-white"
                          }`}
                        >
                          {selected ? "Aktif Kanca ✓" : "Bu Kancayı Uygula"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#57423C]">
                  Farklı kitle açılarında test etmek için &ldquo;3 Yeni Kanca Üret&rdquo; butonuna tıklayın.
                </p>
              )}
            </article>

            {/* AI Görsel Üretimi, Aktif Medya Bağlama & 4'lü Carousel */}
            <article className="prizma-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
                <div>
                  <h2 className="text-sm font-bold text-[#241916] flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#973311]" />
                    Yayın Görseli, AI Sahne Üretimi &amp; 4&apos;lü Carousel
                  </h2>
                  <p className="text-[11px] text-[#57423C]">
                    Seçtiğiniz görsel doğrudan Instagram Post, Carousel ilk kartı ve Facebook paylaşımında kullanılır.
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {VISUAL_THEMES.map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      title={th.label}
                      onClick={() => setThemeVariant(th.id)}
                      className={`w-5 h-5 rounded-full border border-black/15 cursor-pointer ${
                        themeVariant === th.id ? "ring-2 ring-offset-1 ring-[#973311]" : "opacity-75 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: th.hex }}
                    />
                  ))}
                </div>
              </div>

              {/* AI Sahne Üretici Satırı */}
              <div className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/60 p-3.5 flex flex-wrap items-center gap-2.5">
                <select
                  value={aiStyle}
                  onChange={(e) => setAiStyle(e.target.value as VisualStyleId)}
                  className="rounded-xl border border-[#DEC0B8] bg-white px-3 py-2 text-xs font-semibold text-[#241916]"
                >
                  {AI_STYLES.map((st) => (
                    <option key={st.id} value={st.id}>
                      Stil: {st.label}
                    </option>
                  ))}
                </select>

                <div className="inline-flex rounded-full bg-[#FFF1ED] p-0.5 text-[11px] font-semibold">
                  {(
                    [
                      { id: "branded", label: "Markalı + Ürün" },
                      { id: "scene-only", label: "Saf Sahne" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAiMode(m.id)}
                      className={`px-3 py-1.5 rounded-full cursor-pointer ${
                        aiMode === m.id ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C]"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleGenerateAiVisual}
                  disabled={generatingVisual || bindingMedia}
                  className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2C221E] hover:bg-[#973311] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {generatingVisual ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{generatingVisual ? "Görsel Üretiliyor..." : "Gemini / AI Görsel Üret & Bağla"}</span>
                </button>
              </div>

              {/* 4 / 8 Kartlı Carousel + AI Görsel Galerisi */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[#241916]">
                      Aktif {carouselMode === "8-viral" ? "8 Slaytlı Viral" : "4 Kartlı"} Carousel Akışı
                    </span>
                    <div className="inline-flex items-center rounded-lg border border-[#DEC0B8]/70 bg-[#FFF8F6] p-0.5 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => {
                          setCarouselMode("4-card");
                          setCarouselIdx(0);
                        }}
                        className={`px-2 py-1 rounded-md transition cursor-pointer ${
                          carouselMode === "4-card" ? "bg-[#973311] text-white" : "text-[#57423C] hover:text-[#241916]"
                        }`}
                      >
                        4&apos;lü Seri
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCarouselMode("8-viral");
                          setCarouselIdx(0);
                        }}
                        className={`px-2 py-1 rounded-md transition cursor-pointer ${
                          carouselMode === "8-viral" ? "bg-[#973311] text-white" : "text-[#57423C] hover:text-[#241916]"
                        }`}
                      >
                        8&apos;li Viral Rehber
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigatePage("brand")}
                    className="text-[11px] font-semibold text-[#973311] hover:underline cursor-pointer"
                  >
                    Şablon Stüdyosunda Özelleştir →
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {carouselUrls.map((url, idx) => {
                    const isPrimary = activePack.selectedVisualUrl
                      ? activePack.selectedVisualUrl === url
                      : idx === 0;
                    return (
                      <div
                        key={`car-${idx}`}
                        className={`group rounded-xl overflow-hidden border bg-white transition ${
                          isPrimary ? "border-[#973311] ring-2 ring-[#973311]/25" : "border-[#DEC0B8]/60"
                        }`}
                      >
                        <div className="relative aspect-4/5 bg-[#FFF8F6]">
                          <img src={url} alt={`Slayt ${idx + 1}`} className="w-full h-full object-cover" />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#241916]/80 text-white font-mono text-[10px]">
                            0{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => setLightboxUrl({ url, title: `Carousel Slayt 0${idx + 1}` })}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-[#241916]/75 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                          >
                            <Maximize2 className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={bindingMedia}
                          onClick={() => handleSelectActiveVisual(url)}
                          className={`w-full py-1.5 text-[11px] font-semibold cursor-pointer ${
                            isPrimary
                              ? "bg-[#973311] text-white"
                              : "bg-[#FFF8F6] text-[#241916] hover:bg-[#FFF1ED]"
                          }`}
                        >
                          {isPrimary ? "Kapak Görseli ✓" : "Kapak Yap"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {aiVisuals.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <span className="text-[11px] font-bold text-[#57423C] block">
                      AI ile Üretilen Stüdyo Görselleri ({aiVisuals.length})
                    </span>
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                      {aiVisuals.map((v: any) => {
                        const selected = activePack.selectedVisualUrl === v.url;
                        return (
                          <div
                            key={v.id}
                            className={`shrink-0 w-24 rounded-xl overflow-hidden border bg-white ${
                              selected ? "border-[#973311] ring-2 ring-[#973311]/30" : "border-[#DEC0B8]/60"
                            }`}
                          >
                            <div className="aspect-square relative bg-[#FFF8F6]">
                              <img src={v.url} alt={v.style} className="w-full h-full object-cover" />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSelectActiveVisual(v.url)}
                              className={`w-full py-1 text-[10px] font-semibold cursor-pointer ${
                                selected ? "bg-[#973311] text-white" : "bg-[#FFF1ED] text-[#241916]"
                              }`}
                            >
                              {selected ? "Aktif ✓" : "Kullan"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </article>

            {/* 9:16 Reels Motion Studio Toggle / Embedded Player */}
            <article className="prizma-card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-[#973311]" />
                  <div>
                    <h2 className="text-sm font-bold text-[#241916]">
                      9:16 Reels / YouTube Shorts Hareketli Video Üretici
                    </h2>
                    <p className="text-[11px] text-[#57423C]">
                      Tarayıcıda canlı animasyon + kanca altyazısı ile dikey video oynatın ve indirin.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReelsStudio((v) => !v)}
                  className="px-3.5 py-1.5 rounded-full bg-[#FFF1ED] text-xs font-semibold text-[#973311] hover:bg-[#FFE9E4] cursor-pointer"
                >
                  {showReelsStudio ? "Video Stüdyosunu Gizle" : "Video Stüdyosunu Aç"}
                </button>
              </div>

              {showReelsStudio && <ReelsMotionStudio pack={activePack} slideUrls={carouselUrls} />}
            </article>
          </div>

          {/* SAĞ SÜTUN (5/12): Gerçek Cihaz Önizlemesi + Anayasa + Yayın & Zamanlama */}
          <aside className="xl:col-span-5 xl:sticky xl:top-20 space-y-4">
            <div className="prizma-card p-5 space-y-4">
              {/* Anayasa & 2026 Erişim Puanı */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#973311] text-white font-mono text-[11px] font-bold">
                    <Flame className="w-3 h-3" />
                    {algo?.totalScore ?? 85}/100
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      guardrail?.passed === false
                        ? "bg-[#FFDAD6] text-[#BA1A1A]"
                        : "bg-[#166534]/10 text-[#166534]"
                    }`}
                  >
                    {guardrail?.passed === false ? (
                      <>
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Anayasa Engeli
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Anayasa Uyumlu
                      </>
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAlgoModal((v) => !v)}
                  className="text-[11px] font-semibold text-[#973311] hover:underline cursor-pointer"
                >
                  {showAlgoModal ? "Detayı Gizle" : "Skor Detayı"}
                </button>
              </div>

              {showAlgoModal && algo && (
                <div className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-3 space-y-2 text-[11px]">
                  <div className="grid grid-cols-2 gap-2">
                    {(algo.metrics || []).map((m: any) => (
                      <div key={m.key} className="bg-white rounded-lg p-2 border border-[#DEC0B8]/40">
                        <div className="flex justify-between font-semibold text-[#241916]">
                          <span>{m.label}</span>
                          <span className="font-mono">{m.score}/{m.max}</span>
                        </div>
                        <p className="text-[10px] text-[#57423C] mt-0.5">{m.note}</p>
                      </div>
                    ))}
                  </div>
                  {guardrail?.violations?.length > 0 && (
                    <div className="text-[#BA1A1A] font-semibold">
                      {guardrail.violations[0].message}
                    </div>
                  )}
                </div>
              )}

              {/* Kanal Önizleme Sekmeleri */}
              <div className="flex flex-wrap gap-1 p-1 rounded-2xl bg-[#FFF1ED]">
                {(
                  [
                    { id: "ig-post", label: "IG Post" },
                    { id: "ig-carousel", label: carouselMode === "8-viral" ? "8'li Carousel" : "4'lü Carousel" },
                    { id: "reels", label: "Reels" },
                    { id: "ig-story", label: "Story" },
                    { id: "facebook", label: "Facebook" },
                    { id: "whatsapp", label: "WhatsApp" },
                    { id: "youtube", label: "Shorts" },
                    { id: "x", label: "X" },
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setPreviewChannel(ch.id)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                      previewChannel === ch.id
                        ? "bg-white text-[#241916] shadow-xs"
                        : "text-[#57423C] hover:text-[#241916]"
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              {/* Gerçekçi Cihaz Çerçevesi */}
              <div className="rounded-2xl border border-[#DEC0B8]/70 bg-white overflow-hidden shadow-sm">
                {/* Mockup Top Chrome */}
                <div className="px-3.5 py-2.5 border-b border-[#DEC0B8]/40 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-[#973311] text-white font-bold text-[10px] inline-flex items-center justify-center">
                      PK
                    </span>
                    <div>
                      <p className="font-bold text-[#241916] leading-none">pekefe.ispir</p>
                      <p className="text-[10px] text-[#57423C]">Erzurum · İspir</p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#FFF1ED] text-[#973311] uppercase">
                    {previewChannel}
                  </span>
                </div>

                {/* Mockup Media Frame (Platform-Accurate Aspect Ratios) */}
                <div className="relative bg-[#F2EBDD]/40">
                  {previewChannel === "ig-carousel" ? (
                    <div className="relative aspect-4/5 overflow-hidden">
                      <img
                        src={carouselUrls[carouselIdx % carouselUrls.length]}
                        alt="Carousel önizleme"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setCarouselIdx((i) => (i - 1 + carouselUrls.length) % carouselUrls.length)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/85 text-[#241916] shadow cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCarouselIdx((i) => (i + 1) % carouselUrls.length)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/85 text-[#241916] shadow cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <div className="absolute bottom-2.5 inset-x-0 flex justify-center gap-1.5">
                        {carouselUrls.map((_, di) => (
                          <span
                            key={di}
                            className={`w-2 h-2 rounded-full ${
                              carouselIdx % carouselUrls.length === di ? "bg-[#973311]" : "bg-white/75"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  ) : previewChannel === "ig-story" ? (
                    <div className="relative aspect-9/16 max-h-[380px] mx-auto overflow-hidden">
                      <img
                        src={`/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=ig-story-${(storyIdx % 3) + 1}&v=${themeVariant}`}
                        alt="Story önizleme"
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute bottom-2 inset-x-0 flex justify-center gap-1.5">
                        {[0, 1, 2].map((si) => (
                          <button
                            key={si}
                            type="button"
                            onClick={() => setStoryIdx(si)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                              storyIdx === si ? "bg-[#973311] text-white" : "bg-white/90 text-[#241916]"
                            }`}
                          >
                            Story {si + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`overflow-hidden bg-[#FFF8F6] flex items-center justify-center mx-auto ${
                        previewChannel === "reels" || previewChannel === "youtube"
                          ? "aspect-9/16 max-h-[380px]"
                          : previewChannel === "facebook"
                            ? "aspect-video"
                            : previewChannel === "whatsapp"
                              ? "aspect-square max-h-[320px]"
                              : "aspect-4/5 max-h-[380px]"
                      }`}
                    >
                      <img src={primaryVisualUrl} alt="Kanal önizleme" className="w-full h-full object-contain" />
                    </div>
                  )}
                </div>

                {/* Mockup Engagement Strip + Copy Editor */}
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-[#241916]">
                    <div className="flex items-center gap-3">
                      <Heart className="w-4 h-4" />
                      <MessageCircle className="w-4 h-4" />
                      <Send className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(activeChannelCopy);
                          setCopiedId(previewChannel);
                          toast.success("Metin panoya kopyalandı!");
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[11px] font-semibold text-[#241916] cursor-pointer"
                      >
                        {copiedId === previewChannel ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        Kopyala
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCopy((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[11px] font-semibold text-[#973311] cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        {editingCopy ? "İptal" : "Düzenle"}
                      </button>
                      <a
                        href={`${
                          previewChannel === "ig-carousel"
                            ? carouselUrls[carouselIdx % carouselUrls.length]
                            : previewChannel === "ig-story"
                              ? `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=ig-story-${(storyIdx % 3) + 1}&v=${themeVariant}`
                              : primaryVisualUrl
                        }${
                          (previewChannel === "ig-carousel"
                            ? carouselUrls[carouselIdx % carouselUrls.length]
                            : primaryVisualUrl
                          ).includes("?")
                            ? "&download=1"
                            : ""
                        }`}
                        download
                        title="Görseli İndir"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#FFF1ED] text-[11px] font-semibold text-[#241916]"
                      >
                        <Download className="w-3 h-3" />
                      </a>
                      <Bookmark className="w-4 h-4 ml-1" />
                    </div>
                  </div>

                  {editingCopy ? (
                    <div className="space-y-2">
                      <textarea
                        rows={6}
                        value={copyDraft}
                        onChange={(e) => setCopyDraft(e.target.value)}
                        className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] p-2.5 text-xs text-[#241916] focus:border-[#973311] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSaveChannelCopy}
                        disabled={savingCopy}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#973311] text-white text-xs font-semibold cursor-pointer"
                      >
                        {savingCopy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        Metni Kaydet &amp; Denetle
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#241916] leading-relaxed whitespace-pre-line max-h-40 overflow-y-auto pr-1">
                      {activeChannelCopy}
                    </p>
                  )}
                </div>
              </div>

              {/* Prime-Time Hızlı Zamanlama */}
              <div className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/60 p-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#241916]">
                  <Clock className="w-3.5 h-3.5 text-[#973311]" />
                  Otopilot Kuyruğuna Al:
                </span>
                <div className="flex items-center gap-1.5">
                  {["12:15", "19:30", "21:00"].map((hr) => (
                    <button
                      key={hr}
                      type="button"
                      disabled={schedulingQuick}
                      onClick={() => handleQuickPrimeSchedule(hr)}
                      className="px-2.5 py-1 rounded-full bg-white border border-[#DEC0B8] hover:border-[#973311] text-[11px] font-mono font-semibold text-[#973311] cursor-pointer"
                    >
                      {hr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tek Tıkla Doğrudan Yayın Butonları */}
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onPublishTarget(activePack.id, "instagramPost")}
                    disabled={publishingKey === `${activePack.id}:instagramPost`}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white border border-[#DEC0B8] hover:bg-[#FFF1ED] text-[11px] font-semibold text-[#241916] cursor-pointer disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#973311]" />
                    IG Post
                  </button>

                  <button
                    type="button"
                    onClick={() => onPublishTarget(activePack.id, "instagramCarousel")}
                    disabled={publishingKey === `${activePack.id}:instagramCarousel`}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white border border-[#DEC0B8] hover:bg-[#FFF1ED] text-[11px] font-semibold text-[#241916] cursor-pointer disabled:opacity-50"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#973311]" />
                    IG Carousel
                  </button>

                  <button
                    type="button"
                    onClick={() => onPublishTarget(activePack.id, "instagramStory")}
                    disabled={publishingKey === `${activePack.id}:instagramStory`}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white border border-[#DEC0B8] hover:bg-[#FFF1ED] text-[11px] font-semibold text-[#241916] cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#973311]" />
                    IG Story
                  </button>

                  <button
                    type="button"
                    onClick={() => onPublishTarget(activePack.id, "facebookPost")}
                    disabled={publishingKey === `${activePack.id}:facebookPost`}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white border border-[#DEC0B8] hover:bg-[#FFF1ED] text-[11px] font-semibold text-[#241916] cursor-pointer disabled:opacity-50"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#005C7A]" />
                    Facebook
                  </button>

                  <a
                    href={activePack.whatsapp?.waShareUrl || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#166534]/10 border border-[#166534]/25 hover:bg-[#166534]/20 text-[11px] font-semibold text-[#166534]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    WhatsApp ile Paylaş
                  </a>
                </div>

                {activePack.publishStatus && Object.keys(activePack.publishStatus).length > 0 && (
                  <div className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/50 px-3 py-2 flex flex-wrap gap-1.5 text-[10px]">
                    {Object.entries(activePack.publishStatus).map(([chKey, st]: [string, any]) => (
                      <span
                        key={chKey}
                        title={st?.message || ""}
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          st?.status === "published"
                            ? "bg-[#166534]/10 text-[#166534]"
                            : st?.status === "failed"
                              ? "bg-[#FFDAD6] text-[#BA1A1A]"
                              : "bg-[#FFE4B5] text-[#663C00]"
                        }`}
                      >
                        {chKey}: {st?.status === "published" ? "Yayınlandı ✓" : st?.status === "failed" ? "Hata" : "Bekliyor"}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onPublishTarget(activePack.id, "all")}
                  disabled={publishingKey === `${activePack.id}:all`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#2C221E] hover:bg-[#973311] text-white text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {publishingKey === `${activePack.id}:all` ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Tüm Bağlı Kanallara Anında Yayınla</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <div className="prizma-card p-12 text-center space-y-3">
          <Sparkles className="w-8 h-8 text-[#973311] mx-auto" />
          <p className="text-base font-bold text-[#241916]">Henüz içerik paketi oluşturulmadı</p>
          <p className="text-xs text-[#57423C] max-w-md mx-auto">
            Yukarıdan bir PEKEFE ürünü seçip &ldquo;Tam Paket Üret (AI)&rdquo; butonuna tıklayın; metinler, A/B kancalar ve 4 kartlı Carousel otomatik hazırlansın.
          </p>
        </div>
      )}
    </div>
  );
}
