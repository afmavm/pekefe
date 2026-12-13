"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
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
type VisualStyleId = "rustic-table" | "ispir-sunlight" | "minimal-cream";
type AspectFormatId = "wa-card" | "ig-post" | "fb-post" | "ig-story";

const STYLE_OPTIONS: Array<{ id: VisualStyleId; label: string }> = [
  { id: "rustic-table", label: "Anadolu Sofra" },
  { id: "ispir-sunlight", label: "Hasat Belgeseli" },
  { id: "minimal-cream", label: "Keten Bez Düz Çekim" },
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
  const [style, setStyle] = useState<VisualStyleId>("rustic-table");
  const [format, setFormat] = useState<AspectFormatId>("ig-post");
  const [generatingVisual, setGeneratingVisual] = useState(false);
  const [selectedVisualKey, setSelectedVisualKey] = useState<string>("card-ig-post");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const variations = useMemo(() => {
    if (!activePack) return [];
    if (channel === "Instagram") {
      return [
        {
          id: "var-1",
          tag: "Açı 1 • Hasat & Zanaat",
          accent: "text-[#973311]",
          copy: activePack.instagram?.post?.caption || "",
        },
        {
          id: "var-2",
          tag: "Açı 2 • Şeffaf Üretim & Reels",
          accent: "text-[#005C7A]",
          copy:
            activePack.instagram?.reels?.script ||
            activePack.facebook?.postText ||
            activePack.whatsapp?.broadcastText ||
            "",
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
          tag: "Açı 1 • Tek Gönderi (≤ 280 krk)",
          accent: "text-[#973311]",
          copy: activePack.extendedPlatforms?.x?.singlePost || thread[0] || "",
        },
        {
          id: "var-2",
          tag: "Açı 2 • Hikâye Flood Parçası",
          accent: "text-[#005C7A]",
          copy: thread.slice(0, 2).join("\n\n") || activePack.facebook?.postText || "",
        },
      ];
    }
    if (channel === "Facebook") {
      return [
        {
          id: "var-1",
          tag: "Açı 1 • Topluluk & Sofra",
          accent: "text-[#973311]",
          copy: activePack.facebook?.postText || "",
        },
        {
          id: "var-2",
          tag: "Açı 2 • Etkileşim Sorusu & CTA",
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
        tag: "Açı 1 • Shorts Kanca & Senaryo",
        accent: "text-[#973311]",
        copy: `${activePack.youtube?.shortsTitle || ""}\n\n${activePack.youtube?.script0_30s || ""}`.trim(),
      },
      {
        id: "var-2",
        tag: "Açı 2 • Video Açıklaması & Akış",
        accent: "text-[#005C7A]",
        copy: activePack.youtube?.description || activePack.youtube?.timestamps || "",
      },
    ];
  }, [activePack, channel]);

  const visualCards = useMemo(() => {
    const items: Array<{ key: string; title: string; ratio: string; url: string; downloadName: string }> = [];
    if (activePack) {
      const aiList = Array.isArray(activePack.aiGeneratedVisuals) ? activePack.aiGeneratedVisuals : [];
      aiList.slice(0, 2).forEach((v: any, idx: number) => {
        items.push({
          key: `ai-${v.id || idx}`,
          title: `AI Sahne · ${v.style || "Prizma"}`,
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
          key: "card-ig-story",
          title: `${activePack.productName} • Story / Shorts`,
          ratio: "9:16",
          url: `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=yt-shorts&v=0`,
          downloadName: `pekefe-story.png`,
        },
        {
          key: "card-fb-post",
          title: `${activePack.productName} • Sosyal Kare / Kapak`,
          ratio: "16:9",
          url: `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=fb-post&v=0`,
          downloadName: `pekefe-fb-post.png`,
        },
        {
          key: "card-wa-card",
          title: `${activePack.productName} • Katalog Kartı`,
          ratio: "1:1",
          url: `/api/social-media/visual?packId=${encodeURIComponent(activePack.id)}&format=wa-card&v=0`,
          downloadName: `pekefe-wa-card.png`,
        }
      );
    }
    return items.slice(0, 4);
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
            mode: "composite",
            customPrompt: prompt,
          }),
        });
        const json = await res.json();
        if (res.ok && json.visual) {
          toast.success("Özgün PEKEFE ürün görseli üretildi!");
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
      <section aria-labelledby="ai-heading" className="max-w-3xl space-y-2">
        <h1 id="ai-heading" className="text-3xl sm:text-[40px] font-bold text-[#241916] leading-tight">
          Yapay zekâ ile metin ve görsel üretimi
        </h1>
        <p className="text-sm sm:text-base text-[#57423C] leading-relaxed max-w-prose">
          PEKEFE İspir ürünleri için marka tonunuza uygun metin varyasyonları ile özgün sofra ve
          hasat görsellerini aynı anda üretin.
        </p>
      </section>

      {/* Two-Column Workbench (5 / 7 split matching Stitch) */}
      <section aria-label="Üretim çalışma alanı" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Prompt & Parameters (5 cols) */}
        <div className="lg:col-span-5 prizma-card p-5 sm:p-6 space-y-5">
          {/* Mode Tabs */}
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

          {/* Product Picker */}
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

          {/* Target Channel Pills */}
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

          {/* Creative Prompt */}
          <label className="block space-y-1.5">
            <span className="block text-xs font-semibold text-[#241916]">Yaratıcı Yönerge (Prompt)</span>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] p-3.5 text-xs sm:text-sm text-[#241916] leading-relaxed focus:bg-white focus:border-[#973311] focus:outline-none"
            />
          </label>

          {/* Görsel Estetik & Oran */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#241916]">Görsel Estetik</span>
              <div className="flex flex-wrap gap-1.5">
                {STYLE_OPTIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStyle(s.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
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
            <span>{busy ? "Üretim Çalışıyor..." : "Varyasyonları Üret"}</span>
          </button>
        </div>

        {/* Right Column: Generated Outputs (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Generated Copy Variations */}
          {mode !== "image" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#241916]">Üretilen Metin Seçenekleri</h2>
                <span className="text-xs font-semibold text-[#57423C]">
                  {channel} için {variations.length} canlı varyasyon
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
                        <p className="text-xs sm:text-[13px] text-[#241916] leading-relaxed whitespace-pre-line line-clamp-7">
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
                  Soldan bir ürün seçip &ldquo;Varyasyonları Üret&rdquo; butonuna tıkladığınızda canlı metinler burada görünür.
                </div>
              )}
            </div>
          )}

          {/* Generated Visual Variations */}
          {mode !== "text" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#241916]">Üretilen Görsel Varyasyonları</h2>
                <span className="text-xs font-semibold text-[#57423C]">Seçmek veya indirmek için tıklayın</span>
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
                        <div className="relative rounded-xl overflow-hidden bg-[#FFF1ED]">
                          <img src={vc.url} alt={vc.title} className="w-full h-48 object-cover" />
                          {selected && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#973311] text-white text-[11px] font-semibold">
                              Seçili
                            </span>
                          )}
                          <a
                            href={vc.url}
                            download={vc.downloadName}
                            onClick={(e) => e.stopPropagation()}
                            title="PNG İndir"
                            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2C221E]/85 text-white text-[11px] font-semibold hover:bg-[#973311]"
                          >
                            <Download className="w-3 h-3" /> İndir
                          </a>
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
    </div>
  );
}
