"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Film, Play, Sparkles, ZoomIn } from "lucide-react";
import { isVideoUrl, getVideoEmbedInfo } from "@/lib/utils";

/**
 * ProductGallery
 * Editorial product showcase gallery supporting high-res studio photography
 * and muted looping / embedded product videos with warm PEKEFE linen framing.
 */
export function ProductGallery({
  product,
  mediaList = [],
  selectedMedia,
  setSelectedMedia,
  mainImage,
  onImageClick,
}) {
  const effectiveList =
    mediaList.length > 0
      ? mediaList
      : (product?.images?.length ? product.images : [mainImage || "/premium-pekefe-kavanoz.png"]).map(
          (url, idx) => ({ id: `fallback-${idx}`, type: isVideoUrl(url) ? "video" : "image", url })
        );

  const currentIdx = Math.max(
    0,
    effectiveList.findIndex((m) => m.url === selectedMedia?.url)
  );
  const activeItem = effectiveList[currentIdx] || selectedMedia || { type: "image", url: mainImage };
  const isVideo = Boolean(activeItem && (activeItem.type === "video" || isVideoUrl(activeItem.url)));
  const videoEmbed = isVideo ? getVideoEmbedInfo(activeItem.url) : null;

  const badge1 = product?.badgeText1 || product?.attributes?.badgeText1;
  const badge2 = product?.badgeText2 || product?.attributes?.badgeText2;
  const tag = product?.tag;

  const stepMedia = (delta) => {
    if (effectiveList.length <= 1) return;
    const nextIdx = (currentIdx + delta + effectiveList.length) % effectiveList.length;
    setSelectedMedia(effectiveList[nextIdx]);
  };

  return (
    <div className="lg:col-span-7 space-y-4 sm:space-y-5">
      {/* Main Showcase Stage */}
      <div
        onClick={() => {
          if (!isVideo) onImageClick?.();
        }}
        className={`relative aspect-square max-h-[640px] w-full rounded-3xl overflow-hidden border border-[#B69A76]/30 bg-gradient-to-br from-[#FDFAF5] via-[#F7F1E5] to-[#EFE5D2] dark:from-[#261D17] dark:via-[#211913] dark:to-[#1B140F] shadow-[0_18px_42px_rgba(44,29,21,0.08)] group ${
          isVideo ? "cursor-default" : "cursor-zoom-in"
        }`}
        title={isVideo ? product?.name || "Ürün Tanıtım Videosu" : "Görseli büyütmek için tıklayın"}
      >
        {/* Top-Left Brand Badges */}
        <div className="absolute top-4 left-4 z-10 flex flex-col items-start gap-1.5 max-w-[75%] pointer-events-none">
          {badge1 && (
            <span className="inline-flex items-center gap-1.5 bg-[#C58B32] text-[#2C1D15] font-bold text-[11px] sm:text-xs px-3.5 py-1 rounded-full shadow-md uppercase tracking-wider">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              {badge1}
            </span>
          )}
          {badge2 && (
            <span className="bg-[#493326] text-[#F2EBDD] border border-[#C58B32]/40 font-bold text-[11px] sm:text-xs px-3.5 py-1 rounded-full shadow-md uppercase tracking-wider">
              {badge2}
            </span>
          )}
          {tag && !badge1 && !badge2 && (
            <span className="bg-[#493326]/90 text-[#F2EBDD] border border-[#C58B32]/35 text-[10px] sm:text-[11px] px-3.5 py-1 rounded-full uppercase font-bold shadow-sm tracking-widest">
              {tag}
            </span>
          )}
        </div>

        {/* Media Counter + Type Pill (Top-Right) */}
        {effectiveList.length > 1 && (
          <div className="absolute top-4 right-4 z-10 pointer-events-none inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2EBDD]/90 dark:bg-[#2C1D15]/90 border border-[#B69A76]/40 text-[#493326] dark:text-[#F2EBDD] text-[11px] font-mono font-bold shadow-xs">
            {isVideo && <Film className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" />}
            <span>
              {String(currentIdx + 1).padStart(2, "0")} / {String(effectiveList.length).padStart(2, "0")}
            </span>
          </div>
        )}

        {/* Active Content */}
        {isVideo ? (
          <div className="w-full h-full relative flex items-center justify-center bg-[#1C140E]">
            {videoEmbed && (videoEmbed.kind === "youtube" || videoEmbed.kind === "vimeo" || videoEmbed.kind === "gdrive") ? (
              <iframe
                key={videoEmbed.embedUrl}
                src={videoEmbed.embedUrl}
                title={product?.name ? `${product.name} Tanıtım Videosu` : "Ürün Tanıtım Videosu"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="w-full h-full border-0"
              />
            ) : (
              <video
                key={activeItem.url}
                src={activeItem.url}
                controls
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className="w-full h-full object-contain"
              />
            )}
          </div>
        ) : (
          <>
            <Image
              className="object-contain p-4 sm:p-7 mix-blend-multiply dark:mix-blend-normal transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              src={activeItem?.url || mainImage || "/premium-pekefe-kavanoz.png"}
              alt={product?.name || "Ürün Görseli"}
              fill
              sizes="(max-width: 1024px) 100vw, 55vw"
              priority
            />
            <div className="hidden sm:flex absolute bottom-4 left-4 z-10 pointer-events-none items-center gap-1.5 rounded-full bg-[#F2EBDD]/90 dark:bg-[#2C1D15]/90 border border-[#B69A76]/45 px-3.5 py-1.5 text-[11px] font-bold text-[#493326] dark:text-[#F2EBDD] shadow-sm opacity-85 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="w-3.5 h-3.5 text-[#C58B32]" aria-hidden="true" />
              <span>Detaylı İncele</span>
            </div>
          </>
        )}

        {/* Gallery Prev / Next Stepper */}
        {effectiveList.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepMedia(-1);
              }}
              aria-label="Önceki ürün görseli"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#F2EBDD]/90 dark:bg-[#2C1D15]/90 hover:bg-[#493326] text-[#493326] dark:text-[#F2EBDD] hover:text-[#F2EBDD] border border-[#B69A76]/40 flex items-center justify-center shadow-md transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepMedia(1);
              }}
              aria-label="Sonraki ürün görseli"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#F2EBDD]/90 dark:bg-[#2C1D15]/90 hover:bg-[#493326] text-[#493326] dark:text-[#F2EBDD] hover:text-[#F2EBDD] border border-[#B69A76]/40 flex items-center justify-center shadow-md transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Horizontal Thumbnail Strip */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar py-1">
        {effectiveList.map((item, index) => {
          const itemIsVideo = item.type === "video" || isVideoUrl(item.url);
          const isSelected = activeItem?.url === item.url;
          const thumbInfo = itemIsVideo ? getVideoEmbedInfo(item.url) : null;

          return (
            <button
              key={`${item.url}-${index}`}
              type="button"
              onClick={() => setSelectedMedia(item)}
              aria-label={itemIsVideo ? `${product?.name || "Ürün"} tanıtım videosu` : `${product?.name || "Ürün"} görsel ${index + 1}`}
              className={`relative aspect-square w-20 sm:w-22 shrink-0 rounded-2xl border overflow-hidden cursor-pointer transition-all bg-[#FDFAF5] dark:bg-[#241B15] ${
                isSelected
                  ? "border-[#C58B32] ring-2 ring-[#C58B32]/30 shadow-md scale-[1.03]"
                  : "border-[#B69A76]/30 hover:border-[#493326]/50 opacity-80 hover:opacity-100"
              }`}
            >
              {itemIsVideo ? (
                <div className="relative w-full h-full bg-[#2C1D15] flex flex-col items-center justify-center text-[#F2EBDD]">
                  {thumbInfo?.thumbnailUrl ? (
                    <img
                      src={thumbInfo.thumbnailUrl}
                      alt={`${product?.name || "Ürün"} video önizlemesi`}
                      className="absolute inset-0 w-full h-full object-cover opacity-50"
                    />
                  ) : (
                    <video
                      src={`${item.url}#t=0.5`}
                      muted
                      playsInline
                      preload="metadata"
                      className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
                    />
                  )}
                  <span className="relative z-10 w-8 h-8 rounded-full bg-[#C58B32] text-[#2C1D15] flex items-center justify-center shadow">
                    <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                  </span>
                  <span className="relative z-10 text-[9px] font-bold uppercase tracking-wider mt-1 text-[#F2EBDD]">
                    Video
                  </span>
                </div>
              ) : (
                <Image
                  className="object-contain p-1.5 mix-blend-multiply dark:mix-blend-normal"
                  src={item.url}
                  alt={`${product?.name || "Ürün"} görsel ${index + 1}`}
                  fill
                  sizes="88px"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
