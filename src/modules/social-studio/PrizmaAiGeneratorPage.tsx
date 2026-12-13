"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, Loader2, Maximize2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import SocialVisualTemplatesStudio from "@/components/admin/SocialVisualTemplatesStudio";
import { PrizmaPageId } from "./types";

interface PrizmaAiGeneratorPageProps {
  products: any[];
  activePack: any;
  selectedProductId: string;
  onSelectProductId: (id: string) => void;
  onGenerateTextPack: (productId: string, customBrief: string) => Promise<void>;
  generatingText: boolean;
  onRefreshData: () => Promise<void>;
  onNavigatePage: (page: PrizmaPageId) => void;
}

type GenMode = "both" | "text" | "image";
type TargetChannel = "Instagram" | "X" | "Facebook" | "YouTube";
type VisualStyleId = "rustic-table" | "ispir-sunlight" | "minimal-cream" | "marble-studio" | "golden-cinematic";
type AspectFormatId = "wa-card" | "ig-post" | "fb-post" | "ig-story";
type VisualCompositionMode = "branded" | "scene-only";
type GoogleAiEngine = "auto" | "google" | "flux";

const STYLE_OPTIONS: Array<{ id: VisualStyleId; label: string }> = [
  { id: "rustic-table", label: "Anadolu Sofra" },
  { id: "ispir-sunlight", label: "İspir Gün Işığı" },
  { id: "minimal-cream", label: "Keten Bez Düz Çekim" },
  { id: "marble-studio", label: "Traverten Podyum" },
  { id: "golden-cinematic", label: "Altın Saat Belgeseli" },
];

const RATIO_OPTIONS: Array<{ id: AspectFormatId; label: string }> = [
  { id: "wa-card", label: "1:1" },
  { id: "ig-post", label: "4:5" },
  { id: "fb-post", label: "16:9" },
  { id: "ig-story", label: "9:16" },
];

export default function PrizmaAiGeneratorPage({
  products,
  activePack,
  selectedProductId,
  onSelectProductId,
  onGenerateTextPack,
  generatingText,
  onRefreshData,
  onNavigatePage,
}: PrizmaAiGeneratorPageProps) {
  const [mode, setMode] = useState<GenMode>("both");
  const [channel, setChannel] = useState<TargetChannel>("Instagram");
  const [prompt, setPrompt] = useState(
    "İspir dağ güneşinde keten bez üzerinde kurutulmuş hakiki yaprak dut pestili ve geleneksel gün pekmezi. Doğal sofra ışığında katkısız üretimi vurgula."
  );
  const [style, setStyle] = useState<VisualStyleId>("ispir-sunlight");
  const [format, setFormat] = useState<AspectFormatId>("ig-post");
  const [visualMode, setVisualMode] = useState<VisualCompositionMode>("branded");
  const [engine, setEngine] = useState<GoogleAiEngine>("google");
  const [generatingVisual, setGeneratingVisual] = useState(false);
  const [selectedVisualKey, setSelectedVisualKey] = useState<string>("card-ig-post");
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const variations = useMemo(() => {
    if (!activePack) return [];
    if (channel === "Instagram") {
      return [
        {
          id: "var-1",
          tag: "Açı 1 • Hasat, Kanca & Kaydetme Metni",
          accent: "text-[#973311]",
          copy: [activePack.instagram?.post?.caption, ...(activePack.instagram?.post?.hashtags || [])].filter(Boolean).join("\n\n"),
        },
        {
          id: "var-2",
          tag: "Açı 2 • Reels 0–25 Sn Senaryo",
          accent: "text-[#005C7A]",
          copy: [
            activePack.instagram?.reels?.hook0_3s ? `0–3 Sn Kanca: ${activePack.instagram.reels.hook0_3s}` : "",
            activePack.instagram?.reels?.body3_15s ? `3–15 Sn: ${activePack.instagram.reels.body3_15s}` : "",
            activePack.instagram?.reels?.cta15_25s ? `15–25 Sn CTA: ${activePack.instagram.reels.cta15_25s}` : "",
          ]
            .filter(Boolean)
            .join("\n\n") || activePack.facebook?.postText || "",
        },
      ];
    }
    if (channel === "X") {
      const thread: string[] = Array.isArray(activePack.extendedPlatforms?.x?.thread)
        ? activePack.extendedPlatforms.x.thread
        : [];
      return [
        {
          id: "var-1",
          tag: "Açı 1 • Algoritma Dostu Açılış (Linksiz ≤ 280 krk)",
          accent: "text-[#973311]",
          copy: activePack.extendedPlatforms?.x?.singlePost || thread[0] || "",
        },
        {
          id: "var-2",
          tag: "Açı 2 • Tam Thread Akışı",
          accent: "text-[#005C7A]",
          copy: thread.join("\n\n") || activePack.facebook?.postText || "",
        },
      ];
    }
    if (channel === "Facebook") {
      return [
        {
          id: "var-1",
          tag: "Açı 1 • Topluluk & Sofra Hikâyesi",
          accent: "text-[#973311]",
          copy: activePack.facebook?.postText || "",
        },
        {
          id: "var-2",
          tag: "Açı 2 • Kanca + Yorum Tetikleyici Soru",
          accent: "text-[#005C7A]",
          copy: [activePack.facebook?.hook, activePack.facebook?.questionForEngagement]
            .filter(Boolean)
            .join("\n\n"),
        },
      ];
    }
    return [
      {
        id: "var-1",
        tag: "Açı 1 • Shorts Arama Başlığı & Senaryo",
        accent: "text-[#973311]",
        copy: `${activePack.youtube?.shortsTitle || ""}\n\n${activePack.youtube?.script0_30s || ""}`.trim(),
      },
      {
        id: "var-2",
        tag: "Açı 2 • SEO Açıklama & Zaman Damgaları",
        accent: "text-[#005C7A]",
        copy: [activePack.youtube?.timestamps, activePack.youtube?.seoDescription]
          .filter(Boolean)
          .join("\n\n"),
      },
    ];
  }, [activePack, channel]);

  const visualCards = useMemo(() => {
    const items: Array<{ key: string; title: string; ratio: string; url: string; downloadName: string }> = [];
    if (activePack) {
      const aiList = Array.isArray(activePack.aiGeneratedVisuals) ? activePack.aiGeneratedVisuals : [];
      aiList.slice(0, 4).forEach((v: any, idx: number) => {
        items.push({
          key: `ai-${v.id || idx}`,
          title: `${v.provider === "google-gemini" ? "Gemini 2.5 Image" : v.provider === "google-imagen" ? "Imagen 3/4" : "FLUX"} · ${v.style || "Prizma"}`,
          ratio: v.format || "4:5",
          url: v.url,
          downloadName: `pekefe-ai-${idx + 1}.png`,
        });
      });
      items.push(
        {
          key: "card-ig-post",
          title: `${activePack.productName} • IG Post`,
          ratio: "4:5",
          url: `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=ig-post&v=0`,
          downloadName: `pekefe-ig-post.png`,
        },
        {
          key: "card-checklist-reel",
          title: `${activePack.productName} • 7 Noktalı Bilgi Kartı`,
          ratio: "4:5",
          url: `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&template=checklist-reel-card&v=0`,
          downloadName: `pekefe-7-nokta-bilgi-karti.png`,
        },
        {
          key: "card-ig-story",
          title: `${activePack.productName} • Story / Shorts`,
          ratio: "9:16",
          url: `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=yt-shorts&v=0`,
          downloadName: `pekefe-story.png`,
        },
        {
          key: "card-fb-post",
          title: `${activePack.productName} • Sosyal Kapak`,
          ratio: "16:9",
          url: `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=fb-post&v=0`,
          downloadName: `pekefe-fb-post.png`,
        },
        {
          key: "card-wa-card",
          title: `${activePack.productName} • Kare Sunum`,
          ratio: "1:1",
          url: `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=wa-card&v=0`,
          downloadName: `pekefe-wa-card.png`,
        }
      );
    }
    return items.slice(0, 8);
  }, [activePack]);

  const handleGenerate = async () => {
    const targetProdId = selectedProductId || activePack?.productId;
    if (!targetProdId) {
      toast.error("Önce bir PEKEFE ürünü seçin.");
      return;
    }

    if (mode === "both" || mode === "text") {
      await onGenerateTextPack(targetProdId, prompt);
    }

    if ((mode === "both" || mode === "image") && activePack?.id) {
      setGeneratingVisual(true);
      try {
        const res = await fetch("/api/social-media/ai-visual", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            packId: activePack.id,
            format,
            style,
            mode: visualMode,
            engine,
            customPrompt: prompt,
          }),
        });
        const json = await res.json();
        if (res.ok && json.visual) {
          toast.success(
            `Google AI / Stüdyo görseli (${json.visual.provider}) üretildi!`
          );
          await onRefreshData();
          setSelectedVisualKey(`ai-${json.visual.id}`);
        } else {
          toast.error(json.error || "Görsel üretimi şu an yanıt vermedi.");
        }
      } catch {
        toast.error("AI görsel servisine bağlanılamadı.");
      } finally {
        setGeneratingVisual(false);
      }
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text || "");
    setCopiedId(id);
    toast.success("Metin varyasyonu kopyalandı!");
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  const busy = generatingText || generatingVisual;

  return (
    <div className="space-y-8">
      {/* Fullscreen Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-[#241916]/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="bg-[#FFF8F6] rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#DEC0B8]"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="px-5 py-3.5 border-b border-[#DEC0B8]/50 flex items-center justify-between gap-3 bg-white">
              <span className="text-sm font-bold text-[#241916]">{lightbox.title}</span>
              <div className="flex items-center gap-2">
                <a
                  href={lightbox.url}
                  download
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#973311] text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> PNG İndir
                </a>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="p-1.5 rounded-full bg-[#FFF1ED] text-[#241916] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>
            <div className="p-4 sm:p-6 overflow-auto flex items-center justify-center bg-[#2C221E]/5">
              <img
                src={lightbox.url}
                alt={lightbox.title}
                className="max-h-[75vh] w-auto object-contain rounded-xl shadow-md"
              />
            </div>
          </div>
        </div>
      )}

      <section aria-labelledby="ai-heading" className="max-w-3xl space-y-2">
        <h1 id="ai-heading" className="text-3xl sm:text-[40px] font-bold text-[#241916] leading-tight">
          Yapay zekâ ile metin ve görsel üretimi
        </h1>
        <p className="text-sm sm:text-base text-[#57423C] leading-relaxed max-w-prose">
          Google Gemini 2.5 Pro + Flash, Gemini 2.5 Flash Image ve Imagen 3/4 motorlarıyla marka
          anayasasına uyumlu metin varyasyonları ile özgün ürün görsellerini aynı anda üretin.
        </p>
      </section>

      {/* Two-Column Workbench */}
      <section aria-label="Üretim çalışma alanı" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 5 Cols */}
        <div className="lg:col-span-5 prizma-card p-5 sm:p-6 space-y-5">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#241916]">Üretim Modu</span>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/50">
              {(
                [
                  { id: "both", label: "Metin + Görsel" },
                  { id: "text", label: "Sadece Metin" },
                  { id: "image", label: "Sadece Görsel" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                    mode === m.id ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C] hover:text-[#241916]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#241916]">PEKEFE Katalog Ürünü</span>
            <select
              value={selectedProductId}
              onChange={(e) => onSelectProductId(e.target.value)}
              className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs font-semibold text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-[#241916]">Hedef Kanal</span>
            <div className="flex flex-wrap gap-1.5">
              {(["Instagram", "X", "Facebook", "YouTube"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChannel(c)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    channel === c
                      ? "bg-[#973311] text-white"
                      : "bg-[#FFF1ED] text-[#57423C] hover:text-[#241916]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#241916]">Yaratıcı Yönerge (Prompt)</span>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] p-3.5 text-xs sm:text-sm text-[#241916] leading-relaxed focus:bg-white focus:border-[#973311] focus:outline-none"
            />
          </label>

          {/* Google AI Engine & Branded Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#241916]">Google AI Motoru</span>
              <select
                value={engine}
                onChange={(e) => setEngine(e.target.value as GoogleAiEngine)}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 text-xs font-semibold text-[#241916] focus:border-[#973311] focus:outline-none"
              >
                <option value="google">Google Gemini 2.5 Image / Imagen 3</option>
                <option value="auto">Otomatik (Google → FLUX.1)</option>
                <option value="flux">FLUX.1 Hızlı Yedek</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#241916]">Görsel Kompozisyon</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#FFF1ED]">
                <button
                  type="button"
                  onClick={() => setVisualMode("branded")}
                  className={`py-1.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                    visualMode === "branded" ? "bg-white text-[#973311] shadow-xs" : "text-[#57423C]"
                  }`}
                >
                  Logolu Afiş
                </button>
                <button
                  type="button"
                  onClick={() => setVisualMode("scene-only")}
                  className={`py-1.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                    visualMode === "scene-only" ? "bg-white text-[#973311] shadow-xs" : "text-[#57423C]"
                  }`}
                >
                  Saf Fotoğraf
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#241916]">Görsel Estetik</span>
              <div className="flex flex-wrap gap-1.5">
                {STYLE_OPTIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStyle(s.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      style === s.id
                        ? "bg-[#973311] text-white"
                        : "bg-[#FFF1ED] text-[#57423C] hover:text-[#241916]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#241916]">En-Boy Oranı</span>
              <div className="grid grid-cols-4 gap-1.5">
                {RATIO_OPTIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setFormat(r.id)}
                    className={`py-2 rounded-full font-mono text-xs font-medium transition cursor-pointer ${
                      format === r.id
                        ? "bg-[#973311] text-white"
                        : "bg-[#FFF1ED] text-[#57423C] hover:text-[#241916]"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-sm font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{busy ? "Google AI Üretiyor..." : "Varyasyonları Üret"}</span>
          </button>
        </div>

        {/* Right 7 Cols */}
        <div className="lg:col-span-7 space-y-6">
          {mode !== "image" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#241916]">Üretilen Metin Seçenekleri</h2>
                <span className="text-xs font-semibold text-[#57423C]">
                  {channel} için tam görünür varyasyonlar
                </span>
              </div>

              {variations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {variations.map((v, idx) => (
                    <article key={v.id} className="prizma-card p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-semibold ${v.accent}`}>{v.tag}</span>
                          <span className="font-mono text-xs tabular-nums text-[#57423C]">
                            {v.copy.length} krk
                          </span>
                        </div>
                        <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line">
                          {v.copy || "Bu kanal için taslak henüz üretilmedi."}
                        </p>
                      </div>

                      <footer className="pt-3 border-t border-[#DEC0B8]/40 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(v.id, v.copy)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold cursor-pointer"
                        >
                          {copiedId === v.id ? (
                            <Check className="w-3.5 h-3.5 text-[#166534]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copiedId === v.id ? "Kopyalandı" : "Kopyala"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigatePage("studio")}
                          className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                            idx === 0
                              ? "bg-[#973311] text-white hover:bg-[#B84A27]"
                              : "bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4]"
                          }`}
                        >
                          Stüdyoya Aktar
                        </button>
                      </footer>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="prizma-card p-8 text-center text-xs text-[#57423C]">
                  Soldan bir ürün seçip &ldquo;Varyasyonları Üret&rdquo; butonuna tıklayın.
                </div>
              )}
            </div>
          )}

          {mode !== "text" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#241916]">Üretilen Görsel Varyasyonları (Tam Görünüm)</h2>
                <span className="text-xs font-semibold text-[#57423C]">Kırpılmadan tam ölçek önizleme</span>
              </div>

              {visualCards.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {visualCards.map((vc) => {
                    const selected = selectedVisualKey === vc.key;
                    return (
                      <div
                        key={vc.key}
                        onClick={() => setSelectedVisualKey(vc.key)}
                        className={`prizma-card p-3 flex flex-col gap-2.5 cursor-pointer transition ${
                          selected ? "ring-2 ring-[#973311]" : "hover:bg-[#FFF1ED]/50"
                        }`}
                      >
                        <div className="relative rounded-xl overflow-hidden bg-[#2C221E]/5 flex items-center justify-center p-2">
                          <img
                            src={vc.url}
                            alt={vc.title}
                            className="max-h-72 w-auto object-contain rounded-lg"
                          />
                          {selected && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#973311] text-white text-[11px] font-semibold">
                              Seçili
                            </span>
                          )}
                          <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setLightbox({ url: vc.url, title: vc.title });
                              }}
                              className="p-2 rounded-full bg-[#2C221E]/85 text-white hover:bg-[#973311] cursor-pointer"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href={vc.url}
                              download={vc.downloadName}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#2C221E]/85 text-white text-[11px] font-semibold hover:bg-[#973311]"
                            >
                              <Download className="w-3 h-3" /> PNG
                            </a>
                          </div>
                        </div>
                        <div className="px-1 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#241916] truncate">{vc.title}</span>
                          <span className="font-mono text-xs text-[#57423C] shrink-0">{vc.ratio}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="prizma-card p-8 text-center text-xs text-[#57423C]">
                  Görsel varyasyonları için önce ürün paketi oluşturun.
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {mode !== "text" && activePack && (
        <section className="pt-2">
          <SocialVisualTemplatesStudio pack={activePack} />
        </section>
      )}
    </div>
  );
}
