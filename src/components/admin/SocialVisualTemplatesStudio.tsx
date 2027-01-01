"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, Image as ImageIcon, LayoutTemplate, RefreshCw } from "lucide-react";
import {
  PEKEFE_BRAND_THEMES,
  PEKEFE_CAROUSEL_8_SLIDE_LABELS,
  PEKEFE_CREAM_GRID_7_LABELS,
  PEKEFE_GRID_7_SLIDE_LABELS,
  PEKEFE_ILLUSTRATED_3_STAGE_LABELS,
  PEKEFE_VISUAL_TEMPLATES,
  type VisualTemplateId,
} from "@/lib/visual-templates";

interface SocialVisualTemplatesStudioProps {
  pack: any;
}

export default function SocialVisualTemplatesStudio({ pack }: SocialVisualTemplatesStudioProps) {
  const [templateId, setTemplateId] = useState<VisualTemplateId>("premium-product-post");
  const [themeIndex, setThemeIndex] = useState(0);
  const [headline, setHeadline] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [eyebrow, setEyebrow] = useState("");
  const [cta, setCta] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [showLogo, setShowLogo] = useState(true);
  const [activeDot, setActiveDot] = useState(1);
  const [activeSlide8, setActiveSlide8] = useState(1);
  const [activeSlide7, setActiveSlide7] = useState(1);
  const [activeSlideCream7, setActiveSlideCream7] = useState(1);
  const [activeSlide3, setActiveSlide3] = useState(1);
  const [checkItem1, setCheckItem1] = useState("");
  const [checkItem2, setCheckItem2] = useState("");
  const [checkItem3, setCheckItem3] = useState("");
  const [mediaItems, setMediaItems] = useState<any[]>([]);
  const [rev, setRev] = useState(0);

  const selectedSpec =
    PEKEFE_VISUAL_TEMPLATES.find((t) => t.id === templateId) || PEKEFE_VISUAL_TEMPLATES[0];

  useEffect(() => {
    fetch("/api/cms/media", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((items) => {
        if (Array.isArray(items)) setMediaItems(items.slice(0, 24));
      })
      .catch(() => {});
  }, []);

  if (!pack) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
        {PEKEFE_VISUAL_TEMPLATES.length} profesyonel şablonu önizlemek için önce Content Studio&apos;dan bir ürün paketi seçin veya üretin.
      </div>
    );
  }

  const qs = new URLSearchParams({
    packId: pack.id,
    template: templateId,
    v: String(themeIndex),
    showLogo: showLogo ? "1" : "0",
    r: String(rev),
  });
  if (headline.trim()) qs.set("headline", headline.trim());
  const isChecklist = templateId === "checklist-reel-card";
  const isEditorial8 = templateId === "editorial-8-carousel";
  const isGrid7 = templateId === "grid-carousel-7";
  const isCreamGrid7 = templateId === "cream-grid-7";
  const isIllustrated3 = templateId === "illustrated-3-stages";
  const checklistParts = [checkItem1.trim(), checkItem2.trim(), checkItem3.trim()].filter(Boolean);
  if (isEditorial8) {
    qs.set("slide", String(activeSlide8));
  } else if (isGrid7) {
    qs.set("slide", String(activeSlide7));
  } else if (isCreamGrid7) {
    qs.set("slide", String(activeSlideCream7));
  } else if (isIllustrated3) {
    qs.set("slide", String(activeSlide3));
  }
  if (isChecklist) {
    qs.set("dot", String(activeDot));
    if (checklistParts.length > 0) {
      qs.set("subtitle", checklistParts.join(" | "));
    } else if (subtitle.trim()) {
      qs.set("subtitle", subtitle.trim());
    }
  } else if (subtitle.trim()) {
    qs.set("subtitle", subtitle.trim());
  }
  if (eyebrow.trim()) qs.set("eyebrow", eyebrow.trim());
  if (cta.trim()) qs.set("cta", cta.trim());
  if (imageUrl.trim()) qs.set("imageUrl", imageUrl.trim());

  const previewUrl = `/api/social-media/visual?${qs.toString()}`;
  const downloadUrl = `${previewUrl}&download=1`;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-black text-[#493326] flex items-center gap-2">
            <LayoutTemplate className="w-4 h-4 text-[#C58B32]" />
            {PEKEFE_VISUAL_TEMPLATES.length} Profesyonel Düzenlenebilir Tasarım Şablonu (Visual Brand Book)
          </h3>
          <p className="text-xs text-slate-500">
            Fiyatsız, Türkçe karakter destekli, gerçek ürün fotoğrafı öncelikli şablon stüdyosu.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {PEKEFE_BRAND_THEMES.map((th, idx) => (
            <button
              key={th.label}
              onClick={() => setThemeIndex(idx)}
              title={th.label}
              className={`w-6 h-6 rounded-full transition cursor-pointer ${th.dot} ${
                themeIndex === idx ? "ring-2 ring-offset-2 ring-[#C58B32]" : "opacity-75 hover:opacity-100"
              }`}
            />
          ))}
        </div>
      </div>

      {/* 16 Şablon Seçici */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {PEKEFE_VISUAL_TEMPLATES.map((tpl) => {
          const active = tpl.id === templateId;
          return (
            <button
              key={tpl.id}
              onClick={() => {
                setTemplateId(tpl.id);
                setRev((r) => r + 1);
              }}
              className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                active
                  ? "border-[#493326] bg-[#F2EBDD] text-[#493326] shadow-sm"
                  : "border-slate-200 hover:border-[#B69A76] text-slate-700"
              }`}
            >
              <p className="text-[11px] font-bold leading-tight line-clamp-2">{tpl.turkishName}</p>
              <p className="text-[9px] text-slate-500 mt-1">{tpl.width}×{tpl.height}</p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Canlı Düzenleme Kontrolleri */}
        <div className="lg:col-span-5 space-y-3 bg-[#F2EBDD]/30 border border-[#B69A76]/30 rounded-2xl p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-black text-[#493326]">{selectedSpec.name}</span>
            <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
              {selectedSpec.width}×{selectedSpec.height} ({selectedSpec.aspect})
            </span>
          </div>
          <p className="text-[11px] text-slate-600">{selectedSpec.description}</p>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Kanca Başlığı {selectedSpec.maxHeadlineWords ? `(Maks. ${selectedSpec.maxHeadlineWords} kelime)` : ""}
            </label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={pack.instagram?.post?.hook || "Boş bırakılırsa paket kancası kullanılır"}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Üst Rozet (Eyebrow)</label>
            <input
              value={eyebrow}
              onChange={(e) => setEyebrow(e.target.value)}
              placeholder={selectedSpec.defaultEyebrow}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            />
          </div>
          {isCreamGrid7 && (
            <div className="space-y-2.5 bg-white/90 border border-[#B69A76]/45 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="block font-bold text-[#493326]">
                  5 Fark · 7 Slayt Krem Izgara (Slayt {activeSlideCream7} / 7)
                </label>
                <span className="text-[10px] font-mono text-[#D96B27] font-bold">
                  {PEKEFE_CREAM_GRID_7_LABELS[activeSlideCream7 - 1]}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {PEKEFE_CREAM_GRID_7_LABELS.map((label, sIdx) => {
                  const sNo = sIdx + 1;
                  const act = activeSlideCream7 === sNo;
                  return (
                    <button
                      key={sNo}
                      type="button"
                      onClick={() => setActiveSlideCream7(sNo)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-bold text-left transition cursor-pointer ${
                        act
                          ? "bg-[#18181B] text-[#FAF8F3] ring-2 ring-[#D96B27]/60"
                          : "bg-slate-100 text-slate-700 hover:bg-[#F2EBDD]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {isIllustrated3 && (
            <div className="space-y-2.5 bg-white/90 border border-[#B69A76]/45 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="block font-bold text-[#493326]">
                  3 Aşamada İspir Seçici (Sahne {activeSlide3} / 3)
                </label>
                <span className="text-[10px] font-mono text-[#C58B32] font-bold">
                  {PEKEFE_ILLUSTRATED_3_STAGE_LABELS[activeSlide3 - 1]}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {PEKEFE_ILLUSTRATED_3_STAGE_LABELS.map((label, sIdx) => {
                  const sNo = sIdx + 1;
                  const act = activeSlide3 === sNo;
                  return (
                    <button
                      key={sNo}
                      type="button"
                      onClick={() => setActiveSlide3(sNo)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-bold text-left transition cursor-pointer ${
                        act
                          ? "bg-[#493326] text-[#F2EBDD] ring-2 ring-[#C58B32]/60"
                          : "bg-slate-100 text-slate-700 hover:bg-[#F2EBDD]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-500">
                1/3 Kiler Koridoru, 2/3 Güneş Atölyesi ve 3/3 Tadım Galerisi illüstrasyonu + beyaz hap altyazı üretir.
              </p>
            </div>
          )}
          {isGrid7 && (
            <div className="space-y-2.5 bg-white/90 border border-[#B69A76]/45 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="block font-bold text-[#493326]">
                  7 Slaytlı Dark/Light Grid Seçici (Slayt {activeSlide7} / 7)
                </label>
                <span className="text-[10px] font-mono text-[#C58B32] font-bold">
                  {PEKEFE_GRID_7_SLIDE_LABELS[activeSlide7 - 1]}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {PEKEFE_GRID_7_SLIDE_LABELS.map((label, sIdx) => {
                  const sNo = sIdx + 1;
                  const act = activeSlide7 === sNo;
                  return (
                    <button
                      key={sNo}
                      type="button"
                      onClick={() => setActiveSlide7(sNo)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-bold text-left transition cursor-pointer ${
                        act
                          ? "bg-[#292A28] text-[#F2EBDD] ring-2 ring-[#C58B32]/60"
                          : "bg-slate-100 text-slate-700 hover:bg-[#F2EBDD]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {templateId === "editorial-8-carousel" && (
            <div className="space-y-2.5 bg-white/90 border border-[#B69A76]/45 rounded-xl p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="block font-bold text-[#493326]">
                  8 Slaytlı Karusel Seçici (Slayt {activeSlide8} / 8)
                </label>
                <span className="text-[10px] font-mono text-[#C58B32] font-bold">
                  {PEKEFE_CAROUSEL_8_SLIDE_LABELS[activeSlide8 - 1]}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {PEKEFE_CAROUSEL_8_SLIDE_LABELS.map((label, sIdx) => {
                  const sNo = sIdx + 1;
                  const act = activeSlide8 === sNo;
                  return (
                    <button
                      key={sNo}
                      type="button"
                      onClick={() => setActiveSlide8(sNo)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-bold text-left transition cursor-pointer ${
                        act
                          ? "bg-[#493326] text-[#F2EBDD] ring-2 ring-[#C58B32]/50"
                          : "bg-slate-100 text-slate-700 hover:bg-[#F2EBDD]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-500">
                Kapak (01), 5 Kanıt Kartı (02–06), 4 Adım Özeti (07) ve Yorum CTA Kapanışı (08) otomatik üretilir.
              </p>
            </div>
          )}
          {templateId === "checklist-reel-card" ? (
            <div className="space-y-2.5 bg-white/80 border border-[#B69A76]/40 rounded-xl p-3">
              <div>
                <label className="block font-bold text-[#493326] mb-1">
                  İlerleme Noktası (Slayt {activeDot} / 7)
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((dotNo) => (
                    <button
                      key={dotNo}
                      type="button"
                      onClick={() => setActiveDot(dotNo)}
                      className={`w-7 h-7 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        activeDot === dotNo
                          ? "bg-[#493326] text-[#F2EBDD] ring-2 ring-offset-1 ring-[#C58B32]"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {dotNo}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">
                  3 Onaylı Check-list Maddesi (Boş kalırsa paketten doldurulur)
                </label>
                <input
                  value={checkItem1}
                  onChange={(e) => setCheckItem1(e.target.value)}
                  placeholder="1. Madde (örn. Güneş yoğunlaştırmalı açık kehribar)"
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                />
                <input
                  value={checkItem2}
                  onChange={(e) => setCheckItem2(e.target.value)}
                  placeholder="2. Madde (örn. %0 ilave şeker & glikoz)"
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                />
                <input
                  value={checkItem3}
                  onChange={(e) => setCheckItem3(e.target.value)}
                  placeholder="3. Madde (örn. İspir'den korumalı cam kavanoz kargo)"
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block font-bold text-slate-700 mb-1">Alt Açıklama</label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder={pack.productName}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
              />
            </div>
          )}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Aksiyon Çağrısı (CTA — Fiyatsız)</label>
            <input
              value={cta}
              onChange={(e) => setCta(e.target.value)}
              placeholder={selectedSpec.defaultCta}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            />
          </div>

          {/* Medya Kütüphanesi Seçici */}
          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5 text-[#C58B32]" />
              Görsel Kaynağı (Gerçek Ürün / Medya Kütüphanesi)
            </label>
            <select
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
            >
              <option value="">Varsayılan Ürün Fotoğrafı ({pack.productName.slice(0, 30)})</option>
              {mediaItems.map((m) => (
                <option key={m.id} value={m.url}>
                  {m.name} ({m.tag || "medya"})
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={showLogo}
              onChange={(e) => setShowLogo(e.target.checked)}
              className="rounded accent-[#493326]"
            />
            PEKEFE Marka İmzasını Göster
          </label>

          <div className="flex items-center gap-2 pt-2">
            <button
              onClick={() => setRev((r) => r + 1)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#493326] text-[#F2EBDD] font-bold hover:bg-[#36241a] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Önizlemeyi Yenile
            </button>
            <a
              href={downloadUrl}
              download
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#C58B32] text-white font-bold hover:opacity-90"
            >
              <Download className="w-3.5 h-3.5" /> PNG
            </a>
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Canlı PNG Önizleme */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-[#292A28]/5 border border-slate-200 rounded-2xl p-4 min-h-[380px]">
          <img
            src={previewUrl}
            alt={selectedSpec.name}
            className="max-h-[520px] w-auto rounded-xl shadow-lg border border-black/10 object-contain"
          />
          {isCreamGrid7 && (
            <div className="mt-3 grid grid-cols-4 sm:grid-cols-7 gap-1.5 w-full max-w-[540px]">
              {[1, 2, 3, 4, 5, 6, 7].map((sNo) => {
                const thumbQs = new URLSearchParams(qs.toString());
                thumbQs.set("slide", String(sNo));
                const thumbUrl = `/api/social-media/visual?${thumbQs.toString()}`;
                return (
                  <button
                    key={sNo}
                    type="button"
                    onClick={() => setActiveSlideCream7(sNo)}
                    className={`rounded-lg overflow-hidden border transition cursor-pointer ${
                      activeSlideCream7 === sNo
                        ? "border-[#18181B] ring-2 ring-[#D96B27]"
                        : "border-slate-300 opacity-75 hover:opacity-100"
                    }`}
                    title={PEKEFE_CREAM_GRID_7_LABELS[sNo - 1]}
                  >
                    <img src={thumbUrl} alt={`Krem Izgara Slayt ${sNo}`} className="w-full aspect-4/5 object-cover" />
                  </button>
                );
              })}
            </div>
          )}
          {isIllustrated3 && (
            <div className="mt-3 grid grid-cols-3 gap-2 w-full max-w-[420px]">
              {[1, 2, 3].map((sNo) => {
                const thumbQs = new URLSearchParams(qs.toString());
                thumbQs.set("slide", String(sNo));
                const thumbUrl = `/api/social-media/visual?${thumbQs.toString()}`;
                return (
                  <button
                    key={sNo}
                    type="button"
                    onClick={() => setActiveSlide3(sNo)}
                    className={`rounded-lg overflow-hidden border transition cursor-pointer ${
                      activeSlide3 === sNo
                        ? "border-[#493326] ring-2 ring-[#C58B32]"
                        : "border-slate-300 opacity-75 hover:opacity-100"
                    }`}
                    title={PEKEFE_ILLUSTRATED_3_STAGE_LABELS[sNo - 1]}
                  >
                    <img src={thumbUrl} alt={`İllüstrasyon Sahne ${sNo}`} className="w-full aspect-4/5 object-cover" />
                  </button>
                );
              })}
            </div>
          )}
          {isGrid7 && (
            <div className="mt-3 grid grid-cols-4 sm:grid-cols-7 gap-1.5 w-full max-w-[540px]">
              {[1, 2, 3, 4, 5, 6, 7].map((sNo) => {
                const thumbQs = new URLSearchParams(qs.toString());
                thumbQs.set("slide", String(sNo));
                const thumbUrl = `/api/social-media/visual?${thumbQs.toString()}`;
                return (
                  <button
                    key={sNo}
                    type="button"
                    onClick={() => setActiveSlide7(sNo)}
                    className={`rounded-lg overflow-hidden border transition cursor-pointer ${
                      activeSlide7 === sNo
                        ? "border-[#292A28] ring-2 ring-[#C58B32]"
                        : "border-slate-300 opacity-75 hover:opacity-100"
                    }`}
                    title={PEKEFE_GRID_7_SLIDE_LABELS[sNo - 1]}
                  >
                    <img src={thumbUrl} alt={`Grid Slayt ${sNo}`} className="w-full aspect-4/5 object-cover" />
                  </button>
                );
              })}
            </div>
          )}
          {isEditorial8 && (
            <div className="mt-3 grid grid-cols-4 sm:grid-cols-8 gap-1.5 w-full max-w-[540px]">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sNo) => {
                const thumbQs = new URLSearchParams(qs.toString());
                thumbQs.set("slide", String(sNo));
                const thumbUrl = `/api/social-media/visual?${thumbQs.toString()}`;
                return (
                  <button
                    key={sNo}
                    type="button"
                    onClick={() => setActiveSlide8(sNo)}
                    className={`rounded-lg overflow-hidden border transition cursor-pointer ${
                      activeSlide8 === sNo
                        ? "border-[#493326] ring-2 ring-[#C58B32]"
                        : "border-slate-300 opacity-75 hover:opacity-100"
                    }`}
                    title={PEKEFE_CAROUSEL_8_SLIDE_LABELS[sNo - 1]}
                  >
                    <img src={thumbUrl} alt={`Slayt ${sNo}`} className="w-full aspect-4/5 object-cover" />
                  </button>
                );
              })}
            </div>
          )}
          <p className="text-[11px] text-slate-500 mt-3">
            Tema: <strong>{PEKEFE_BRAND_THEMES[themeIndex]?.label}</strong> · Şablon: <strong>{selectedSpec.turkishName}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
