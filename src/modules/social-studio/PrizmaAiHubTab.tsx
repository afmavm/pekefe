"use client";

import { useState } from "react";
import { Check, CheckCircle2, Copy, Cpu, Download, Layers, Sparkles } from "lucide-react";
import { toast } from "sonner";

interface PrizmaAiHubTabProps {
  aiCapabilities?: any;
  brandBrain?: any;
}

const DEFAULT_FORBIDDEN = "ucuz, şok indirim, yapay aroma, fabrikasyon, glikoz, odun ateşi, bakır kazan";
const DEFAULT_IG_TAGS = "#Pekefe #İspirDutPekmezi #GüneşteYoğunlaşan #KatkısızLezzet";
const DEFAULT_YT_TAGS = "ispir dut pekmezi, gün pekmezi, yaprak dut pestili, cevizli köme, horis";

export default function PrizmaAiHubTab({ aiCapabilities, brandBrain }: PrizmaAiHubTabProps) {
  const [addressing, setAddressing] = useState<"Siz" | "Sen">("Siz");
  const [voice, setVoice] = useState<"Doğal & Zanaatkâr" | "Şeffaf Üretim">("Doğal & Zanaatkâr");
  const [forbidden, setForbidden] = useState(DEFAULT_FORBIDDEN);
  const [igTags, setIgTags] = useState(DEFAULT_IG_TAGS);
  const [ytTags, setYtTags] = useState(DEFAULT_YT_TAGS);
  const [campaignSeason, setCampaignSeason] = useState("Yeni Hasat Sezonu");
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const systemPrompt = `Sen PEKEFE (pekefe.com) için çalışan kıdemli bir sosyal medya içerik direktörüsün.
Hitap: ${addressing} · Ton: ${voice} · Dönem: ${campaignSeason}.
Marka İlkeleri: Erzurum İspir'de keten hasavan hasadı, %0 ilave şeker, yüksek ateşte yakılmadan güneşte yoğunlaştırma.
Horis (İspir Peynir Helvası) ve İspir Kuru Kaymak iki ayrı üründür; Coğrafi İşaret yalnızca tescilli İspir Şeker Fasulyesi için kullanılır.
Yasaklı İfadeler: ${forbidden}.
Instagram Etiketleri: ${igTags}
YouTube Anahtar Kelimeleri: ${ytTags}`;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(systemPrompt);
    setCopiedPrompt(true);
    toast.success("PEKEFE sistem yönergesi kopyalandı!");
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const handleExportProjectKit = () => {
    const kit = {
      exportedAt: new Date().toISOString(),
      brandName: brandBrain?.identity?.name || "PEKEFE İspir Yöresel Ürünler",
      domain: "pekefe.com",
      campaignSeason,
      addressing,
      tone: voice,
      forbiddenWords: forbidden.split(",").map((s) => s.trim()).filter(Boolean),
      hashtags: {
        instagramFacebook: igTags,
        youtubeShorts: ytTags,
      },
      aiRouting: {
        strategy: "Gemini 2.5 Pro",
        fastCopy: aiCapabilities?.textModel || "Gemini 2.5 Flash",
        visuals: aiCapabilities?.imageEngines || ["Google Gemini / Imagen", "FLUX.1 AI"],
      },
      systemPrompt,
    };

    const blob = new Blob([JSON.stringify(kit, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pekefe-prizma-marka-ve-ai-kiti.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Marka ve AI yapılandırma kiti indirildi!");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#973311]">
            <Cpu className="w-4 h-4" />
            Yapay Zeka Asistanları &amp; Prizma Şablon Merkezi
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#241916] tracking-tight">
            Model yönlendirmesi ve marka sesi ayarları
          </h2>
          <p className="text-xs sm:text-sm text-[#57423C]">
            PEKEFE stüdyosunda kullanılan yapay zeka modellerini, kaçınılan kelimeleri ve sezonluk kampanya şablonlarını tek yerden yönetin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#166534]/10 text-[#166534] text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {aiCapabilities?.hasGeminiKey ? "Canlı Gemini API Bağlı" : "Akıllı Şablon Modu"}
          </span>
          <button
            type="button"
            onClick={handleExportProjectKit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Marka &amp; AI Kiti İndir
          </button>
        </div>
      </div>

      {/* 1. AI Model Routing Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {[
          {
            badge: "Strateji & Uzun Metin",
            badgeCls: "bg-[#973311]/10 text-[#973311]",
            model: "Gemini 2.5 Pro",
            title: "Marka Sesi ve Kampanya Mimarisi",
            desc: "pekefe.com ürün sayfalarını okuyarak İlhan Efe mirası, hasavan hasadı ve %0 ilave şeker ilkelerine sadık çok kanallı hikâye kurgusu üretir.",
            status: "Sistem Yönergesi Aktif",
          },
          {
            badge: "Hızlı Taslak",
            badgeCls: "bg-[#FFF1ED] text-[#241916]",
            model: aiCapabilities?.textModel || "Gemini 2.5 Flash",
            title: "10 Platform Anlık Varyasyon",
            desc: "Instagram Carousel, X (280 karakter), Facebook, YouTube Shorts ve WhatsApp kancalarını format sınırlarına göre saniyeler içinde uyarlar.",
            status: "Bağlı · Düşük Gecikme",
          },
          {
            badge: "Görsel Stüdyo",
            badgeCls: "bg-[#FFF1ED] text-[#005C7A]",
            model: "Imagen 3 / FLUX.1",
            title: "PEKEFE Editöryal Ürün Görselleri",
            desc: "Açık kehribar dut pekmezi, keten bez sergi ve İspir yayla ışığı referanslarıyla 1:1, 4:5 ve 9:16 oranlarında özgün görseller oluşturur.",
            status: "9 PNG Şablon + AI Sahne",
          },
        ].map((card) => (
          <article key={card.title} className="prizma-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <header className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${card.badgeCls}`}>
                  {card.badge}
                </span>
                <span className="font-mono text-[11px] text-[#57423C] truncate">{card.model}</span>
              </header>
              <h3 className="text-base font-bold text-[#241916]">{card.title}</h3>
              <p className="text-xs text-[#57423C] leading-relaxed">{card.desc}</p>
            </div>
            <footer className="pt-3 border-t border-[#DEC0B8]/40 text-[11px] font-semibold text-[#166534]">
              {card.status}
            </footer>
          </article>
        ))}
      </div>

      {/* 2. Brand Voice & Prompt Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 prizma-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
            <div>
              <h3 className="text-base font-bold text-[#241916]">Marka Sesi &amp; Kurallar Düzenleyici</h3>
              <p className="text-xs text-[#57423C]">
                Sezonluk kampanyalar için hitap, kaçınılan kelimeler ve hashtag setlerini özelleştirin.
              </p>
            </div>
            <Layers className="w-4 h-4 text-[#973311]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#241916]">Hedef Kitle Hitabı</span>
              <div className="flex items-center gap-2">
                {(["Siz", "Sen"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAddressing(opt)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      addressing === opt
                        ? "bg-[#973311] text-white"
                        : "bg-[#FFF1ED] text-[#57423C] hover:text-[#241916]"
                    }`}
                  >
                    {opt === "Siz" ? "Güven Veren (Siz)" : "Samimi (Sen)"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#241916]">Varsayılan Yazım Tonu</span>
              <div className="flex flex-wrap items-center gap-2">
                {(["Doğal & Zanaatkâr", "Şeffaf Üretim"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setVoice(opt)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      voice === opt
                        ? "bg-[#973311] text-white"
                        : "bg-[#FFF1ED] text-[#57423C] hover:text-[#241916]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#241916]">Sezonluk Kampanya Teması</span>
            <input
              type="text"
              value={campaignSeason}
              onChange={(e) => setCampaignSeason(e.target.value)}
              className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2 text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#241916]">Kaçınılan İfadeler (Marka Anayasası)</span>
            <input
              type="text"
              value={forbidden}
              onChange={(e) => setForbidden(e.target.value)}
              className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2 text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#241916]">Instagram &amp; Facebook Etiketleri</span>
              <input
                type="text"
                value={igTags}
                onChange={(e) => setIgTags(e.target.value)}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 font-mono text-[11px] text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#241916]">YouTube Anahtar Kelimeleri</span>
              <input
                type="text"
                value={ytTags}
                onChange={(e) => setYtTags(e.target.value)}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 font-mono text-[11px] text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Live System Prompt Preview */}
        <aside className="lg:col-span-5 prizma-card p-5 sm:p-6 space-y-4">
          <header className="pb-3 border-b border-[#DEC0B8]/40 flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold text-[#973311]">Canlı Sistem Yönergesi</span>
              <h3 className="text-base font-bold text-[#241916]">PEKEFE AI Prompt Özeti</h3>
            </div>
            <Sparkles className="w-4 h-4 text-[#973311]" />
          </header>

          <pre className="rounded-xl bg-[#FFF1ED] p-3.5 text-[11px] font-mono text-[#241916] whitespace-pre-wrap leading-relaxed border border-[#DEC0B8]/40">
            {systemPrompt}
          </pre>

          <button
            type="button"
            onClick={handleCopyPrompt}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold transition cursor-pointer"
          >
            {copiedPrompt ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiedPrompt ? "Sistem Yönergesi Kopyalandı" : "Sistem Yönergesini Kopyala"}
          </button>
        </aside>
      </div>
    </div>
  );
}
