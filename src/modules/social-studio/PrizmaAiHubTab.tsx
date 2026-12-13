"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  FileArchive,
  Layers,
  Loader2,
  Pencil,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface PrizmaAiHubTabProps {
  aiCapabilities?: any;
  brandBrain?: any;
  brandVoice?: any;
  onRefreshData?: () => Promise<void>;
}

const DEFAULT_FORBIDDEN = "ucuz, şok indirim, yapay aroma, fabrikasyon, glikoz, odun ateşi, bakır kazan";
const DEFAULT_IG_TAGS = "#Pekefe #İspirDutPekmezi #GüneşteYoğunlaşan #KatkısızLezzet";
const DEFAULT_YT_TAGS = "ispir dut pekmezi, gün pekmezi, yaprak dut pestili, cevizli köme, horis";

export default function PrizmaAiHubTab({
  aiCapabilities,
  brandBrain,
  brandVoice,
  onRefreshData,
}: PrizmaAiHubTabProps) {
  const [addressing, setAddressing] = useState<"Siz" | "Sen">(brandVoice?.addressing === "Sen" ? "Sen" : "Siz");
  const [voice, setVoice] = useState<"Doğal & Zanaatkâr" | "Şeffaf Üretim">(
    brandVoice?.voice === "Şeffaf Üretim" ? "Şeffaf Üretim" : "Doğal & Zanaatkâr"
  );
  const [forbidden, setForbidden] = useState(brandVoice?.forbidden || DEFAULT_FORBIDDEN);
  const [igTags, setIgTags] = useState(brandVoice?.igTags || DEFAULT_IG_TAGS);
  const [ytTags, setYtTags] = useState(brandVoice?.ytTags || DEFAULT_YT_TAGS);
  const [campaignSeason, setCampaignSeason] = useState(brandVoice?.campaignSeason || "Yeni Hasat Sezonu");
  const [savingVoice, setSavingVoice] = useState(false);

  const [editingDoc, setEditingDoc] = useState<{
    key: string;
    title: string;
    relativePath: string;
    content: string;
  } | null>(null);
  const [loadingDocKey, setLoadingDocKey] = useState<string | null>(null);
  const [savingDoc, setSavingDoc] = useState(false);

  useEffect(() => {
    if (!brandVoice) return;
    setAddressing(brandVoice.addressing === "Sen" ? "Sen" : "Siz");
    setVoice(brandVoice.voice === "Şeffaf Üretim" ? "Şeffaf Üretim" : "Doğal & Zanaatkâr");
    if (brandVoice.forbidden) setForbidden(brandVoice.forbidden);
    if (brandVoice.igTags) setIgTags(brandVoice.igTags);
    if (brandVoice.ytTags) setYtTags(brandVoice.ytTags);
    if (brandVoice.campaignSeason) setCampaignSeason(brandVoice.campaignSeason);
  }, [brandVoice]);

  const handleSaveBrandVoice = async () => {
    setSavingVoice(true);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save-brand-voice",
          brandVoice: { addressing, voice, campaignSeason, forbidden, igTags, ytTags },
        }),
      });
      if (res.ok) {
        toast.success("Marka sesi ayarları kalıcı olarak kaydedildi!");
        if (onRefreshData) await onRefreshData();
      } else {
        const j = await res.json().catch(() => ({}));
        toast.error(j.error || "Marka sesi kaydedilemedi.");
      }
    } catch {
      toast.error("Kaydetme sırasında bağlantı hatası oluştu.");
    } finally {
      setSavingVoice(false);
    }
  };

  const handleOpenDocEditor = async (key: string) => {
    setLoadingDocKey(key);
    try {
      const res = await fetch(`/api/admin/social-media/brand-docs?key=${encodeURIComponent(key)}`, {
        cache: "no-store",
      });
      const j = await res.json();
      if (res.ok && j.document) {
        setEditingDoc({
          key: j.document.key,
          title: j.document.title,
          relativePath: j.document.relativePath,
          content: j.document.content || "",
        });
      } else {
        toast.error(j.error || "Doküman yüklenemedi.");
      }
    } catch {
      toast.error("Doküman yüklenirken bağlantı hatası oluştu.");
    } finally {
      setLoadingDocKey(null);
    }
  };

  const handleSaveDoc = async () => {
    if (!editingDoc) return;
    setSavingDoc(true);
    try {
      const res = await fetch("/api/admin/social-media/brand-docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: editingDoc.key, content: editingDoc.content }),
      });
      const j = await res.json();
      if (res.ok) {
        toast.success(`${editingDoc.title} kaydedildi ve AI önbelleği güncellendi!`);
        setEditingDoc(null);
        if (onRefreshData) await onRefreshData();
      } else {
        toast.error(j.error || "Doküman kaydedilemedi.");
      }
    } catch {
      toast.error("Doküman kaydedilirken bağlantı hatası oluştu.");
    } finally {
      setSavingDoc(false);
    }
  };
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [blueprintTab, setBlueprintTab] = useState<"ramazan" | "hasat" | "yeni-marka">("ramazan");
  const [copiedBp, setCopiedBp] = useState(false);

  const BLUEPRINTS = {
    ramazan: {
      title: "Ramazan & Sahur Enerjisi Kampanya Paketi",
      prompt:
        "Prizma tasarım tokenlarını ve PEKEFE marka kurallarını kullanarak sahurda uzun süreli tokluk ve doğal enerji sunan İspir Dut Gün Pekmezi + Cevizli Köme ikilisi için 4 kanallı Ramazan kampanyası ve planlama takvimi oluştur.",
    },
    hasat: {
      title: "İspir Beyaz Dut Hasat Dönemi Lansmanı",
      prompt:
        "Keten hasavan bezine toprağa değmeden toplanan İspir beyaz dutlarının güneşte yoğunlaştırma sürecini anlatan, YouTube Shorts senaryosu ve Instagram Carousel serisi içeren yeni hasat kampanyasını üret.",
    },
    "yeni-marka": {
      title: "Yeni Ürün & Koleksiyon Kampanya Klonu",
      prompt:
        "Prizma stüdyo mimarisini (Çok Kanallı Stüdyo, AI Üretici, Takvim, Kampanya Seti, Analitik) koruyarak yeni PEKEFE ürün URL katalogunu ve Marka Anayasası yasaklı kelimelerini otomatik eşleyen kampanya akışı başlat.",
    },
  } as const;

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
      forbiddenWords: String(forbidden || "").split(",").map((s: string) => s.trim()).filter(Boolean),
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
          <a
            href="/api/admin/social-media/brand-bundle"
            download="pekefe-brand-brain-11-dosya.zip"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2C221E] hover:bg-[#3f312c] text-white text-xs font-semibold shadow-xs transition"
          >
            <FileArchive className="w-3.5 h-3.5 text-[#C58B32]" />
            11 Marka Dosyasını (.ZIP) İndir
          </a>
          <button
            type="button"
            onClick={handleExportProjectKit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Marka &amp; AI Kiti (.JSON)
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
            status: "17 PNG Şablon + AI Sahne",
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleSaveBrandVoice}
              disabled={savingVoice}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#2C221E] hover:bg-[#3f312c] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {savingVoice ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#C58B32]" />}
              {savingVoice ? "Kaydediliyor..." : "Marka Sesini Kaydet"}
            </button>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold transition cursor-pointer"
            >
              {copiedPrompt ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedPrompt ? "Yönerge Kopyalandı" : "Yönergeyi Kopyala"}
            </button>
          </div>
        </aside>
      </div>

      {/* 3. Stitch Blueprint Generator & Antigravity Integration Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <article className="lg:col-span-7 prizma-card p-5 sm:p-6 space-y-4">
          <header className="pb-3 border-b border-[#DEC0B8]/40">
            <h3 className="text-base font-bold text-[#241916]">Benzeri Proje ve Kampanya Üretici</h3>
            <p className="text-xs text-[#57423C]">
              Yeni bir dönem veya koleksiyon için Antigravity başlangıç istemini (prompt) hazırlayın
            </p>
          </header>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/40">
            {(
              [
                { id: "ramazan", label: "Ramazan Sofrası" },
                { id: "hasat", label: "İspir Hasat Dönemi" },
                { id: "yeni-marka", label: "Yeni Koleksiyon Klonu" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setBlueprintTab(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  blueprintTab === t.id
                    ? "bg-white text-[#241916] shadow-xs"
                    : "text-[#57423C] hover:text-[#241916]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-[#FFF1ED] p-4 space-y-2 border border-[#DEC0B8]/40">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#241916]">
                {BLUEPRINTS[blueprintTab].title}
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#973311]">
                Antigravity Prompt
              </span>
            </div>
            <p className="font-mono text-xs text-[#57423C] leading-relaxed">
              {BLUEPRINTS[blueprintTab].prompt}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#57423C]">
              Gemini 2.5 Pro + Imagen 3 ile doğrudan çalıştırılabilir
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(BLUEPRINTS[blueprintTab].prompt);
                setCopiedBp(true);
                toast.success("Üretim istemi kopyalandı!");
                setTimeout(() => setCopiedBp(false), 1600);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              {copiedBp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedBp ? "İstem Kopyalandı" : "Üretim İstemini Kopyala"}
            </button>
          </div>
        </article>

        <aside className="lg:col-span-5 prizma-card p-5 sm:p-6 space-y-4">
          <header className="pb-3 border-b border-[#DEC0B8]/40">
            <span className="text-[11px] font-semibold text-[#973311]">Antigravity İş Akışı</span>
            <h3 className="text-base font-bold text-[#241916] mt-0.5">
              Aktif Prizma Entegrasyon Durumu
            </h3>
          </header>

          <ol className="space-y-3 text-xs">
            {[
              {
                n: 1,
                title: "Prizma Tasarım Sistemi Bağlı",
                desc: "Terracotta Alabaster (#FFF8F6), Plus Jakarta Sans + Inter ve Soft Pill mimarisi aktif.",
              },
              {
                n: 2,
                title: "Canlı PEKEFE Kataloğu & Marka Anayasası",
                desc: "Sahte demo fiyat ve harici URL yok; tüm ürünler pekefe.com MySQL veritabanından beslenir.",
              },
              {
                n: 3,
                title: "AI Servisleri ve Meta Yayın API",
                desc: "İçerik Üretimi, AI Görsel Stüdyosu, Takvim Onayı ve Meta Analitik uçtan uca bağlıdır.",
              },
            ].map((s) => (
              <li key={s.n} className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#973311] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  {s.n}
                </span>
                <div>
                  <p className="font-semibold text-[#241916]">{s.title}</p>
                  <p className="text-[#57423C] leading-snug">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="rounded-xl bg-[#FFF1ED] px-4 py-3 flex items-center justify-between text-xs font-semibold">
            <span className="text-[#241916]">Aktif Ekran Kapsamı</span>
            <span className="font-mono text-[#973311] tabular-nums">7 Masaüstü • 7 Mobil</span>
          </div>
        </aside>
      </div>

      {/* 4. Taşınabilir 11 Brand Brain .MD Paketi */}
      {Array.isArray(brandBrain?.documents) && brandBrain.documents.length > 0 && (
        <section className="prizma-card p-5 sm:p-6 space-y-4">
          <header className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DEC0B8]/40">
            <div>
              <h3 className="text-base font-bold text-[#241916] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#973311]" />
                Taşınabilir Brand Brain Katmanı ({brandBrain.documents.length} Marka Dosyası · .md)
              </h3>
              <p className="text-xs text-[#57423C]">
                ChatGPT Projects, Claude Projects veya Google Gemini Gems&apos;e doğrudan yüklenebilir canlı hafıza dosyaları.
              </p>
            </div>
            <a
              href="/api/admin/social-media/brand-bundle"
              download="pekefe-brand-brain-11-dosya.zip"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF1ED] hover:bg-[#FFE4DC] text-[#241916] border border-[#DEC0B8] text-xs font-semibold transition"
            >
              <FileArchive className="w-3.5 h-3.5 text-[#973311]" />
              Tümünü Numaralı ZIP İndir
            </a>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {brandBrain.documents.map((doc: any, idx: number) => (
              <div
                key={doc.key}
                className="rounded-xl border border-[#DEC0B8]/60 bg-[#FFF8F6] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-[#973311]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      doc.exists
                        ? "bg-[#166534]/10 text-[#166534]"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {doc.exists ? "Aktif" : "Eksik"}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#241916] line-clamp-1">{doc.title}</p>
                <p className="text-[10px] font-mono text-[#57423C] truncate">{doc.relativePath}</p>
                <div className="flex items-center justify-between pt-1">
                  <p className="text-[11px] text-[#57423C]">
                    {Number(doc.charCount || 0).toLocaleString("tr-TR")} karakter
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenDocEditor(doc.key)}
                    disabled={loadingDocKey === doc.key}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#DEC0B8] hover:border-[#973311] text-[11px] font-semibold text-[#241916] cursor-pointer disabled:opacity-50"
                  >
                    {loadingDocKey === doc.key ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Pencil className="w-3 h-3 text-[#973311]" />
                    )}
                    Düzenle
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Markdown Brand Brain Modal Editor */}
      {editingDoc && (
        <div
          className="fixed inset-0 z-50 bg-[#241916]/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !savingDoc && setEditingDoc(null)}
        >
          <div
            className="bg-white border border-[#DEC0B8] rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-3 pb-3 border-b border-[#DEC0B8]/50">
              <div>
                <p className="text-[11px] font-mono font-semibold text-[#973311]">
                  {editingDoc.relativePath}
                </p>
                <h3 className="text-base sm:text-lg font-bold text-[#241916]">{editingDoc.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                disabled={savingDoc}
                className="p-1.5 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE4DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <textarea
              value={editingDoc.content}
              onChange={(e) => setEditingDoc({ ...editingDoc, content: e.target.value })}
              rows={16}
              className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] p-3.5 font-mono text-xs text-[#241916] leading-relaxed focus:bg-white focus:border-[#973311] focus:outline-none"
            />

            <footer className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#57423C]">
                {editingDoc.content.length.toLocaleString("tr-TR")} karakter · Kaydedildiğinde AI bağlamı anında güncellenir.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  disabled={savingDoc}
                  className="px-4 py-2 rounded-full border border-[#DEC0B8] text-xs font-semibold text-[#57423C] hover:text-[#241916] cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={handleSaveDoc}
                  disabled={savingDoc || !editingDoc.content.trim()}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {savingDoc ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  {savingDoc ? "Kaydediliyor..." : "Dokümanı Kaydet"}
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
