"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LayoutTemplate,
  Loader2,
  MapPin,
  Megaphone,
  MessageCircle,
  PlayCircle,
  RefreshCw,
  Save,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import AiVisualStudioPanel from "@/components/admin/AiVisualStudioPanel";
import { SocialPlatformEditors, VisualPreviewCard } from "@/components/admin/SocialPlatformEditors";
import SocialBrandBrainTab from "@/components/admin/SocialBrandBrainTab";
import SocialVisualTemplatesStudio from "@/components/admin/SocialVisualTemplatesStudio";
import SocialCalendarApprovalTab from "@/components/admin/SocialCalendarApprovalTab";
import ExtendedPlatformsView from "@/components/admin/ExtendedPlatformsView";
import SocialAnalyticsTab from "@/components/admin/SocialAnalyticsTab";
import PrizmaQuickGrid, { exportPackBundle } from "@/modules/social-studio/PrizmaQuickGrid";
import PrizmaCampaignKitTab from "@/modules/social-studio/PrizmaCampaignKitTab";
import PrizmaAiHubTab from "@/modules/social-studio/PrizmaAiHubTab";

type MainView =
  | "dashboard"
  | "studio"
  | "campaignKit"
  | "visualStudio"
  | "brandBrain"
  | "calendar"
  | "analytics"
  | "aiHub"
  | "settings";
type PlatformTab = "visuals" | "instagram" | "facebook" | "whatsapp" | "youtube" | "googleBusiness" | "extended";

export default function AdminSocialMediaPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<MainView>("studio");
  const [studioLayoutMode, setStudioLayoutMode] = useState<"prizma" | "detailed">("prizma");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedPillar, setSelectedPillar] = useState<"brand_story" | "product_spotlight" | "educational" | "campaign_sales">("product_spotlight");
  const [selectedTone, setSelectedTone] = useState<"viral" | "heritage" | "promo" | "luxury" | "ugc">("viral");
  const [customBrief, setCustomBrief] = useState("");
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [platformTab, setPlatformTab] = useState<PlatformTab>("visuals");
  const [globalVisualVariant, setGlobalVisualVariant] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [publishingKey, setPublishingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [packSearch, setPackSearch] = useState("");

  // Settings form state
  const [settings, setSettings] = useState({
    enabled: true,
    autoGenerateOnNewProduct: true,
    autoPublishOnNewProduct: true,
    instagram: {
      enabled: true,
      accountId: "",
      accessToken: "",
      hasAccessToken: false,
      publishPost: true,
      publishStory: true,
    },
    facebook: {
      enabled: true,
      pageId: "",
      pageAccessToken: "",
      hasPageAccessToken: false,
    },
    whatsapp: {
      enabled: true,
      broadcastPhones: "",
    },
    youtube: {
      enabled: true,
      channelHandle: "@pekefe",
      webhookUrl: "",
    },
    googleBusiness: {
      enabled: true,
      locationName: "PEKEFE İspir Yöresel Ürünler",
      webhookUrl: "",
    },
    universalWebhookUrl: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/social-media", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const json = await res.json();
      setData(json);
      if (json.products?.length && !selectedProductId) {
        setSelectedProductId(json.products[0].id);
      }
      if (json.packs?.length && !selectedPackId) {
        setSelectedPackId(json.packs[0].id);
      }
      if (json.settings) {
        setSettings((prev) => ({
          ...prev,
          enabled: Boolean(json.settings.enabled),
          autoGenerateOnNewProduct: Boolean(json.settings.autoGenerateOnNewProduct),
          autoPublishOnNewProduct: Boolean(json.settings.autoPublishOnNewProduct),
          universalWebhookUrl: json.settings.universalWebhookUrl || "",
          instagram: {
            ...prev.instagram,
            ...json.settings.instagram,
            accessToken: "",
          },
          facebook: {
            ...prev.facebook,
            ...json.settings.facebook,
            pageAccessToken: "",
          },
          whatsapp: {
            ...prev.whatsapp,
            ...json.settings.whatsapp,
          },
          youtube: {
            ...prev.youtube,
            ...json.settings.youtube,
          },
          googleBusiness: {
            ...prev.googleBusiness,
            ...json.settings.googleBusiness,
          },
        }));
      }
    } catch {
      toast.error("Sosyal medya verileri yüklenemedi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async (overrideProductId?: string) => {
    const targetProductId = overrideProductId || selectedProductId;
    if (!targetProductId) {
      toast.error("Lütfen bir ürün seçin.");
      return;
    }
    if (overrideProductId) setSelectedProductId(overrideProductId);
    setGenerating(true);
    const t = toast.loading("Tüm platformlar için kanca yöntemli AI içerikleri üretiliyor...");
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          productId: targetProductId,
          pillar: selectedPillar,
          tone: selectedTone,
          customBrief,
        }),
      });
      const json = await res.json();
      toast.dismiss(t);
      if (res.ok && json.pack) {
        toast.success(
          `Çok kanallı içerik paketi hazırlandı (${json.pack.generatedBy === "gemini" ? `${json.pack.modelUsed || "Gemini 2.5"} ✨` : "Akıllı Şablon"})!`
        );
        setSelectedPackId(json.pack.id);
        setView("studio");
        loadData();
      } else {
        toast.error(json.error || "İçerik üretilemedi.");
      }
    } catch {
      toast.dismiss(t);
      toast.error("Bağlantı hatası.");
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async (packId: string, target: string) => {
    setPublishingKey(`${packId}:${target}`);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish", packId, target }),
      });
      const json = await res.json();
      if (res.ok && json.results) {
        const vals = Object.values(json.results) as any[];
        const okCount = vals.filter((v) => v?.ok).length;
        const firstErr = vals.find((v) => v?.error)?.error;
        if (okCount > 0) {
          toast.success(`${okCount} platforma başarıyla yayınlandı!`);
        } else if (firstErr) {
          toast.warning(firstErr);
        } else {
          toast.info("Otomatik yayın için API/Webhook bağlantısı ekleyin veya tek tıkla kopyalayın.");
        }
        loadData();
      } else {
        toast.error(json.error || "Yayınlama başarısız.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setPublishingKey(null);
    }
  };

  const handleDeletePack = async (packId: string) => {
    await fetch("/api/admin/social-media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete-pack", packId }),
    }).catch(() => {});
    if (selectedPackId === packId) setSelectedPackId(null);
    toast.success("Paket silindi.");
    loadData();
  };

  const handleSavePackPatch = async (packId: string, patch: any) => {
    const res = await fetch("/api/admin/social-media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update-pack", packId, patch }),
    });
    if (!res.ok) {
      toast.error("Değişiklikler kaydedilemedi.");
      throw new Error("save failed");
    }
    await loadData();
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save-settings", ...settings }),
      });
      if (res.ok) {
        toast.success("Sosyal medya otomasyon ayarları kaydedildi.");
        loadData();
      } else {
        toast.error("Ayarlar kaydedilemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  const copyText = (text: string, label = "İçerik") => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} panoya kopyalandı!`);
  };

  const packs = data?.packs || [];
  const activePack = packs.find((p: any) => p.id === selectedPackId) || packs[0] || null;

  return (
    <div className="prizma-studio space-y-6 pb-12 max-w-[1360px] mx-auto bg-[#FFF8F6] rounded-3xl p-3.5 sm:p-6 border border-[#DEC0B8]/40">
      {/* Prizma Editorial Studio Header */}
      <div className="prizma-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#973311] text-white shrink-0 shadow-xs">
              <Layers className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-[#241916] tracking-tight">
                  Prizma · PEKEFE Sosyal Medya Stüdyosu
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1ED] text-[#973311] text-[11px] font-semibold border border-[#DEC0B8]/50">
                  Terracotta Editorial
                </span>
              </div>
              <p className="text-xs text-[#57423C] mt-0.5">
                10 Platform · 16 Görsel Şablonu · Ürün Kampanya Seti · Product Truth &amp; Yönetici Onaylı Yayın
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full lg:w-auto justify-end">
            {activePack && (
              <button
                type="button"
                onClick={() => exportPackBundle(activePack)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#241916] border border-[#DEC0B8] hover:bg-[#FFF1ED] text-xs font-semibold transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#973311]" />
                Paketi Dışa Aktar
              </button>
            )}
          </div>
        </div>

        {/* Soft Pill Studio Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl sm:rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/40">
          {[
            { id: "studio", label: `İçerik Stüdyosu (${packs.length})`, icon: Sparkles },
            { id: "campaignKit", label: "Kampanya Seti", icon: Megaphone },
            { id: "visualStudio", label: "Visual Studio (16)", icon: LayoutTemplate },
            { id: "calendar", label: "Takvim & Onay", icon: Calendar },
            { id: "brandBrain", label: "Brand Brain", icon: BookOpen },
            { id: "analytics", label: "Analitik & Loglar", icon: ShieldCheck },
            { id: "aiHub", label: "AI & Marka Kiti", icon: Cpu },
            { id: "dashboard", label: "Durum Matrisi", icon: LayoutDashboard },
            { id: "settings", label: "API & Ayarlar", icon: Settings },
          ].map((nav) => {
            const Icon = nav.icon;
            const active = view === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setView(nav.id as MainView)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-150 flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? "bg-[#973311] text-white shadow-xs"
                    : "text-[#57423C] hover:text-[#241916] hover:bg-white/70"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {nav.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* DASHBOARD VIEW */}
      {view === "dashboard" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Toplam Üretim", value: data?.dashboardMetrics?.total ?? packs.length, cls: "bg-[#F2EBDD] text-[#493326]" },
              { label: "Taslak / AI", value: data?.dashboardMetrics?.draft ?? 0, cls: "bg-blue-50 text-blue-800" },
              { label: "İnceleme / Revizyon", value: data?.dashboardMetrics?.inReview ?? 0, cls: "bg-amber-50 text-amber-800" },
              { label: "Onaylı", value: data?.dashboardMetrics?.approved ?? 0, cls: "bg-emerald-50 text-emerald-800" },
              { label: "Planlanan", value: data?.dashboardMetrics?.scheduled ?? 0, cls: "bg-indigo-50 text-indigo-800" },
              { label: "Yayınlanan / Hata", value: `${data?.dashboardMetrics?.published ?? 0} / ${data?.dashboardMetrics?.failed ?? 0}`, cls: "bg-slate-100 text-slate-800" },
            ].map((kpi) => (
              <div key={kpi.label} className={`rounded-2xl p-4 border border-black/5 ${kpi.cls}`}>
                <p className="text-[11px] font-bold opacity-80">{kpi.label}</p>
                <p className="text-2xl font-black mt-1">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-black text-[#493326] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C58B32]" />
              10 Platform Gerçek API &amp; Yayın Durumu Matrisi
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(data?.platformCapabilities || []).map((pl: any) => (
                <div key={pl.id} className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black text-[#292A28]">{pl.name}</span>
                    <span
                      className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${
                        pl.apiStatus === "REAL_API"
                          ? "bg-emerald-100 text-emerald-800"
                          : pl.apiStatus === "WEBHOOK_ONLY"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {pl.apiStatus === "REAL_API" ? "GERÇEK API" : pl.apiStatus === "WEBHOOK_ONLY" ? "WEBHOOK" : "İÇERİK HAZIR"}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500">{pl.handle}</p>
                  <p className="text-[10px] text-slate-600 leading-snug">{pl.apiStatusLabel}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* KAMPANYA SETİ VIEW (PRIZMA) */}
      {view === "campaignKit" && (
        <PrizmaCampaignKitTab
          products={data?.products || []}
          packs={packs}
          onGenerateForProduct={(pid) => handleGenerate(pid)}
          generating={generating}
        />
      )}

      {/* AI & MARKA KİTİ VIEW (PRIZMA) */}
      {view === "aiHub" && (
        <PrizmaAiHubTab aiCapabilities={data?.aiCapabilities} brandBrain={data?.brandBrain} />
      )}

      {/* VISUAL STUDIO (16 TEMPLATES) VIEW */}
      {view === "visualStudio" && (
        <div className="space-y-5">
          <SocialVisualTemplatesStudio pack={activePack} />
          {activePack && <AiVisualStudioPanel pack={activePack} onUpdated={loadData} />}
        </div>
      )}

      {/* BRAND BRAIN & PRODUCT TRUTH VIEW */}
      {view === "brandBrain" && <SocialBrandBrainTab brandBrain={data?.brandBrain} />}

      {/* CONTENT CALENDAR & APPROVAL CENTER VIEW */}
      {view === "calendar" && (
        <SocialCalendarApprovalTab
          packs={packs}
          onUpdated={loadData}
          onPublishApproved={(pid) => handlePublish(pid, "all")}
          publishingKey={publishingKey}
        />
      )}

      {/* REAL ANALYTICS & PUBLISH LOGS VIEW */}
      {view === "analytics" && (
        <SocialAnalyticsTab
          onRetryPublish={(pid, target) => handlePublish(pid, target)}
          publishingKey={publishingKey}
        />
      )}

      {/* STUDIO VIEW */}
      {view === "studio" && (
        <>
          {/* Generator Bar (Google Gemini 2.5 Flash + Kampanya Tonu + Özel Not) */}
          <div className="bg-gradient-to-r from-[#6b1d2f] to-[#46111e] text-white rounded-2xl p-5 shadow-md space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  5 Platform İçin Kanca Yöntemli AI İçerik Üret
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-bold text-emerald-200">
                  ⚡ {data?.aiCapabilities?.textModel || "Google Gemini Flash-Lite (Aktif)"}
                </span>
              </div>
              {/* Google Araçları Hızlı Kısayolları */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(() => {
                  const selProd = (data?.products || []).find((p: any) => p.id === selectedProductId);
                  const trendKw = encodeURIComponent(selProd?.name || "İspir dut pekmezi");
                  return (
                    <>
                      <a
                        href={`https://trends.google.com/trends/explore?geo=TR&q=${trendKw}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-bold text-amber-100 inline-flex items-center gap-1 transition"
                      >
                        Google Trends (TR) <ExternalLink className="w-3 h-3" />
                      </a>
                      <a
                        href="https://aistudio.google.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-bold text-amber-100 inline-flex items-center gap-1 transition"
                      >
                        Google AI Studio <ExternalLink className="w-3 h-3" />
                      </a>
                      <a
                        href="https://business.google.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[10px] font-bold text-amber-100 inline-flex items-center gap-1 transition"
                      >
                        Google İşletme <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold text-amber-100/80 mb-1">Ürün Seçin (Product ID)</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white text-slate-900 rounded-xl text-xs font-bold focus:outline-none"
                >
                  {(data?.products || []).map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-amber-100/80 mb-1">İçerik Stratejisi (4 Pillar)</label>
                <select
                  value={selectedPillar}
                  onChange={(e) => setSelectedPillar(e.target.value as any)}
                  className="w-full px-3 py-2.5 bg-white text-slate-900 rounded-xl text-xs font-bold focus:outline-none"
                >
                  <option value="product_spotlight">B. Ürün Tanıtımı</option>
                  <option value="brand_story">A. Marka Hikâyesi</option>
                  <option value="educational">C. Bilgilendirici</option>
                  <option value="campaign_sales">D. Kampanya &amp; Seçki</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-amber-100/80 mb-1">Kampanya Tonu</label>
                <select
                  value={selectedTone}
                  onChange={(e) => setSelectedTone(e.target.value as any)}
                  className="w-full px-3 py-2.5 bg-white text-slate-900 rounded-xl text-xs font-bold focus:outline-none"
                >
                  <option value="viral">🔥 Kanca Odaklı</option>
                  <option value="heritage">🌿 İspir Mirası</option>
                  <option value="promo">🎁 Sezonluk Seçki</option>
                  <option value="luxury">💎 Premium Artisan</option>
                  <option value="ugc">🎬 Samimi Deneyim</option>
                </select>
              </div>
              <div className="md:col-span-3">
                <label className="block text-[10px] font-bold text-amber-100/80 mb-1">
                  Özel Vurgu / Hedef Kitle (Fiyatsız)
                </label>
                <input
                  type="text"
                  value={customBrief}
                  onChange={(e) => setCustomBrief(e.target.value)}
                  placeholder="Örn: İlk hasat, hediyelik seçki..."
                  className="w-full px-3 py-2.5 bg-white/15 border border-white/20 text-white placeholder:text-amber-100/60 rounded-xl text-xs focus:outline-none focus:bg-white/20"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  onClick={() => handleGenerate()}
                  disabled={generating || !selectedProductId}
                  className="w-full px-4 py-2.5 bg-[#973311] hover:bg-[#B84A27] text-white rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-lg disabled:opacity-60 transition"
                >
                  {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  10 Platform Üret
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Generated Packs List */}
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Hazır Ürün Paketleri
                </h2>
                <button
                  onClick={loadData}
                  className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                  title="Yenile"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>

              {packs.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Henüz içerik paketi yok. Yukarıdan bir ürün seçip <strong>5 Platform İçin Üret</strong> butonuna basın veya yeni ürün ekleyin!
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    value={packSearch}
                    onChange={(e) => setPackSearch(e.target.value)}
                    placeholder="Paketlerde ürün ara..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#6b1d2f]"
                  />
                  <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                    {packs
                      .filter((p: any) =>
                        !packSearch.trim() ||
                        String(p.productName || "").toLocaleLowerCase("tr-TR").includes(packSearch.trim().toLocaleLowerCase("tr-TR"))
                      )
                      .map((pack: any) => (
                    <div
                      key={pack.id}
                      onClick={() => setSelectedPackId(pack.id)}
                      className={`p-3 rounded-xl border transition cursor-pointer flex items-center gap-3 ${
                        activePack?.id === pack.id
                          ? "bg-rose-50/70 border-[#6b1d2f] shadow-xs"
                          : "bg-slate-50/60 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <img
                        src={pack.productImage}
                        alt={pack.productName}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-slate-900 truncate">
                          {pack.productName}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span>{new Date(pack.createdAt).toLocaleDateString("tr-TR")}</span>
                          <span>·</span>
                          <span className="font-bold text-amber-700">
                            {pack.generatedBy === "gemini" ? "Gemini AI ✨" : "Şablon"}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeletePack(pack.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Paketi Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                      ))}
                  </div>
                </>
              )}
            </div>

            {/* Right Content: 5-Platform Viewer */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-5">
              {!activePack ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  İçerikleri görüntülemek için soldan bir paket seçin veya yeni paket üretin.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DEC0B8]/50">
                    <div>
                      <h2 className="text-base font-bold text-[#241916]">{activePack.productName}</h2>
                      <a
                        href={activePack.productUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-[#973311] hover:underline inline-flex items-center gap-1 font-mono"
                      >
                        {activePack.productUrl} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/50">
                        <button
                          type="button"
                          onClick={() => setStudioLayoutMode("prizma")}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition ${
                            studioLayoutMode === "prizma"
                              ? "bg-white text-[#241916] shadow-xs"
                              : "text-[#57423C] hover:text-[#241916]"
                          }`}
                        >
                          <LayoutGrid className="w-3 h-3 text-[#973311]" />
                          Prizma 4-Kart
                        </button>
                        <button
                          type="button"
                          onClick={() => setStudioLayoutMode("detailed")}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition ${
                            studioLayoutMode === "detailed"
                              ? "bg-white text-[#241916] shadow-xs"
                              : "text-[#57423C] hover:text-[#241916]"
                          }`}
                        >
                          10-Platform Editör &amp; 9 PNG
                        </button>
                      </div>

                      <button
                        onClick={() => handlePublish(activePack.id, "all")}
                        disabled={publishingKey === `${activePack.id}:all`}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {publishingKey === `${activePack.id}:all` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        Bağlı Tüm Platformlara Yayınla
                      </button>
                    </div>
                  </div>

                  {studioLayoutMode === "prizma" ? (
                    <PrizmaQuickGrid
                      pack={activePack}
                      onRegeneratePack={() => handleGenerate(activePack.productId)}
                      regenerating={generating}
                      onSwitchToDetailed={(tab) => {
                        setPlatformTab(tab);
                        setStudioLayoutMode("detailed");
                      }}
                    />
                  ) : (
                    <>
                  {/* Platform Selector Pills */}
                  <div className="flex flex-wrap items-center gap-2 pb-1">
                    {[
                      { id: "visuals", label: "Hazır Görseller (9 PNG)", icon: ImageIcon },
                      { id: "instagram", label: "Instagram (Post · Hikaye · Reels)", icon: Camera },
                      { id: "whatsapp", label: "WhatsApp", icon: MessageCircle },
                      { id: "facebook", label: "Facebook", icon: Globe },
                      { id: "youtube", label: "YouTube (@pekefeispir)", icon: PlayCircle },
                      { id: "googleBusiness", label: "Google İşletme", icon: MapPin },
                      { id: "extended", label: "TikTok · X · Threads · Pinterest · LinkedIn", icon: Share2 },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setPlatformTab(tab.id as PlatformTab)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                            platformTab === tab.id
                              ? "bg-[#6b1d2f] text-white shadow-sm"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* ALL 9 BRANDED VISUALS TAB + AI PHOTO STUDIO */}
                  {platformTab === "visuals" && (
                    <div className="space-y-5">
                      <AiVisualStudioPanel pack={activePack} onUpdated={loadData} />

                      <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 flex items-center justify-between flex-wrap gap-3">
                        <span>
                          <strong>Anlık Hazır Marka Şablonları (9 PNG):</strong> Saniyeler içinde hazır! Beğenmediğiniz kartın altındaki <strong>Tekrar Üret</strong> butonuyla 5 farklı PEKEFE temasını anında deneyebilirsiniz.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setGlobalVisualVariant((prev) => (prev + 1) % 5);
                            toast.success("Tüm görseller yeni tasarım temasıyla yeniden üretiliyor!");
                          }}
                          className="px-3.5 py-2 bg-[#6b1d2f] hover:bg-[#521423] text-white rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Tümünü Yeni Tasarımla Üret
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        <VisualPreviewCard packId={activePack.id} format="ig-post" title="Instagram Post" sizeLabel="1080×1350 (4:5)" aspectClass="aspect-[4/5]" globalVariantOffset={globalVisualVariant} />
                        <VisualPreviewCard packId={activePack.id} format="ig-story-1" title="Instagram Hikaye 1 (Kanca)" sizeLabel="1080×1920 (9:16)" aspectClass="aspect-[9/16]" globalVariantOffset={globalVisualVariant} allowSafeZone />
                        <VisualPreviewCard packId={activePack.id} format="ig-story-2" title="Instagram Hikaye 2 (Fayda)" sizeLabel="1080×1920 (9:16)" aspectClass="aspect-[9/16]" globalVariantOffset={globalVisualVariant} allowSafeZone />
                        <VisualPreviewCard packId={activePack.id} format="ig-story-3" title="Instagram Hikaye 3 (CTA)" sizeLabel="1080×1920 (9:16)" aspectClass="aspect-[9/16]" globalVariantOffset={globalVisualVariant} allowSafeZone />
                        <VisualPreviewCard packId={activePack.id} format="ig-reels" title="Instagram Reels Kapağı" sizeLabel="1080×1920 (9:16)" aspectClass="aspect-[9/16]" globalVariantOffset={globalVisualVariant} allowSafeZone />
                        <VisualPreviewCard packId={activePack.id} format="yt-shorts" title="YouTube Shorts Kapağı" sizeLabel="1080×1920 (9:16)" aspectClass="aspect-[9/16]" globalVariantOffset={globalVisualVariant} allowSafeZone />
                        <VisualPreviewCard packId={activePack.id} format="wa-card" title="WhatsApp Paylaşım Kartı" sizeLabel="1080×1080 (1:1)" aspectClass="aspect-square" globalVariantOffset={globalVisualVariant} />
                        <VisualPreviewCard packId={activePack.id} format="fb-post" title="Facebook Sayfa Görseli" sizeLabel="1200×630" aspectClass="aspect-[1200/630]" globalVariantOffset={globalVisualVariant} />
                        <VisualPreviewCard packId={activePack.id} format="gbp-post" title="Google İşletme (Haritalar)" sizeLabel="1200×900 (4:3)" aspectClass="aspect-[4/3]" globalVariantOffset={globalVisualVariant} />
                      </div>
                    </div>
                  )}

                  {/* EXTENDED 5 PLATFORMS (TIKTOK, X, THREADS, PINTEREST, LINKEDIN) */}
                  {platformTab === "extended" && <ExtendedPlatformsView pack={activePack} />}

                  {/* MODERNIZED 5-PLATFORM EDITORS (INSTAGRAM, WHATSAPP, FACEBOOK, YOUTUBE, GOOGLE BUSINESS) */}
                  {platformTab !== "visuals" && platformTab !== "extended" && (
                    <SocialPlatformEditors
                      pack={activePack}
                      platformTab={platformTab}
                      publishingKey={publishingKey}
                      globalVisualVariant={globalVisualVariant}
                      onPublish={handlePublish}
                      onSavePackPatch={handleSavePackPatch}
                      copyText={copyText}
                    />
                  )}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* SETTINGS VIEW */}
      {view === "settings" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
              <span className="text-xs font-bold text-slate-900">Sosyal Medya Motoru Aktif</span>
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
                className="w-4 h-4 accent-[#6b1d2f]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
              <span className="text-xs font-bold text-slate-900">Yeni Üründe Otomatik AI İçerik Üret</span>
              <input
                type="checkbox"
                checked={settings.autoGenerateOnNewProduct}
                onChange={(e) => setSettings({ ...settings, autoGenerateOnNewProduct: e.target.checked })}
                className="w-4 h-4 accent-[#6b1d2f]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
              <span className="text-xs font-bold text-slate-900">Bağlı Platformlarda Otomatik Paylaş</span>
              <input
                type="checkbox"
                checked={settings.autoPublishOnNewProduct}
                onChange={(e) => setSettings({ ...settings, autoPublishOnNewProduct: e.target.checked })}
                className="w-4 h-4 accent-[#6b1d2f]"
              />
            </label>
          </div>

          {/* Instagram & Facebook Meta Graph API */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-4 rounded-xl border border-pink-200 bg-pink-50/20 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-pink-900 flex items-center gap-1.5">
                  <Camera className="w-4 h-4" /> Instagram Business API (Post &amp; Hikaye)
                </h3>
                <input
                  type="checkbox"
                  checked={settings.instagram.enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, instagram: { ...settings.instagram, enabled: e.target.checked } })
                  }
                  className="w-4 h-4 accent-pink-600"
                />
              </div>
              <input
                type="text"
                value={settings.instagram.accountId}
                onChange={(e) =>
                  setSettings({ ...settings, instagram: { ...settings.instagram, accountId: e.target.value } })
                }
                placeholder="Instagram Business Account ID (örn: 178414...)"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
              />
              <input
                type="password"
                value={settings.instagram.accessToken}
                onChange={(e) =>
                  setSettings({ ...settings, instagram: { ...settings.instagram, accessToken: e.target.value } })
                }
                placeholder={
                  settings.instagram.hasAccessToken
                    ? "Access Token kayıtlı (değiştirmek için yenisini girin)"
                    : "Meta Page / Instagram Access Token"
                }
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
              />
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.instagram.publishPost}
                    onChange={(e) =>
                      setSettings({ ...settings, instagram: { ...settings.instagram, publishPost: e.target.checked } })
                    }
                  />
                  Otomatik Post
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.instagram.publishStory}
                    onChange={(e) =>
                      setSettings({ ...settings, instagram: { ...settings.instagram, publishStory: e.target.checked } })
                    }
                  />
                  Otomatik Hikaye
                </label>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/20 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-blue-900 flex items-center gap-1.5">
                  <Globe className="w-4 h-4" /> Facebook Sayfa API (Otomatik Gönderi)
                </h3>
                <input
                  type="checkbox"
                  checked={settings.facebook.enabled}
                  onChange={(e) =>
                    setSettings({ ...settings, facebook: { ...settings.facebook, enabled: e.target.checked } })
                  }
                  className="w-4 h-4 accent-blue-600"
                />
              </div>
              <input
                type="text"
                value={settings.facebook.pageId}
                onChange={(e) =>
                  setSettings({ ...settings, facebook: { ...settings.facebook, pageId: e.target.value } })
                }
                placeholder="Facebook Page ID"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
              />
              <input
                type="password"
                value={settings.facebook.pageAccessToken}
                onChange={(e) =>
                  setSettings({ ...settings, facebook: { ...settings.facebook, pageAccessToken: e.target.value } })
                }
                placeholder={
                  settings.facebook.hasPageAccessToken
                    ? "Page Access Token kayıtlı (değiştirmek için yenisini girin)"
                    : "Facebook Page Access Token"
                }
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
              />
            </div>
          </div>

          {/* WhatsApp + YouTube + Google Business + Universal Webhook */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 space-y-2.5">
              <h3 className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4" /> WhatsApp Otomatik Duyuru Numaraları
              </h3>
              <input
                type="text"
                value={settings.whatsapp.broadcastPhones}
                onChange={(e) =>
                  setSettings({ ...settings, whatsapp: { ...settings.whatsapp, broadcastPhones: e.target.value } })
                }
                placeholder="+90534..., +90544... (virgülle ayırın)"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
              />
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <h3 className="text-xs font-black text-slate-900">
                Evrensel Otomasyon Webhook (YouTube · Google İşletme · Make / n8n / Zapier)
              </h3>
              <input
                type="url"
                value={settings.universalWebhookUrl}
                onChange={(e) => setSettings({ ...settings, universalWebhookUrl: e.target.value })}
                placeholder="https://hook.eu2.make.com/... veya n8n webhook URL"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono"
              />
            </div>
          </div>

          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="w-full py-3 bg-[#6b1d2f] hover:bg-[#531523] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Sosyal Medya Otomasyon Ayarlarını Kaydet
          </button>
        </div>
      )}
    </div>
  );
}
