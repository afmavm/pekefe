"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Hash,
  Link2,
  Loader2,
  MessageCircle,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { toast } from "sonner";

export const VISUAL_THEMES = [
  { label: "Kestane Editoryal", dot: "bg-[#493326]" },
  { label: "Keten Kremi", dot: "bg-[#F2EBDD] border border-[#B69A76]" },
  { label: "Koyu Antrasit", dot: "bg-[#292A28]" },
  { label: "Toprak & Kehribar", dot: "bg-[#B69A76]" },
  { label: "Yayla Orman", dot: "bg-[#234232]" },
];

export function buildUtmClientUrl(baseUrl: string, source: string, medium = "social"): string {
  try {
    const u = new URL(baseUrl);
    u.searchParams.set("utm_source", source);
    u.searchParams.set("utm_medium", medium);
    u.searchParams.set("utm_campaign", "pekefe-social-studio");
    return u.toString();
  } catch {
    return baseUrl;
  }
}

export function VisualPreviewCard({
  packId,
  format,
  title,
  sizeLabel,
  aspectClass = "aspect-[4/5]",
  globalVariantOffset = 0,
  revision = 0,
  allowSafeZone = false,
}: {
  packId: string;
  format: string;
  title: string;
  sizeLabel: string;
  aspectClass?: string;
  globalVariantOffset?: number;
  revision?: number;
  allowSafeZone?: boolean;
}) {
  const [localOffset, setLocalOffset] = useState(0);
  const [imgLoading, setImgLoading] = useState(true);
  const [imgError, setImgError] = useState(false);
  const [showSafeZone, setShowSafeZone] = useState(false);

  const variant = (localOffset + globalVariantOffset) % 5;
  const previewUrl = `/api/social-media/visual?packId=${encodeURIComponent(packId)}&format=${encodeURIComponent(format)}&v=${variant}&r=${revision}`;
  const downloadUrl = `${previewUrl}&download=1`;

  useEffect(() => {
    setImgLoading(true);
    setImgError(false);
  }, [previewUrl]);

  const handleCycleTheme = () => {
    setImgLoading(true);
    setImgError(false);
    setLocalOffset((prev) => (prev + 1) % 5);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col">
      {/* Clean Top Bar (Never overlaps the PNG artwork!) */}
      <div className="px-3 py-2 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${VISUAL_THEMES[variant].dot}`} />
          <span className="text-[10px] font-extrabold text-slate-700 truncate">
            {VISUAL_THEMES[variant].label}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {VISUAL_THEMES.map((t, idx) => {
            const isSelected = variant === idx;
            return (
              <button
                key={t.label}
                type="button"
                title={t.label}
                onClick={() => {
                  const targetLocal = (idx - (globalVariantOffset % 5) + 5) % 5;
                  setLocalOffset(targetLocal);
                }}
                className={`w-3 h-3 rounded-full transition cursor-pointer ${t.dot} ${
                  isSelected ? "ring-2 ring-offset-1 ring-[#6b1d2f] scale-110" : "opacity-55 hover:opacity-100"
                }`}
              />
            );
          })}
          {allowSafeZone && (
            <button
              type="button"
              onClick={() => setShowSafeZone((s) => !s)}
              title="9:16 Güvenli Alan Rehberini Göster/Gizle"
              className={`ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition cursor-pointer ${
                showSafeZone
                  ? "bg-rose-600 text-white"
                  : "bg-slate-200/80 text-slate-600 hover:bg-slate-300"
              }`}
            >
              Safe
            </button>
          )}
        </div>
      </div>

      {/* Artwork Viewport */}
      <div className={`relative w-full ${aspectClass} bg-slate-100 overflow-hidden flex items-center justify-center`}>
        {imgLoading && !imgError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100/90 z-10 gap-1.5">
            <Loader2 className="w-5 h-5 animate-spin text-[#6b1d2f]" />
            <span className="text-[10px] font-bold text-slate-500">Görsel hazırlanıyor...</span>
          </div>
        )}
        {imgError ? (
          <div className="p-4 text-center space-y-2">
            <p className="text-[11px] font-bold text-red-600">Görsel yüklenemedi</p>
            <button
              type="button"
              onClick={handleCycleTheme}
              className="px-2.5 py-1 bg-[#6b1d2f] text-white rounded-lg text-[10px] font-bold cursor-pointer"
            >
              Tekrar Dene
            </button>
          </div>
        ) : (
          <img
            src={previewUrl}
            alt={title}
            onLoad={() => setImgLoading(false)}
            onError={() => {
              setImgLoading(false);
              setImgError(true);
            }}
            className="w-full h-full object-contain bg-slate-900/5"
          />
        )}

        {/* 9:16 Platform UI Safe-Zone Guide */}
        {allowSafeZone && showSafeZone && (
          <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between">
            <div className="h-[11%] bg-rose-500/25 border-b border-dashed border-rose-400 flex items-end justify-center pb-0.5">
              <span className="text-[8px] font-black text-white bg-rose-600/80 px-1.5 rounded">
                Üst Profil / İlerleme Çubuğu
              </span>
            </div>
            <div className="flex-1 flex justify-end items-center pr-1">
              <div className="w-6 h-24 rounded-full bg-amber-500/25 border border-dashed border-amber-300" />
            </div>
            <div className="h-[16%] bg-rose-500/25 border-t border-dashed border-rose-400 flex items-start justify-center pt-0.5">
              <span className="text-[8px] font-black text-white bg-rose-600/80 px-1.5 rounded">
                Alt Yanıt / Etkileşim Alanı
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-2.5 flex flex-col gap-2 border-t border-slate-100 bg-slate-50/70">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="text-[11px] font-extrabold text-slate-900 truncate">{title}</div>
          <div className="text-[10px] font-mono text-slate-500 shrink-0">{sizeLabel}</div>
        </div>
        <div className="flex items-center gap-1.5 w-full">
          <button
            type="button"
            onClick={handleCycleTheme}
            title="Farklı Tema ile Tekrar Üret"
            className="flex-1 px-2 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-200 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${imgLoading ? "animate-spin" : ""}`} />
            Tema Değiştir
          </button>
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            title="Tam Boyut Aç"
            className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg transition shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={downloadUrl}
            download
            title="PNG İndir"
            className="px-2.5 py-1.5 bg-[#6b1d2f] hover:bg-[#521423] text-white rounded-lg text-[10px] font-bold flex items-center gap-1 transition shrink-0"
          >
            <Download className="w-3 h-3" /> PNG
          </a>
        </div>
      </div>
    </div>
  );
}

function CharBadge({ current, max }: { current: number; max: number }) {
  const ratio = current / max;
  const cls =
    ratio > 1
      ? "bg-red-100 text-red-700 border-red-200"
      : ratio > 0.85
        ? "bg-amber-100 text-amber-800 border-amber-200"
        : "bg-emerald-50 text-emerald-700 border-emerald-200";
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${cls}`}>
      {current.toLocaleString("tr-TR")} / {max.toLocaleString("tr-TR")}
    </span>
  );
}

function renderWhatsAppFormatted(text: string) {
  const parts = String(text || "").split(/(\*[^*]+\*|_[^_]+_)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <strong key={idx} className="font-bold text-slate-950">{part.slice(1, -1)}</strong>;
    }
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
      return <em key={idx} className="italic text-slate-600">{part.slice(1, -1)}</em>;
    }
    return <span key={idx}>{part}</span>;
  });
}

interface PlatformEditorsProps {
  pack: any;
  platformTab: "instagram" | "whatsapp" | "facebook" | "youtube" | "googleBusiness";
  publishingKey: string | null;
  globalVisualVariant: number;
  onPublish: (packId: string, target: string) => void;
  onSavePackPatch: (packId: string, patch: any) => Promise<void>;
  copyText: (text: string, label?: string) => void;
}

export function SocialPlatformEditors({
  pack,
  platformTab,
  publishingKey,
  globalVisualVariant,
  onPublish,
  onSavePackPatch,
  copyText,
}: PlatformEditorsProps) {
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [visualRev, setVisualRev] = useState(0);

  // Local editable drafts synced with active pack
  const [igHook, setIgHook] = useState("");
  const [igCaption, setIgCaption] = useState("");
  const [igHashtags, setIgHashtags] = useState("");
  const [igSlides, setIgSlides] = useState<any[]>([]);
  const [reelsHook, setReelsHook] = useState("");
  const [reelsBody, setReelsBody] = useState("");
  const [reelsCta, setReelsCta] = useState("");
  const [reelsDir, setReelsDir] = useState("");
  const [waBroadcast, setWaBroadcast] = useState("");
  const [waStatus, setWaStatus] = useState("");
  const [fbHook, setFbHook] = useState("");
  const [fbPost, setFbPost] = useState("");
  const [fbQuestion, setFbQuestion] = useState("");
  const [ytTitle, setYtTitle] = useState("");
  const [ytScript, setYtScript] = useState("");
  const [ytDesc, setYtDesc] = useState("");
  const [ytTags, setYtTags] = useState("");
  const [gbpSummary, setGbpSummary] = useState("");

  useEffect(() => {
    if (!pack) return;
    setEditing(false);
    setIgHook(pack.instagram?.post?.hook || "");
    setIgCaption(pack.instagram?.post?.caption || "");
    setIgHashtags((pack.instagram?.post?.hashtags || []).join(" "));
    setIgSlides(pack.instagram?.story?.slides || []);
    setReelsHook(pack.instagram?.reels?.hook0_3s || "");
    setReelsBody(pack.instagram?.reels?.body3_15s || "");
    setReelsCta(pack.instagram?.reels?.cta15_25s || "");
    setReelsDir(pack.instagram?.reels?.visualDirection || "");
    setWaBroadcast(pack.whatsapp?.broadcastText || "");
    setWaStatus(pack.whatsapp?.statusCaption || "");
    setFbHook(pack.facebook?.hook || "");
    setFbPost(pack.facebook?.postText || "");
    setFbQuestion(pack.facebook?.questionForEngagement || "");
    setYtTitle(pack.youtube?.shortsTitle || "");
    setYtScript(pack.youtube?.script0_30s || "");
    setYtDesc(pack.youtube?.seoDescription || "");
    setYtTags((pack.youtube?.tags || []).join(", "));
    setGbpSummary(pack.googleBusiness?.summary || "");
  }, [pack?.id, pack?.createdAt]);

  const handleSaveEdits = async () => {
    setSavingEdit(true);
    try {
      const patch: any = {};
      if (platformTab === "instagram") {
        patch.instagram = {
          post: {
            hook: igHook.trim(),
            caption: igCaption.trim(),
            hashtags: igHashtags
              .split(/\s+/)
              .map((h) => h.trim())
              .filter(Boolean)
              .map((h) => (h.startsWith("#") ? h : `#${h}`)),
          },
          story: { slides: igSlides },
          reels: {
            hook0_3s: reelsHook.trim(),
            body3_15s: reelsBody.trim(),
            cta15_25s: reelsCta.trim(),
            visualDirection: reelsDir.trim(),
          },
        };
      } else if (platformTab === "whatsapp") {
        patch.whatsapp = {
          broadcastText: waBroadcast.trim(),
          statusCaption: waStatus.trim(),
        };
      } else if (platformTab === "facebook") {
        patch.facebook = {
          hook: fbHook.trim(),
          postText: fbPost.trim(),
          questionForEngagement: fbQuestion.trim(),
        };
      } else if (platformTab === "youtube") {
        patch.youtube = {
          shortsTitle: ytTitle.trim(),
          script0_30s: ytScript.trim(),
          seoDescription: ytDesc.trim(),
          tags: ytTags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        };
      } else if (platformTab === "googleBusiness") {
        patch.googleBusiness = {
          summary: gbpSummary.trim(),
        };
      }
      await onSavePackPatch(pack.id, patch);
      setVisualRev((r) => r + 1);
      setEditing(false);
      toast.success("Değişiklikler kaydedildi ve PNG görselleri güncellendi!");
    } finally {
      setSavingEdit(false);
    }
  };

  const EditBar = ({ bestTime, utmSource }: { bestTime: string; utmSource: string }) => {
    const utmUrl = buildUtmClientUrl(pack.productUrl, utmSource);
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
            <Clock className="w-3.5 h-3.5" /> En İyi Paylaşım: {bestTime}
          </span>
          <button
            type="button"
            onClick={() => copyText(utmUrl, `${utmSource.toUpperCase()} UTM Linki`)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200 font-mono text-[10px] transition cursor-pointer"
            title="Google Analytics takipli UTM linkini kopyala"
          >
            <Link2 className="w-3 h-3 text-emerald-300" /> UTM Link Kopyala
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          {editing ? (
            <>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 font-bold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleSaveEdits}
                className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                Kaydet &amp; Görseli Güncelle
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer"
            >
              <Edit3 className="w-3 h-3" /> Metinleri Düzenle
            </button>
          )}
        </div>
      </div>
    );
  };

  /* ── 1. INSTAGRAM (POST + STORY + REELS) ── */
  if (platformTab === "instagram") {
    const hashtagList = (pack.instagram?.post?.hashtags || []) as string[];
    return (
      <div className="space-y-5">
        <EditBar bestTime="19:30 – 21:30 (TR)" utmSource="instagram" />

        {/* 1. Instagram Post */}
        <div className="p-4 sm:p-5 rounded-2xl border border-pink-200/80 bg-gradient-to-br from-pink-50/40 via-white to-rose-50/30 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black text-pink-950 uppercase tracking-wider">
                1. Instagram Post (4:5 Vitrin + Açıklama)
              </h3>
              <CharBadge current={igCaption.length} max={2200} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyText(hashtagList.join(" "), "İlk Yorum Hashtagleri")}
                className="px-2.5 py-1.5 bg-white border border-pink-200 hover:bg-pink-50 text-pink-900 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Hash className="w-3 h-3" /> İlk Yorum Hashtag
              </button>
              <button
                type="button"
                onClick={() => copyText(`${igCaption}\n\n${hashtagList.join(" ")}`, "Instagram Post")}
                className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Tümünü Kopyala
              </button>
              <button
                type="button"
                onClick={() => onPublish(pack.id, "instagramPost")}
                disabled={publishingKey === `${pack.id}:instagramPost`}
                className="px-3 py-1.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60 shadow-xs"
              >
                <Send className="w-3 h-3" /> Post Yayınla
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-4">
              <VisualPreviewCard
                packId={pack.id}
                format="ig-post"
                title="Instagram Post Görseli"
                sizeLabel="1080×1350"
                aspectClass="aspect-[4/5]"
                globalVariantOffset={globalVisualVariant}
                revision={visualRev}
              />
            </div>
            <div className="md:col-span-8 space-y-3">
              {editing ? (
                <>
                  <div>
                    <label className="text-[10px] font-black uppercase text-pink-800 block mb-1">Görsel Kanca Başlığı (PNG Üstünde Görünür)</label>
                    <input
                      value={igHook}
                      onChange={(e) => setIgHook(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-pink-200 rounded-xl text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-pink-800 block mb-1">Gönderi Açıklaması</label>
                    <textarea
                      rows={5}
                      value={igCaption}
                      onChange={(e) => setIgCaption(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-pink-200 rounded-xl text-xs text-slate-800 leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-pink-800 block mb-1">Hashtagler (Boşlukla ayırın)</label>
                    <input
                      value={igHashtags}
                      onChange={(e) => setIgHashtags(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-pink-200 rounded-xl text-xs font-mono text-pink-800"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 bg-pink-50/70 rounded-xl border border-pink-200/70">
                    <span className="text-[10px] font-black uppercase text-pink-700 block mb-0.5">Görsel Kanca (Hook)</span>
                    <div className="text-xs font-extrabold text-slate-900">{igHook}</div>
                  </div>
                  <div className="p-3.5 bg-white rounded-xl border border-pink-100 text-xs whitespace-pre-line text-slate-700 leading-relaxed shadow-2xs">
                    {igCaption}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {hashtagList.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => copyText(tag, tag)}
                        className="px-2 py-1 rounded-full bg-pink-100/70 hover:bg-pink-200/80 text-pink-900 text-[10px] font-mono font-bold transition cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 2. Instagram Story (3-Slide Clean Flow + Separate Sticker Guide) */}
        <div className="p-4 sm:p-5 rounded-2xl border border-purple-200/80 bg-gradient-to-br from-purple-50/40 via-white to-fuchsia-50/20 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-xs font-black text-purple-950 uppercase tracking-wider">
                2. Instagram Hikaye (3 Slayt · Temiz Safe-Zone Tasarım)
              </h3>
              <p className="text-[11px] text-purple-800/75 mt-0.5">
                PNG görselleri temiz üretilir; aşağıdaki Anket / Emoji / Link çıkartmalarını Instagram uygulamasında üstüne ekleyin.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  copyText(
                    igSlides
                      .map((s: any) => `SLAYT ${s.slideNo}: ${s.headline}\n${s.body}\nÇıkartma: ${s.stickerSuggestion}`)
                      .join("\n\n"),
                    "Instagram Hikaye Akışı"
                  )
                }
                className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Kopyala
              </button>
              <button
                type="button"
                onClick={() => onPublish(pack.id, "instagramStory")}
                disabled={publishingKey === `${pack.id}:instagramStory`}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3 h-3" /> Hikaye Yayınla
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {igSlides.map((s: any, idx: number) => (
              <div key={s.slideNo || idx} className="space-y-2.5">
                <VisualPreviewCard
                  packId={pack.id}
                  format={`ig-story-${s.slideNo || idx + 1}`}
                  title={`Slayt ${s.slideNo || idx + 1} (${idx === 0 ? "Kanca" : idx === 1 ? "Fayda" : "Satış CTA"})`}
                  sizeLabel="1080×1920"
                  aspectClass="aspect-[9/16]"
                  globalVariantOffset={globalVisualVariant}
                  revision={visualRev}
                  allowSafeZone
                />
                <div className="p-3 bg-white rounded-xl border border-purple-100 space-y-2">
                  {editing ? (
                    <>
                      <input
                        value={s.headline || ""}
                        onChange={(e) => {
                          const next = [...igSlides];
                          next[idx] = { ...s, headline: e.target.value };
                          setIgSlides(next);
                        }}
                        className="w-full px-2 py-1 border border-purple-200 rounded-lg text-xs font-bold"
                      />
                      <textarea
                        rows={2}
                        value={s.body || ""}
                        onChange={(e) => {
                          const next = [...igSlides];
                          next[idx] = { ...s, body: e.target.value };
                          setIgSlides(next);
                        }}
                        className="w-full px-2 py-1 border border-purple-200 rounded-lg text-[11px]"
                      />
                    </>
                  ) : (
                    <>
                      <div className="text-xs font-extrabold text-slate-900">{s.headline}</div>
                      <div className="text-[11px] text-slate-600 whitespace-pre-line leading-relaxed">{s.body}</div>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => copyText(s.stickerSuggestion || "", `Slayt ${s.slideNo} Çıkartma`)}
                    className="w-full text-left text-[10px] bg-purple-50 hover:bg-purple-100 text-purple-900 px-2.5 py-1.5 rounded-lg font-semibold flex items-center justify-between gap-1 transition cursor-pointer"
                  >
                    <span className="truncate">📌 {s.stickerSuggestion}</span>
                    <Copy className="w-3 h-3 shrink-0 opacity-60" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Instagram Reels */}
        <div className="p-4 sm:p-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/40 via-white to-orange-50/20 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider">
              3. Instagram Reels (Zaman Çizelgeli Senaryo + Safe-Zone Kapak)
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  copyText(
                    `${pack.instagram.reels.caption}\n\n${(pack.instagram.reels.hashtags || []).join(" ")}`,
                    "Reels Açıklama & Hashtag"
                  )
                }
                className="px-2.5 py-1.5 bg-white border border-amber-200 hover:bg-amber-50 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Hash className="w-3 h-3" /> Açıklama Kopyala
              </button>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    `0-3sn KANCA: ${reelsHook}\n\n3-15sn GÖVDE: ${reelsBody}\n\n15-25sn CTA: ${reelsCta}\n\nÇEKİM PLANI: ${reelsDir}`,
                    "Reels Senaryosu"
                  )
                }
                className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Senaryoyu Kopyala
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-4">
              <VisualPreviewCard
                packId={pack.id}
                format="ig-reels"
                title="Reels Kapak Görseli"
                sizeLabel="1080×1920"
                aspectClass="aspect-[9/16]"
                globalVariantOffset={globalVisualVariant}
                revision={visualRev}
                allowSafeZone
              />
            </div>
            <div className="md:col-span-8 space-y-2.5 text-xs">
              {[
                { badge: "0–3 sn", title: "Kanca (Hook)", cls: "border-l-rose-600", val: reelsHook, set: setReelsHook },
                { badge: "3–15 sn", title: "Değer & Hikaye", cls: "border-l-amber-500", val: reelsBody, set: setReelsBody },
                { badge: "15–25 sn", title: "Harekete Geçirici (CTA)", cls: "border-l-emerald-600", val: reelsCta, set: setReelsCta },
              ].map((step) => (
                <div key={step.badge} className={`p-3 bg-white rounded-xl border border-slate-200 border-l-4 ${step.cls}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold">
                      {step.badge}
                    </span>
                    <strong className="text-slate-900">{step.title}</strong>
                  </div>
                  {editing ? (
                    <textarea
                      rows={2}
                      value={step.val}
                      onChange={(e) => step.set(e.target.value)}
                      className="w-full mt-1 px-2 py-1.5 border border-amber-200 rounded-lg text-xs"
                    />
                  ) : (
                    <p className="text-slate-700 leading-relaxed">{step.val}</p>
                  )}
                </div>
              ))}
              <div className="p-3 bg-amber-100/60 border border-amber-200/80 rounded-xl text-[11px] text-amber-950">
                <strong className="block mb-1">🎬 Görsel Çekim &amp; Işık Yönergesi:</strong>
                {editing ? (
                  <textarea
                    rows={2}
                    value={reelsDir}
                    onChange={(e) => setReelsDir(e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-amber-300 rounded-lg text-xs"
                  />
                ) : (
                  <span>{reelsDir}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── 2. WHATSAPP ── */
  if (platformTab === "whatsapp") {
    const waUtmLink = `https://wa.me/?text=${encodeURIComponent(
      waBroadcast.replace(pack.productUrl, buildUtmClientUrl(pack.productUrl, "whatsapp", "broadcast"))
    )}`;
    return (
      <div className="space-y-4">
        <EditBar bestTime="10:30 – 12:00 / 20:00 (TR)" utmSource="whatsapp" />
        <div className="p-5 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/40 via-white to-teal-50/30 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black text-emerald-950 uppercase tracking-wider">
                WhatsApp Kanal / Durum &amp; Müşteri Duyurusu
              </h3>
              <CharBadge current={waBroadcast.length} max={1000} />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(waBroadcast, "WhatsApp Duyuru Metni")}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Kopyala
              </button>
              <a
                href={waUtmLink}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp&apos;ta Paylaş
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-5">
              <VisualPreviewCard
                packId={pack.id}
                format="wa-card"
                title="WhatsApp Paylaşım Kartı"
                sizeLabel="1080×1080"
                aspectClass="aspect-square"
                globalVariantOffset={globalVisualVariant}
                revision={visualRev}
              />
            </div>
            <div className="md:col-span-7 space-y-3">
              {editing ? (
                <>
                  <div>
                    <label className="text-[10px] font-black uppercase text-emerald-800 block mb-1">Duyuru Metni (*kalın*, _italik_ destekler)</label>
                    <textarea
                      rows={6}
                      value={waBroadcast}
                      onChange={(e) => setWaBroadcast(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-emerald-800 block mb-1">Kısa Durum (Status) Metni</label>
                    <input
                      value={waStatus}
                      onChange={(e) => setWaStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-emerald-200 rounded-xl text-xs"
                    />
                  </div>
                </>
              ) : (
                <>
                  {/* Realistic WhatsApp Chat Bubble Preview */}
                  <div className="p-4 rounded-2xl bg-[#e7ffdb] border border-emerald-200 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-bold text-emerald-900/70">
                      <span>CANLI WHATSAPP ÖNİZLEME</span>
                      <span>✓✓ 19:45</span>
                    </div>
                    <div className="text-xs whitespace-pre-line text-slate-800 leading-relaxed">
                      {renderWhatsAppFormatted(waBroadcast)}
                    </div>
                  </div>
                  <div className="p-3.5 bg-white rounded-xl border border-emerald-100 flex items-start justify-between gap-3">
                    <div className="text-xs">
                      <span className="text-[10px] font-black uppercase text-emerald-700 block mb-1">
                        Kısa Durum (Status) Metni
                      </span>
                      <span className="text-slate-800">{waStatus}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(waStatus, "WhatsApp Durum Metni")}
                      className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── 3. FACEBOOK ── */
  if (platformTab === "facebook") {
    const fbUtm = buildUtmClientUrl(pack.productUrl, "facebook");
    const firstComment = `🛒 Hemen incelemek ve taze sipariş oluşturmak için:\n${fbUtm}\n\n💬 ${fbQuestion}`;
    const fbTags = (pack.facebook?.hashtags || []) as string[];
    return (
      <div className="space-y-4">
        <EditBar bestTime="13:00 – 15:00 / 20:00 (TR)" utmSource="facebook" />
        <div className="p-5 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/40 via-white to-indigo-50/20 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-black text-blue-950 uppercase tracking-wider">
              Facebook Sayfa Gönderisi (Etkileşim + İlk Yorum Link Stratejisi)
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyText(firstComment, "Facebook İlk Yorum (Linkli)")}
                className="px-2.5 py-1.5 bg-white border border-blue-200 hover:bg-blue-50 text-blue-900 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Link2 className="w-3 h-3" /> İlk Yorumu Kopyala
              </button>
              <button
                type="button"
                onClick={() => copyText(`${fbPost}\n\n${fbQuestion}\n\n${fbTags.join(" ")}`, "Facebook Gönderisi")}
                className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Gönderiyi Kopyala
              </button>
              <button
                type="button"
                onClick={() => onPublish(pack.id, "facebookPost")}
                disabled={publishingKey === `${pack.id}:facebookPost`}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3 h-3" /> Facebook&apos;ta Yayınla
              </button>
            </div>
          </div>

          <VisualPreviewCard
            packId={pack.id}
            format="fb-post"
            title="Facebook Paylaşım Görseli"
            sizeLabel="1200×630"
            aspectClass="aspect-[1200/630]"
            globalVariantOffset={globalVisualVariant}
            revision={visualRev}
          />

          {editing ? (
            <div className="space-y-2.5">
              <input
                value={fbHook}
                onChange={(e) => setFbHook(e.target.value)}
                placeholder="Görsel Kanca Başlığı"
                className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs font-bold"
              />
              <textarea
                rows={5}
                value={fbPost}
                onChange={(e) => setFbPost(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs leading-relaxed"
              />
              <input
                value={fbQuestion}
                onChange={(e) => setFbQuestion(e.target.value)}
                placeholder="Yorum Etkileşim Sorusu"
                className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-7 p-4 bg-white rounded-xl border border-blue-100 text-xs whitespace-pre-line text-slate-800 leading-relaxed">
                {fbPost}
              </div>
              <div className="md:col-span-5 p-4 bg-blue-50/70 rounded-xl border border-blue-200/70 space-y-2">
                <span className="text-[10px] font-black uppercase text-blue-900 block">
                  💡 Algoritma İpucu · İlk Yorum Metni
                </span>
                <p className="text-[11px] text-slate-700 whitespace-pre-line leading-relaxed">{firstComment}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {fbTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => copyText(tag, tag)}
                className="px-2 py-1 rounded-full bg-blue-100/70 hover:bg-blue-200/80 text-blue-900 text-[10px] font-mono font-bold cursor-pointer"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ── 4. YOUTUBE SHORTS ── */
  if (platformTab === "youtube") {
    const tagList = ytTags.split(",").map((t) => t.trim()).filter(Boolean);
    return (
      <div className="space-y-4">
        <EditBar bestTime="18:00 – 21:00 (TR)" utmSource="youtube" />
        <div className="p-5 rounded-2xl border border-red-200/80 bg-gradient-to-br from-red-50/40 via-white to-rose-50/20 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black text-red-950 uppercase tracking-wider">
                YouTube Shorts — SEO Başlık, 30sn Senaryo &amp; Etiketler
              </h3>
              <CharBadge current={ytTitle.length} max={100} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => copyText(tagList.join(", "), "YouTube Etiketleri")}
                className="px-2.5 py-1.5 bg-white border border-red-200 hover:bg-red-50 text-red-900 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Tag className="w-3 h-3" /> Etiketleri Kopyala
              </button>
              <button
                type="button"
                onClick={() =>
                  copyText(
                    `BAŞLIK: ${ytTitle}\n\nAÇIKLAMA:\n${ytDesc}\n\nSENARYO:\n${ytScript}\n\nETİKETLER:\n${tagList.join(", ")}`,
                    "YouTube Shorts Paketi"
                  )
                }
                className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Tümünü Kopyala
              </button>
              <button
                type="button"
                onClick={() => onPublish(pack.id, "youtube")}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3 h-3" /> Webhook&apos;a Gönder
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div className="md:col-span-4">
              <VisualPreviewCard
                packId={pack.id}
                format="yt-shorts"
                title="YouTube Shorts Kapağı"
                sizeLabel="1080×1920"
                aspectClass="aspect-[9/16]"
                globalVariantOffset={globalVisualVariant}
                revision={visualRev}
                allowSafeZone
              />
            </div>
            <div className="md:col-span-8 space-y-3">
              {editing ? (
                <>
                  <div>
                    <label className="text-[10px] font-black uppercase text-red-800 block mb-1">SEO Video Başlığı (Maks. 100 Karakter)</label>
                    <input
                      value={ytTitle}
                      onChange={(e) => setYtTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-red-200 rounded-xl text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-red-800 block mb-1">30 Saniyelik Shorts Senaryosu</label>
                    <textarea
                      rows={4}
                      value={ytScript}
                      onChange={(e) => setYtScript(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-red-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-red-800 block mb-1">SEO Açıklama</label>
                    <textarea
                      rows={3}
                      value={ytDesc}
                      onChange={(e) => setYtDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-red-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-red-800 block mb-1">Etiketler (Virgülle ayırın)</label>
                    <input
                      value={ytTags}
                      onChange={(e) => setYtTags(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-red-200 rounded-xl text-xs font-mono"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 bg-white rounded-xl border border-red-100 text-xs">
                    <span className="text-[10px] font-black uppercase text-red-700 block mb-1">SEO Video Başlığı</span>
                    <span className="font-bold text-slate-900">{ytTitle}</span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-red-100 text-xs whitespace-pre-line text-slate-700 leading-relaxed">
                    <span className="text-[10px] font-black uppercase text-red-700 block mb-1">30 Saniyelik Shorts Senaryosu</span>
                    {ytScript}
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-red-100 text-xs whitespace-pre-line text-slate-700 leading-relaxed">
                    <span className="text-[10px] font-black uppercase text-red-700 block mb-1">SEO Açıklama</span>
                    {ytDesc}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {tagList.map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded-md bg-red-100/70 text-red-900 text-[10px] font-mono font-semibold">
                        {t}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── 5. GOOGLE BUSINESS PROFILE (GBP) ── */
  const gbpUtm = buildUtmClientUrl(pack.googleBusiness?.ctaUrl || pack.productUrl, "google_business", "local");
  const localKeywords = (pack.googleBusiness?.localKeywords || []) as string[];
  return (
    <div className="space-y-4">
      <EditBar bestTime="Haftada 2x · 09:30 (TR)" utmSource="google_business" />
      <div className="p-5 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/40 via-white to-cyan-50/20 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-black text-sky-950 uppercase tracking-wider">
              Google İşletme Profili (Haritalar) — Yerel SEO Güncellemesi
            </h3>
            <CharBadge current={gbpSummary.length} max={1500} />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(gbpSummary, "Google İşletme Metni")}
              className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Kopyala
            </button>
            <button
              type="button"
              onClick={() => onPublish(pack.id, "googleBusiness")}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Webhook&apos;a Gönder
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-5">
            <VisualPreviewCard
              packId={pack.id}
              format="gbp-post"
              title="Google İşletme Kartı"
              sizeLabel="1200×900"
              aspectClass="aspect-[4/3]"
              globalVariantOffset={globalVisualVariant}
              revision={visualRev}
            />
          </div>
          <div className="md:col-span-7 space-y-3">
            {editing ? (
              <textarea
                rows={6}
                value={gbpSummary}
                onChange={(e) => setGbpSummary(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-sky-200 rounded-xl text-xs leading-relaxed"
              />
            ) : (
              <div className="p-4 bg-white rounded-xl border border-sky-100 text-xs text-slate-800 leading-relaxed">
                {gbpSummary}
              </div>
            )}
            <div className="p-3 bg-sky-50/70 rounded-xl border border-sky-200/70 space-y-1.5 text-[11px]">
              <div className="font-bold text-sky-950">CTA Butonu: Sipariş Ver (UTM Takipli)</div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-sky-800 truncate">{gbpUtm}</span>
                <button
                  type="button"
                  onClick={() => copyText(gbpUtm, "GBP UTM Linki")}
                  className="px-2 py-0.5 bg-white border border-sky-200 rounded text-[10px] font-bold text-sky-900 shrink-0 cursor-pointer"
                >
                  Kopyala
                </button>
              </div>
            </div>
            {localKeywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {localKeywords.map((kw) => (
                  <span key={kw} className="px-2 py-0.5 rounded-full bg-sky-100/80 text-sky-900 text-[10px] font-semibold">
                    📍 {kw}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
