"use client";

import { useState } from "react";
import {
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Film,
  Globe,
  Loader2,
  Maximize2,
  MessageCircle,
  MessageSquare,
  PlaySquare,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { downloadJson } from "./types";

type QuickFilter = "all" | "instagram" | "x" | "facebook" | "youtube" | "whatsapp" | "googleBusiness";
type IgSubFormat = "ig-post" | "ig-story-1" | "ig-story-2" | "ig-story-3" | "ig-reels";

const VISUAL_THEMES = [
  { id: 0, label: "Kestane" },
  { id: 1, label: "Keten Kremi" },
  { id: 2, label: "Antrasit" },
  { id: 3, label: "Toprak" },
  { id: 4, label: "Yayla" },
];

interface PrizmaQuickGridProps {
  pack: any;
  onRegeneratePack?: () => void;
  regenerating?: boolean;
  onPublishTarget?: (
    packId: string,
    target: "instagramPost" | "instagramStory" | "facebookPost" | "whatsapp" | "youtube" | "googleBusiness" | "all"
  ) => Promise<void> | void;
  publishingKey?: string | null;
  onSavePackPatch?: (packId: string, patch: any) => Promise<void>;
}

export function exportPackBundle(pack: any) {
  if (!pack) {
    toast.error("Dışa aktarılacak aktif paket bulunamadı.");
    return;
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    studio: "Prizma — PEKEFE Çok Kanallı İçerik Stüdyosu",
    modelUsed: pack.modelUsed || pack.generatedBy,
    algorithmReport: pack.algorithmReport || null,
    guardrailAudit: pack.guardrailAudit || null,
    product: {
      id: pack.productId,
      name: pack.productName,
      url: pack.productUrl,
      category: pack.productCategory,
    },
    channels: {
      instagram: pack.instagram,
      x: pack.extendedPlatforms?.x || null,
      facebook: pack.facebook,
      youtube: pack.youtube,
      whatsapp: pack.whatsapp,
      googleBusiness: pack.googleBusiness,
      extendedPlatforms: pack.extendedPlatforms || null,
    },
  };

  downloadJson(`pekefe-prizma-${pack.productSlug || pack.id || "icerik-paketi"}.json`, payload);
  toast.success("Çok kanallı içerik paketi JSON olarak dışa aktarıldı!");
}

export default function PrizmaQuickGrid({
  pack,
  onRegeneratePack,
  regenerating,
  onPublishTarget,
  publishingKey,
  onSavePackPatch,
}: PrizmaQuickGridProps) {
  const [filter, setFilter] = useState<QuickFilter>("all");
  const [igFormat, setIgFormat] = useState<IgSubFormat>("ig-post");
  const [variantIdx, setVariantIdx] = useState(0);
  const [lightboxUrl, setLightboxUrl] = useState<{ url: string; title: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingChannel, setEditingChannel] = useState<
    null | "instagram" | "x" | "facebook" | "youtube" | "whatsapp" | "googleBusiness"
  >(null);
  const [draftText, setDraftText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  if (!pack) return null;

  const igCaption = pack.instagram?.post?.caption || "";
  const igHook = pack.instagram?.reels?.hook0_3s || pack.instagram?.post?.hook || "";
  const igTags = Array.isArray(pack.instagram?.post?.hashtags)
    ? pack.instagram.post.hashtags.join(" ")
    : "";
  const igFull = [igCaption, igTags].filter(Boolean).join("\n\n");
  const igSlides: any[] = Array.isArray(pack.instagram?.story?.slides)
    ? pack.instagram.story.slides
    : [];

  const xThread: string[] = Array.isArray(pack.extendedPlatforms?.x?.thread)
    ? pack.extendedPlatforms.x.thread
    : [];
  const xLead =
    pack.extendedPlatforms?.x?.singlePost ||
    xThread[0] ||
    `${pack.productName} — İspir'den %0 ilave şekersiz doğal üretim.`;
  const xFull = xThread.length > 0 ? xThread.join("\n\n") : xLead;
  const xFirstHasUrl = /https?:\/\/|pekefe\.com/i.test(xLead);

  const fbBody = pack.facebook?.postText || pack.facebook?.hook || "";
  const fbQuestion = pack.facebook?.questionForEngagement || "";
  const fbFull = [fbBody, fbQuestion].filter(Boolean).join("\n\n");

  const ytTitle = pack.youtube?.shortsTitle || pack.productName || "";
  const ytHook = pack.youtube?.script0_30s || "";
  const ytTimestamps = pack.youtube?.timestamps || "00:00–00:05 Kanca · 00:05–00:45 Üretim · 00:45–00:58 Kapanış";
  const ytFull = `${ytTitle}\n\n${ytHook}\n\n${ytTimestamps}`;

  const waText = pack.whatsapp?.broadcastText || "";
  const gbpText = pack.googleBusiness?.summary || "";

  const handleCopy = (id: string, text: string, label: string) => {
    navigator.clipboard.writeText(text || "");
    setCopiedId(id);
    toast.success(`${label} panoya kopyalandı!`);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const openInlineEdit = (
    channel: "instagram" | "x" | "facebook" | "youtube" | "whatsapp" | "googleBusiness",
    initial: string
  ) => {
    setEditingChannel(channel);
    setDraftText(initial);
  };

  const saveInlineEdit = async () => {
    if (!editingChannel || !onSavePackPatch) return;
    setSavingEdit(true);
    try {
      let patch: any = {};
      if (editingChannel === "instagram") {
        patch = { instagram: { ...pack.instagram, post: { ...pack.instagram?.post, caption: draftText } } };
      } else if (editingChannel === "facebook") {
        patch = { facebook: { ...pack.facebook, postText: draftText } };
      } else if (editingChannel === "youtube") {
        patch = { youtube: { ...pack.youtube, script0_30s: draftText } };
      } else if (editingChannel === "whatsapp") {
        patch = { whatsapp: { ...pack.whatsapp, broadcastText: draftText } };
      } else if (editingChannel === "googleBusiness") {
        patch = { googleBusiness: { ...pack.googleBusiness, summary: draftText } };
      } else if (editingChannel === "x") {
        const parts = draftText
          .split(/\n{2,}/)
          .map((s) => s.trim())
          .filter(Boolean);
        patch = {
          extendedPlatforms: {
            ...pack.extendedPlatforms,
            x: {
              ...pack.extendedPlatforms?.x,
              singlePost: parts[0] || draftText,
              thread: parts.length > 1 ? parts : pack.extendedPlatforms?.x?.thread,
            },
          },
        };
      }
      await onSavePackPatch(pack.id, patch);
      setEditingChannel(null);
      toast.success("Kanal içeriği güncellendi ve Marka Anayasası yeniden denetlendi!");
    } catch {
      toast.error("Değişiklik kaydedilemedi.");
    } finally {
      setSavingEdit(false);
    }
  };

  const igImgUrl = `/api/social-media/visual?packId=${encodeURIComponent(pack.id)}&format=${igFormat}&v=${variantIdx}`;
  const fbImgUrl = `/api/social-media/visual?packId=${encodeURIComponent(pack.id)}&format=fb-post&v=${variantIdx}`;
  const ytImgUrl = `/api/social-media/visual?packId=${encodeURIComponent(pack.id)}&format=yt-shorts&v=${variantIdx}`;
  const waImgUrl = `/api/social-media/visual?packId=${encodeURIComponent(pack.id)}&format=wa-card&v=${variantIdx}`;
  const gbpImgUrl = `/api/social-media/visual?packId=${encodeURIComponent(pack.id)}&format=gbp-post&v=${variantIdx}`;

  const singleMode = filter !== "all";

  return (
    <section aria-label="Prizma tam görünür önizleme" className="space-y-5">
      {/* Lightbox Full-Screen Preview Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#241916]/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="bg-[#FFF8F6] rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#DEC0B8]"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="px-5 py-3.5 border-b border-[#DEC0B8]/50 flex items-center justify-between gap-3 bg-white">
              <span className="text-sm font-bold text-[#241916]">{lightboxUrl.title}</span>
              <div className="flex items-center gap-2">
                <a
                  href={`${lightboxUrl.url}&download=1`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#973311] text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> PNG İndir
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxUrl(null)}
                  className="p-1.5 rounded-full bg-[#FFF1ED] text-[#241916] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>
            <div className="p-4 sm:p-6 overflow-auto flex items-center justify-center bg-[#2C221E]/5">
              <img
                src={lightboxUrl.url}
                alt={lightboxUrl.title}
                className="max-h-[75vh] w-auto object-contain rounded-xl shadow-md"
              />
            </div>
          </div>
        </div>
      )}

      {/* Filter Pills & Brand Theme Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Platform filtresi"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/50"
        >
          {(
            [
              { id: "all", label: "Tümü (6 Kanal)" },
              { id: "instagram", label: "Instagram" },
              { id: "x", label: "X (Flood)" },
              { id: "facebook", label: "Facebook" },
              { id: "youtube", label: "YouTube Shorts" },
              { id: "whatsapp", label: "WhatsApp" },
              { id: "googleBusiness", label: "Google İşletme" },
            ] as const
          ).map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  active ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C] hover:text-[#241916]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Brand Book Visual Theme Switcher */}
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/50">
            <span className="text-[11px] font-semibold text-[#57423C] px-2">Tema:</span>
            {VISUAL_THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => setVariantIdx(th.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  variantIdx === th.id
                    ? "bg-[#973311] text-white"
                    : "text-[#57423C] hover:text-[#241916]"
                }`}
              >
                {th.label}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57423C] px-3 py-1.5 rounded-full bg-[#FFF1ED]">
            <Clock className="w-3.5 h-3.5 text-[#973311]" />
            Prime Saat: <span className="font-mono tabular-nums text-[#241916]">19:30</span>
          </span>
        </div>
      </div>

      {/* Inline Editor */}
      {editingChannel && (
        <div className="prizma-card p-5 space-y-3 ring-2 ring-[#973311]/40">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#973311] uppercase">
              {editingChannel} Metnini Düzenle — {pack.productName}
            </span>
            <button
              type="button"
              onClick={() => setEditingChannel(null)}
              className="p-1.5 rounded-full hover:bg-[#FFF1ED] text-[#57423C] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            rows={6}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] p-3 text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingChannel(null)}
              className="px-4 py-2 rounded-full bg-[#FFF1ED] text-[#57423C] text-xs font-semibold cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={saveInlineEdit}
              disabled={savingEdit}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#973311] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {savingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Değişikliği Kaydet &amp; Denetle
            </button>
          </div>
        </div>
      )}

      {/* Platform Preview Cards */}
      <div className={`grid gap-6 items-start ${singleMode ? "grid-cols-1 max-w-4xl" : "grid-cols-1 lg:grid-cols-2"}`}>
        {/* 1. Instagram Card (Post + 3 Story Slides + Reels Cover — 100% Uncropped) */}
        {(filter === "all" || filter === "instagram") && (
          <article className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFE9E4] text-[#973311] shrink-0">
                    <Camera className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241916]">Instagram (Post · Story · Reels)</h3>
                    <p className="text-[11px] font-medium text-[#57423C] truncate">
                      {pack.publishStatus?.instagramPost?.status === "published"
                        ? "Canlı Yayınlandı"
                        : "Tam Ekran Görünür Önizleme"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[#57423C]">
                    {igCaption.length} / 2.200
                  </span>
                  {onRegeneratePack && (
                    <button
                      type="button"
                      onClick={onRegeneratePack}
                      disabled={regenerating}
                      title="İçeriği Yenile"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] transition cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? "animate-spin" : ""}`} />
                    </button>
                  )}
                </div>
              </header>

              {/* Format Switcher inside Instagram Card */}
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#FFF1ED]">
                {(
                  [
                    { id: "ig-post", label: "Post 4:5" },
                    { id: "ig-story-1", label: "Story 1" },
                    { id: "ig-story-2", label: "Story 2" },
                    { id: "ig-story-3", label: "Story 3" },
                    { id: "ig-reels", label: "Reels Kapağı" },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setIgFormat(fmt.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                      igFormat === fmt.id ? "bg-white text-[#973311] shadow-xs" : "text-[#57423C]"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              {/* Uncropped Full Visual Preview */}
              <div className="relative rounded-2xl overflow-hidden bg-[#2C221E]/5 border border-[#DEC0B8]/50 flex items-center justify-center p-2">
                <img
                  src={igImgUrl}
                  alt={`${pack.productName} ${igFormat}`}
                  className="max-h-[440px] w-auto object-contain rounded-xl shadow-xs"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLightboxUrl({ url: igImgUrl, title: `${pack.productName} · ${igFormat}` })}
                    title="Tam Ekran Büyüt"
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`${igImgUrl}&download=1`}
                    title="PNG İndir"
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Full Uncropped Copy + Story Slides */}
              <div className="space-y-3">
                <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line">
                  {igCaption}
                </p>

                {igHook && (
                  <div className="rounded-xl bg-[#FFF1ED] p-3 flex items-start gap-2">
                    <Film className="w-4 h-4 text-[#973311] shrink-0 mt-0.5" />
                    <div className="text-xs text-[#57423C] space-y-1">
                      <p>
                        <strong className="font-semibold text-[#241916]">Reels İlk 3 Sn:</strong> {igHook}
                      </p>
                      {pack.instagram?.reels?.body3_15s && (
                        <p>
                          <strong className="font-semibold text-[#241916]">3–15 Sn:</strong> {pack.instagram.reels.body3_15s}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {igSlides.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {igSlides.map((sl, i) => (
                      <div key={i} className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-2.5 text-[11px]">
                        <span className="font-bold text-[#973311] block">Story {sl.slideNo || i + 1}</span>
                        <span className="font-semibold text-[#241916] block">{sl.headline}</span>
                        <span className="text-[#57423C] block mt-0.5">{sl.body}</span>
                      </div>
                    ))}
                  </div>
                )}

                {igTags && <p className="text-[11px] font-semibold text-[#973311] break-words">{igTags}</p>}
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {onSavePackPatch && (
                  <button
                    type="button"
                    onClick={() => openInlineEdit("instagram", igCaption)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF1ED] text-[#57423C] hover:text-[#241916] text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Düzenle
                  </button>
                )}
                {onPublishTarget && (
                  <>
                    <button
                      type="button"
                      onClick={() => onPublishTarget(pack.id, "instagramPost")}
                      disabled={publishingKey === `${pack.id}:instagramPost`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {publishingKey === `${pack.id}:instagramPost` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      Post Yayınla
                    </button>
                    <button
                      type="button"
                      onClick={() => onPublishTarget(pack.id, "instagramStory")}
                      disabled={publishingKey === `${pack.id}:instagramStory`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#2C221E] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Story Yayınla
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopy("ig", igFull, "Instagram metni")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
              >
                {copiedId === "ig" ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === "ig" ? "Kopyalandı" : "Metni Kopyala"}
              </button>
            </footer>
          </article>
        )}

        {/* 2. YouTube Shorts Card — 100% Uncropped 9:16 + Pacing Beats */}
        {(filter === "all" || filter === "youtube") && (
          <article className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFE9E4] text-[#973311] shrink-0">
                    <PlaySquare className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241916]">YouTube Shorts</h3>
                    <p className="text-[11px] font-medium text-[#57423C] truncate">
                      Dikey 9:16 Kapak, Senaryo &amp; Zaman Akışı
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[#57423C] shrink-0">
                  {ytTitle.length} / 100
                </span>
              </header>

              {/* Uncropped 9:16 Preview */}
              <div className="relative rounded-2xl overflow-hidden bg-[#2C221E]/5 border border-[#DEC0B8]/50 flex items-center justify-center p-2">
                <img
                  src={ytImgUrl}
                  alt={`${pack.productName} YouTube Shorts kapağı`}
                  className="max-h-[440px] w-auto object-contain rounded-xl shadow-xs"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLightboxUrl({ url: ytImgUrl, title: `${pack.productName} · YouTube Shorts 9:16` })}
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`${ytImgUrl}&download=1`}
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs sm:text-[13px] font-bold text-[#241916]">Başlık: {ytTitle}</h4>
                <p className="text-xs text-[#241916] leading-relaxed whitespace-pre-line">{ytHook}</p>
                {ytTimestamps && (
                  <p className="font-mono text-[11px] text-[#973311] bg-[#FFF1ED] rounded-xl px-3 py-2 whitespace-pre-line">
                    {ytTimestamps}
                  </p>
                )}
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {onSavePackPatch && (
                  <button
                    type="button"
                    onClick={() => openInlineEdit("youtube", ytHook)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF1ED] text-[#57423C] hover:text-[#241916] text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Düzenle
                  </button>
                )}
                {onPublishTarget && (
                  <button
                    type="button"
                    onClick={() => onPublishTarget(pack.id, "youtube")}
                    disabled={publishingKey === `${pack.id}:youtube`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#973311] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Webhook Gönder
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopy("yt", ytFull, "YouTube senaryosu")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
              >
                {copiedId === "yt" ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === "yt" ? "Kopyalandı" : "Senaryoyu Kopyala"}
              </button>
            </footer>
          </article>
        )}

        {/* 3. Facebook Card (Uncropped 16:9 + Anayasa-Compliant Preview) */}
        {(filter === "all" || filter === "facebook") && (
          <article className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFE9E4] text-[#005C7A] shrink-0">
                    <Globe className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241916]">Facebook</h3>
                    <p className="text-[11px] font-medium text-[#57423C] truncate">
                      Topluluk &amp; Sofra Sunum Gönderisi (1200×630)
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[#57423C] shrink-0">
                  {fbFull.length} krk
                </span>
              </header>

              {/* Full Landscape Preview */}
              <div className="relative rounded-2xl overflow-hidden bg-[#2C221E]/5 border border-[#DEC0B8]/50 flex items-center justify-center p-2">
                <img
                  src={fbImgUrl}
                  alt={`${pack.productName} Facebook gönderisi`}
                  className="w-full h-auto object-contain rounded-xl shadow-xs"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLightboxUrl({ url: fbImgUrl, title: `${pack.productName} · Facebook 1200×630` })}
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`${fbImgUrl}&download=1`}
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line">
                {fbFull}
              </p>

              {/* Brand-compliant link box (Zero price per Marka Anayasası) */}
              <div className="rounded-xl bg-[#FFF1ED] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <span className="block text-[11px] font-medium text-[#57423C] truncate font-mono">
                    {pack.productUrl || "https://www.pekefe.com"}
                  </span>
                  <span className="block text-xs font-bold text-[#241916] truncate">{pack.productName}</span>
                </div>
                <span className="px-3 py-1 rounded-full bg-white text-[#973311] text-[11px] font-bold shrink-0">
                  İspir · %0 İlave Şeker
                </span>
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {onSavePackPatch && (
                  <button
                    type="button"
                    onClick={() => openInlineEdit("facebook", fbBody)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF1ED] text-[#57423C] hover:text-[#241916] text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Düzenle
                  </button>
                )}
                {onPublishTarget && (
                  <button
                    type="button"
                    onClick={() => onPublishTarget(pack.id, "facebookPost")}
                    disabled={publishingKey === `${pack.id}:facebookPost`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#005C7A] hover:bg-[#004861] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {publishingKey === `${pack.id}:facebookPost` ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Yayınla
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopy("fb", fbFull, "Facebook metni")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
              >
                {copiedId === "fb" ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === "fb" ? "Kopyalandı" : "Metni Kopyala"}
              </button>
            </footer>
          </article>
        )}

        {/* 4. X (Twitter) Full Thread Card */}
        {(filter === "all" || filter === "x") && (
          <article className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFE9E4] text-[#241916] shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241916]">X (Twitter)</h3>
                    <p className="text-[11px] font-medium text-[#57423C] truncate">
                      Tam Thread Akışı ({Math.max(xThread.length, 1)} Gönderi)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      xFirstHasUrl
                        ? "bg-[#FFDAD6] text-[#BA1A1A]"
                        : "bg-[#166534]/10 text-[#166534]"
                    }`}
                  >
                    {xFirstHasUrl ? (
                      <>
                        <ShieldAlert className="w-3 h-3" /> 1. Tweette Link Var
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> Algoritma Uyumlu
                      </>
                    )}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[#57423C]">
                    {xLead.length} / 280
                  </span>
                </div>
              </header>

              <div className="space-y-3">
                {(xThread.length > 0 ? xThread : [xLead]).map((tweet, idx, arr) => (
                  <div key={idx} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="w-7 h-7 rounded-full bg-[#2C221E] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                        P
                      </span>
                      {idx < arr.length - 1 && <span className="w-px flex-1 bg-[#DEC0B8] my-1" />}
                    </div>
                    <div className="flex-1 pb-1 space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-[#241916]">PEKEFE</span>
                        <span className="text-[#57423C]">
                          @pekefe_ispir · {idx + 1}/{arr.length}
                        </span>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line">
                        {tweet}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              {onSavePackPatch ? (
                <button
                  type="button"
                  onClick={() => openInlineEdit("x", xFull)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF1ED] text-[#57423C] hover:text-[#241916] text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Düzenle
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => handleCopy("x", xFull, "X Flood")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
              >
                {copiedId === "x" ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === "x" ? "Kopyalandı" : "Flood'u Kopyala"}
              </button>
            </footer>
          </article>
        )}

        {/* 5. WhatsApp Broadcast Card */}
        {(filter === "all" || filter === "whatsapp") && (
          <article className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#E8F5E9] text-[#166534] shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241916]">WhatsApp Duyuru &amp; Durum (1:1)</h3>
                    <p className="text-[11px] font-medium text-[#57423C]">Doğrudan paylaşım kartı (1080×1080)</p>
                  </div>
                </div>
              </header>

              <div className="relative rounded-2xl overflow-hidden bg-[#2C221E]/5 border border-[#DEC0B8]/50 flex items-center justify-center p-2">
                <img
                  src={waImgUrl}
                  alt={`${pack.productName} WhatsApp kartı`}
                  className="max-h-[340px] w-auto object-contain rounded-xl shadow-xs"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLightboxUrl({ url: waImgUrl, title: `${pack.productName} · WhatsApp 1:1` })}
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`${waImgUrl}&download=1`}
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line">
                {waText}
              </p>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {onSavePackPatch && (
                  <button
                    type="button"
                    onClick={() => openInlineEdit("whatsapp", waText)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF1ED] text-[#57423C] text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Düzenle
                  </button>
                )}
                {pack.whatsapp?.waShareUrl && (
                  <a
                    href={pack.whatsapp.waShareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#166534] text-white text-xs font-semibold"
                  >
                    <Send className="w-3.5 h-3.5" /> WA ile Paylaş
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopy("wa", waText, "WhatsApp mesajı")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] text-xs font-semibold cursor-pointer"
              >
                {copiedId === "wa" ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                Kopyala
              </button>
            </footer>
          </article>
        )}

        {/* 6. Google Business Profile Card */}
        {(filter === "all" || filter === "googleBusiness") && (
          <article className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFF1ED] text-[#005C7A] shrink-0">
                    <Building2 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241916]">Google İşletme Profili (4:3)</h3>
                    <p className="text-[11px] font-medium text-[#57423C]">Harita &amp; Arama yerel gönderi</p>
                  </div>
                </div>
              </header>

              <div className="relative rounded-2xl overflow-hidden bg-[#2C221E]/5 border border-[#DEC0B8]/50 flex items-center justify-center p-2">
                <img
                  src={gbpImgUrl}
                  alt={`${pack.productName} Google İşletme gönderisi`}
                  className="max-h-[340px] w-auto object-contain rounded-xl shadow-xs"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLightboxUrl({ url: gbpImgUrl, title: `${pack.productName} · Google İşletme 4:3` })}
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={`${gbpImgUrl}&download=1`}
                    className="p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line">
                {gbpText}
              </p>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {onSavePackPatch && (
                  <button
                    type="button"
                    onClick={() => openInlineEdit("googleBusiness", gbpText)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF1ED] text-[#57423C] text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Düzenle
                  </button>
                )}
                {onPublishTarget && (
                  <button
                    type="button"
                    onClick={() => onPublishTarget(pack.id, "googleBusiness")}
                    disabled={publishingKey === `${pack.id}:googleBusiness`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#973311] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Webhook Gönder
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleCopy("gbp", gbpText, "Google İşletme metni")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] text-xs font-semibold cursor-pointer"
              >
                {copiedId === "gbp" ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                Kopyala
              </button>
            </footer>
          </article>
        )}
      </div>
    </section>
  );
}
