"use client";

import { useState } from "react";
import {
  Camera,
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  Film,
  Globe,
  Loader2,
  MessageSquare,
  PlaySquare,
  RefreshCw,
  Save,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { downloadJson } from "./types";

type QuickFilter = "all" | "instagram" | "x" | "facebook" | "youtube";

interface PrizmaQuickGridProps {
  pack: any;
  onRegeneratePack?: () => void;
  regenerating?: boolean;
  onPublishTarget?: (packId: string, target: "instagram" | "facebook" | "all") => Promise<void> | void;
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
    product: {
      id: pack.productId,
      name: pack.productName,
      url: pack.productUrl,
      category: pack.productCategory,
      price: pack.productPrice,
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingChannel, setEditingChannel] = useState<null | "instagram" | "x" | "facebook" | "youtube">(null);
  const [draftText, setDraftText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  if (!pack) return null;

  const igCaption = pack.instagram?.post?.caption || "";
  const igHook = pack.instagram?.reels?.hook0_3s || pack.instagram?.post?.hook || "";
  const igTags = Array.isArray(pack.instagram?.post?.hashtags)
    ? pack.instagram.post.hashtags.join(" ")
    : "";
  const igFull = [igCaption, igTags].filter(Boolean).join("\n\n");

  const xThread: string[] = Array.isArray(pack.extendedPlatforms?.x?.thread)
    ? pack.extendedPlatforms.x.thread
    : [];
  const xLead =
    pack.extendedPlatforms?.x?.singlePost ||
    xThread[0] ||
    `${pack.productName} — İspir'den %0 ilave şekersiz doğal lezzet. ${pack.productUrl || "https://www.pekefe.com"}`;
  const xFull = xThread.length > 0 ? xThread.join("\n\n") : xLead;

  const fbBody = pack.facebook?.postText || pack.facebook?.hook || "";
  const fbQuestion = pack.facebook?.questionForEngagement || "";
  const fbFull = [fbBody, fbQuestion].filter(Boolean).join("\n\n");

  const ytTitle = pack.youtube?.shortsTitle || pack.productName || "";
  const ytHook = pack.youtube?.script0_30s || "";
  const ytTimestamps = pack.youtube?.timestamps || "00:00–00:05 Kanca · 00:05–00:45 Üretim · 00:45–00:58 Kapanış";
  const ytFull = `${ytTitle}\n\n${ytHook}\n\n${ytTimestamps}`;

  const handleCopy = (id: string, text: string, label: string) => {
    navigator.clipboard.writeText(text || "");
    setCopiedId(id);
    toast.success(`${label} panoya kopyalandı!`);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const openInlineEdit = (channel: "instagram" | "x" | "facebook" | "youtube", initial: string) => {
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
      } else if (editingChannel === "x") {
        const parts = draftText.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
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
      toast.success("Kanal içeriği güncellendi!");
    } catch {
      toast.error("Değişiklik kaydedilemedi.");
    } finally {
      setSavingEdit(false);
    }
  };

  const singleMode = filter !== "all";

  return (
    <section aria-label="Prizma 4 kanallı editöryal önizleme" className="space-y-5">
      {/* Horizontal Soft-Pill Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Platform filtresi"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/50"
        >
          {(
            [
              { id: "all", label: "Tümü (4)" },
              { id: "instagram", label: "Instagram" },
              { id: "x", label: "X (Flood)" },
              { id: "facebook", label: "Facebook" },
              { id: "youtube", label: "YouTube" },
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
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer ${
                  active ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C] hover:text-[#241916]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57423C] px-3 py-1.5 rounded-full bg-[#FFF1ED]">
            <Clock className="w-3.5 h-3.5 text-[#973311]" />
            Önerilen saat: <span className="font-mono tabular-nums text-[#241916]">19:30</span>
          </span>
          <button
            type="button"
            onClick={() => exportPackBundle(pack)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-[#241916] border border-[#DEC0B8] hover:bg-[#FFF1ED] text-xs font-semibold transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#973311]" />
            Paketi İndir
          </button>
        </div>
      </div>

      {/* Inline Editor Banner when active */}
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
            rows={5}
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
              Değişikliği Kaydet
            </button>
          </div>
        </div>
      )}

      {/* 4-Platform Output Grid */}
      <div className={`grid gap-5 items-stretch ${singleMode ? "grid-cols-1 max-w-3xl" : "grid-cols-1 lg:grid-cols-2"}`}>
        {/* 1. Instagram Card */}
        {(filter === "all" || filter === "instagram") && (
          <article className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFE9E4] text-[#973311] shrink-0">
                    <Camera className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241916]">Instagram</h3>
                    <p className="text-[11px] font-medium text-[#57423C] truncate">
                      Carousel (5 Slayt) &amp; Reels Kancası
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

              <div className="relative rounded-xl overflow-hidden bg-[#FFF1ED] border border-[#DEC0B8]/40">
                <img
                  src={`/api/social-media/visual?packId=${encodeURIComponent(pack.id)}&format=ig-post&v=0`}
                  alt={`${pack.productName} Instagram sunumu`}
                  className="w-full h-56 object-cover"
                />
                <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#2C221E]/85 text-white font-mono text-[11px] tabular-nums">
                  1080×1350 (4:5)
                </span>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line line-clamp-5">
                  {igCaption}
                </p>
                {igHook && (
                  <div className="rounded-xl bg-[#FFF1ED] p-3 flex items-start gap-2">
                    <Film className="w-4 h-4 text-[#973311] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#57423C] leading-snug">
                      <strong className="font-semibold text-[#241916]">Reels İlk 3 Sn:</strong> {igHook}
                    </p>
                  </div>
                )}
                {igTags && <p className="text-[11px] font-semibold text-[#973311] break-words">{igTags}</p>}
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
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
                  <button
                    type="button"
                    onClick={() => onPublishTarget(pack.id, "instagram")}
                    disabled={publishingKey === `${pack.id}:instagram`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {publishingKey === `${pack.id}:instagram` ? (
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
                onClick={() => handleCopy("ig", igFull, "Instagram metni")}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
              >
                {copiedId === "ig" ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === "ig" ? "Kopyalandı" : "Metni Kopyala"}
              </button>
            </footer>
          </article>
        )}

        {/* 2. X (Twitter) Thread Card */}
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
                      4 Parçalı Üretim Hikâyesi Flood&apos;u
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-full shrink-0 ${
                    xLead.length > 280 ? "bg-[#FFDAD6] text-[#BA1A1A]" : "bg-[#FFF1ED] text-[#57423C]"
                  }`}
                >
                  {xLead.length} / 280
                </span>
              </header>

              <div className="space-y-3">
                {(xThread.length > 0 ? xThread.slice(0, 3) : [xLead]).map((tweet, idx, arr) => (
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
                          @pekefe_ispir · {idx + 1}/{Math.max(xThread.length, 1)}
                        </span>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line">
                        {tweet}
                      </p>
                    </div>
                  </div>
                ))}

                {xThread.length > 3 && (
                  <div className="rounded-xl bg-[#FFF1ED] px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#57423C] font-medium">Devam gönderileri taslakta hazır</span>
                    <span className="font-mono text-[11px] font-semibold text-[#973311] tabular-nums">
                      +{xThread.length - 3} Gönderi
                    </span>
                  </div>
                )}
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

        {/* 3. Facebook Card */}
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
                      Topluluk &amp; Sofra Sunum Gönderisi
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[#57423C] shrink-0">
                  {fbFull.length} / 63.206
                </span>
              </header>

              <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line line-clamp-6">
                {fbFull}
              </p>

              <div className="rounded-xl bg-[#FFF1ED] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <span className="block text-[11px] font-medium text-[#57423C] truncate font-mono">
                    {pack.productUrl || "https://www.pekefe.com"}
                  </span>
                  <span className="block text-xs font-bold text-[#241916] truncate">{pack.productName}</span>
                </div>
                {Number(pack.productPrice) > 0 && (
                  <span className="px-3 py-1 rounded-full bg-white text-[#241916] font-mono text-xs font-bold shrink-0 tabular-nums">
                    ₺{Number(pack.productPrice).toLocaleString("tr-TR")}
                  </span>
                )}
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
                    onClick={() => onPublishTarget(pack.id, "facebook")}
                    disabled={publishingKey === `${pack.id}:facebook`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#005C7A] hover:bg-[#004861] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {publishingKey === `${pack.id}:facebook` ? (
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

        {/* 4. YouTube Shorts Card */}
        {(filter === "all" || filter === "youtube") && (
          <article className="prizma-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <header className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#FFE9E4] text-[#973311] shrink-0">
                    <PlaySquare className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#241916]">YouTube</h3>
                    <p className="text-[11px] font-medium text-[#57423C] truncate">
                      Shorts Senaryosu &amp; Kapak Başlığı
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-full bg-[#FFF1ED] text-[#57423C] shrink-0">
                  {ytTitle.length} / 100
                </span>
              </header>

              <div className="relative rounded-xl overflow-hidden bg-[#FFF1ED] border border-[#DEC0B8]/40">
                <img
                  src={`/api/social-media/visual?packId=${encodeURIComponent(pack.id)}&format=yt-shorts&v=0`}
                  alt={`${pack.productName} YouTube Shorts kapağı`}
                  className="w-full h-44 object-cover"
                />
                <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#2C221E]/85 text-white font-mono text-[11px] tabular-nums">
                  9:16 Shorts
                </span>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs sm:text-[13px] font-bold text-[#241916]">Başlık: {ytTitle}</h4>
                <p className="text-xs text-[#57423C] leading-relaxed whitespace-pre-line line-clamp-4">
                  {ytHook}
                </p>
                {ytTimestamps && (
                  <p className="font-mono text-[11px] text-[#973311] bg-[#FFF1ED] rounded-lg px-2.5 py-1.5">
                    {ytTimestamps}
                  </p>
                )}
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              {onSavePackPatch ? (
                <button
                  type="button"
                  onClick={() => openInlineEdit("youtube", ytHook)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF1ED] text-[#57423C] hover:text-[#241916] text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Senaryoyu Düzenle
                </button>
              ) : (
                <span />
              )}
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
      </div>
    </section>
  );
}
