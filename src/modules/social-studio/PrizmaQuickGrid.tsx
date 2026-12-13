"use client";

import { useState } from "react";
import {
  Camera,
  Check,
  Clock,
  Copy,
  Download,
  Film,
  Globe,
  MessageSquare,
  PlaySquare,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

type QuickFilter = "all" | "instagram" | "x" | "facebook" | "youtube";

interface PrizmaQuickGridProps {
  pack: any;
  onSwitchToDetailed?: (tab: "instagram" | "facebook" | "youtube" | "extended" | "visuals") => void;
  onRegeneratePack?: () => void;
  regenerating?: boolean;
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

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pekefe-prizma-${pack.productSlug || pack.id || "icerik-paketi"}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success("Çok kanallı içerik paketi JSON olarak dışa aktarıldı!");
}

export default function PrizmaQuickGrid({
  pack,
  onSwitchToDetailed,
  onRegeneratePack,
  regenerating,
}: PrizmaQuickGridProps) {
  const [filter, setFilter] = useState<QuickFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  const singleMode = filter !== "all";

  return (
    <section aria-label="Prizma 4 kanallı editöryal önizleme" className="space-y-5">
      {/* Prizma Horizontal Soft-Pill Filter Bar */}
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
                  active
                    ? "bg-white text-[#241916] shadow-xs"
                    : "text-[#57423C] hover:text-[#241916]"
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
            Tümünü Dışa Aktar
          </button>
        </div>
      </div>

      {/* 4-Channel Output Grid */}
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
                      Carousel &amp; Reels Kancası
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

              {/* Visual Asset Preview */}
              <div className="relative rounded-xl overflow-hidden bg-[#FFF1ED] border border-[#DEC0B8]/40">
                <img
                  src={`/api/social-media/visual?packId=${encodeURIComponent(pack.id)}&format=ig-post&v=0`}
                  alt={`${pack.productName} Instagram sunumu`}
                  className="w-full h-52 object-cover"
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
                {igTags && (
                  <p className="text-[11px] font-semibold text-[#973311] break-words">{igTags}</p>
                )}
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSwitchToDetailed?.("instagram")}
                className="text-xs font-semibold text-[#973311] hover:underline cursor-pointer"
              >
                Detaylı Editörü Aç →
              </button>
              <button
                type="button"
                onClick={() => handleCopy("ig", igFull, "Instagram metni")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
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
                      Üretim Hikâyesi &amp; Flood
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono text-[11px] tabular-nums px-2.5 py-1 rounded-full shrink-0 ${
                    xLead.length > 280
                      ? "bg-[#FFDAD6] text-[#BA1A1A]"
                      : "bg-[#FFF1ED] text-[#57423C]"
                  }`}
                >
                  {xLead.length} / 280
                </span>
              </header>

              {/* Thread Timeline Preview */}
              <div className="space-y-3">
                {(xThread.length > 0 ? xThread.slice(0, 2) : [xLead]).map((tweet, idx, arr) => (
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

                {xThread.length > 2 && (
                  <div className="rounded-xl bg-[#FFF1ED] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#57423C] font-medium">
                      Devam gönderileri taslakta hazır
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#973311] tabular-nums">
                      +{xThread.length - 2} Gönderi
                    </span>
                  </div>
                )}
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSwitchToDetailed?.("extended")}
                className="text-xs font-semibold text-[#973311] hover:underline cursor-pointer"
              >
                Tüm Genişletilmiş Kanallar →
              </button>
              <button
                type="button"
                onClick={() => handleCopy("x", xFull, "X Flood")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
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

              <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line line-clamp-5">
                {fbFull}
              </p>

              {/* Link Preview Box */}
              <div className="rounded-xl bg-[#FFF1ED] p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <span className="block text-[11px] font-medium text-[#57423C] truncate font-mono">
                    {pack.productUrl || "https://www.pekefe.com"}
                  </span>
                  <span className="block text-xs font-bold text-[#241916] truncate">
                    {pack.productName}
                  </span>
                </div>
                {Number(pack.productPrice) > 0 && (
                  <span className="px-3 py-1 rounded-full bg-white text-[#241916] font-mono text-xs font-bold shrink-0 tabular-nums">
                    ₺{Number(pack.productPrice).toLocaleString("tr-TR")}
                  </span>
                )}
              </div>
            </div>

            <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSwitchToDetailed?.("facebook")}
                className="text-xs font-semibold text-[#973311] hover:underline cursor-pointer"
              >
                Facebook Editörünü Aç →
              </button>
              <button
                type="button"
                onClick={() => handleCopy("fb", fbFull, "Facebook metni")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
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

              {/* Thumbnail Preview */}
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
                <h4 className="text-xs sm:text-[13px] font-bold text-[#241916]">
                  Başlık: {ytTitle}
                </h4>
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
              <button
                type="button"
                onClick={() => onSwitchToDetailed?.("youtube")}
                className="text-xs font-semibold text-[#973311] hover:underline cursor-pointer"
              >
                YouTube Editörünü Aç →
              </button>
              <button
                type="button"
                onClick={() => handleCopy("yt", ytFull, "YouTube senaryosu")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold transition cursor-pointer"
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
