"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Database, Loader2, RefreshCw, Save, ShieldCheck, Wifi } from "lucide-react";
import { toast } from "sonner";

interface PrizmaBrandSettingsPageProps {
  settings: any;
  onChangeSettings: (next: any) => void;
  onSaveSettings: () => Promise<void>;
  saving: boolean;
  packs: any[];
}

export default function PrizmaBrandSettingsPage({
  settings,
  onChangeSettings,
  onSaveSettings,
  saving,
  packs,
}: PrizmaBrandSettingsPageProps) {
  const [brandName, setBrandName] = useState("PEKEFE Geleneksel Ürünler");
  const [tagline, setTagline] = useState("İspir'den Gelen Gelenek · Katkısız Doğal Üretim");
  const [addressing, setAddressing] = useState<"Siz" | "Sen">(
    settings?.brandVoice?.addressing === "Sen" ? "Sen" : "Siz"
  );
  const [voice, setVoice] = useState<"Doğal & Zanaatkâr" | "Şeffaf Üretim">(
    settings?.brandVoice?.voice === "Şeffaf Üretim" ? "Şeffaf Üretim" : "Doğal & Zanaatkâr"
  );
  const [forbidden, setForbidden] = useState(
    settings?.brandVoice?.forbidden ||
      "ucuz, şok indirim, yapay aroma, fabrikasyon, glikoz, odun ateşi, bakır kazan, dut sirkesi, şifa"
  );
  const [igTags, setIgTags] = useState(
    settings?.brandVoice?.igTags || "#Pekefe #İspirDutPekmezi #GüneşteYoğunlaşan #KatkısızLezzet"
  );
  const [ytTags, setYtTags] = useState(
    settings?.brandVoice?.ytTags ||
      "ispir dut pekmezi, gün pekmezi, yaprak dut pestili, cevizli köme, horis"
  );
  const [selectedTemplate, setSelectedTemplate] = useState(0);

  useEffect(() => {
    const bv = settings?.brandVoice;
    if (!bv) return;
    if (bv.addressing === "Siz" || bv.addressing === "Sen") setAddressing(bv.addressing);
    if (bv.voice === "Doğal & Zanaatkâr" || bv.voice === "Şeffaf Üretim") setVoice(bv.voice);
    if (bv.forbidden) setForbidden(bv.forbidden);
    if (bv.igTags) setIgTags(bv.igTags);
    if (bv.ytTags) setYtTags(bv.ytTags);
  }, [settings?.brandVoice]);

  const patchBrandVoice = (nextPatch: Record<string, any>) => {
    onChangeSettings({
      ...settings,
      brandVoice: {
        addressing,
        voice,
        campaignSeason: settings?.brandVoice?.campaignSeason || "Yeni Hasat Sezonu",
        forbidden,
        igTags,
        ytTags,
        ...(settings?.brandVoice || {}),
        ...nextPatch,
      },
    });
  };

  // Live API Health Check state
  const [testingApi, setTestingApi] = useState(false);
  const [apiHealth, setApiHealth] = useState<any>(null);

  // Live Product Truth cards from /api/admin/social-media/product-truth
  const [truthCards, setTruthCards] = useState<any[]>([]);
  const [selectedTruthId, setSelectedTruthId] = useState<string>("");
  const [truthDraft, setTruthDraft] = useState<any>(null);
  const [savingTruth, setSavingTruth] = useState(false);

  const loadTruthCards = async () => {
    try {
      const res = await fetch("/api/admin/social-media/product-truth", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setTruthCards(json.cards || []);
        if (json.cards?.length && !selectedTruthId) {
          setSelectedTruthId(json.cards[0].productId);
          setTruthDraft(json.cards[0]);
        }
      }
    } catch {
      // silent
    }
  };

  useEffect(() => {
    loadTruthCards();
  }, []);

  const handleTestApiConnections = async () => {
    setTestingApi(true);
    try {
      const res = await fetch("/api/admin/social-media/analytics", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const conn = json.connections || null;
        setApiHealth(conn);
        if (conn?.instagram?.connected || conn?.facebook?.connected) {
          toast.success("Meta API bağlantısı doğrulandı!");
        } else {
          toast.error("Meta API erişimi engellendi (Kod: 200) — Aşağıdaki Meta adımlarını uygulayın.");
        }
      } else {
        toast.error("API bağlantı testi başarısız oldu.");
      }
    } catch {
      toast.error("Bağlantı testi sırasında ağ hatası oluştu.");
    } finally {
      setTestingApi(false);
    }
  };

  const handleSaveTruth = async () => {
    if (!truthDraft?.productId) return;
    setSavingTruth(true);
    try {
      const res = await fetch("/api/admin/social-media/product-truth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: truthDraft.productId, patch: truthDraft }),
      });
      const json = await res.json();
      if (res.ok && json.card) {
        toast.success(`${json.card.productName} Doğruluk Kartı kaydedildi!`);
        setTruthDraft(json.card);
        await loadTruthCards();
      } else {
        toast.error(json.error || "Doğruluk Kartı kaydedilemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSavingTruth(false);
    }
  };

  const previewPackId = packs?.[0]?.id;
  const templateOptions = [
    {
      title: "Kestane Editoryal (Ana)",
      img: previewPackId
        ? `/api/social-media/visual?packId=${encodeURIComponent(previewPackId)}&format=ig-post&v=0`
        : "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
    },
    {
      title: "Keten Kremi",
      img: previewPackId
        ? `/api/social-media/visual?packId=${encodeURIComponent(previewPackId)}&format=ig-post&v=1`
        : "/pekefe-dut-pestili-tr.jpg",
    },
    {
      title: "Koyu Antrasit",
      img: previewPackId
        ? `/api/social-media/visual?packId=${encodeURIComponent(previewPackId)}&format=ig-post&v=2`
        : "/pekefe-cevizli-kome-tr.jpg",
    },
  ];

  const activeChannelCount = [
    settings?.instagram?.enabled,
    settings?.facebook?.enabled,
    settings?.youtube?.enabled,
    settings?.whatsapp?.enabled,
    settings?.googleBusiness?.enabled,
  ].filter(Boolean).length;

  return (
    <div className="space-y-8">
      <section aria-labelledby="settings-heading" className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-3xl space-y-2">
          <h1 id="settings-heading" className="text-3xl sm:text-[40px] font-bold text-[#241916] leading-tight">
            Marka Anayasası &amp; Sosyal Medya API Ayarları
          </h1>
          <p className="text-sm sm:text-base text-[#57423C] leading-relaxed max-w-prose">
            Instagram, Facebook, WhatsApp, YouTube, Google İşletme Profili API anahtarlarını,
            otomatik yayın şalterlerini ve ürün bazlı Marka Anayasası doğruluk kartlarını tek
            merkezden yönetin.
          </p>
        </div>

        <button
          type="button"
          onClick={handleTestApiConnections}
          disabled={testingApi}
          className="self-start lg:self-end inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#2C221E] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {testingApi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wifi className="w-3.5 h-3.5" />}
          API Bağlantılarını Canlı Test Et
        </button>
      </section>

      {apiHealth && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="prizma-card p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#241916]">
                  Instagram ({apiHealth.instagram?.username || "@pekefe.ispir"})
                </p>
                <p className="text-[11px] text-[#57423C]">
                  {apiHealth.instagram?.statusMessage}
                  {apiHealth.instagram?.errorCode ? ` (Kod: ${apiHealth.instagram.errorCode})` : ""}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                  apiHealth.instagram?.connected ? "bg-[#166534]/10 text-[#166534]" : "bg-[#FFDAD6] text-[#BA1A1A]"
                }`}
              >
                {apiHealth.instagram?.connected ? "Bağlı" : "Bağlantı Yok"}
              </span>
            </div>
            <div className="prizma-card p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#241916]">Facebook Sayfası</p>
                <p className="text-[11px] text-[#57423C]">
                  {apiHealth.facebook?.statusMessage}
                  {apiHealth.facebook?.errorCode ? ` (Kod: ${apiHealth.facebook.errorCode})` : ""}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                  apiHealth.facebook?.connected ? "bg-[#166534]/10 text-[#166534]" : "bg-[#FFDAD6] text-[#BA1A1A]"
                }`}
              >
                {apiHealth.facebook?.connected ? "Bağlı" : "Bağlantı Yok"}
              </span>
            </div>
          </div>

          {(/blocked|engel|code/i.test(String(apiHealth.instagram?.statusMessage || "")) ||
            /blocked|engel|code/i.test(String(apiHealth.facebook?.statusMessage || "")) ||
            (!apiHealth.instagram?.connected && settings?.instagram?.hasAccessToken)) && (
            <div className="rounded-2xl bg-[#FFDAD6]/50 border border-[#BA1A1A]/30 p-4 space-y-2 text-xs text-[#241916]">
              <p className="font-bold text-[#BA1A1A]">
                Meta Graph API Engeli Tespit Edildi (&ldquo;API access blocked&rdquo;) — Bu Hata Siteden Değil, Meta Uygulama/Token Tarafından Gelmektedir:
              </p>
              <ol className="list-decimal pl-5 space-y-1 text-[#57423C]">
                <li>
                  <strong>Meta for Developers (developers.facebook.com/apps)</strong> paneline girip PEKEFE uygulamanızdaki{" "}
                  <strong>Alerts / Uyarılar</strong> ve <strong>App Review → Permissions</strong> kısmında bekleyen{" "}
                  <em>Data Use Checkup</em> veya <em>App Restricted</em> uyarısı varsa onaylayın.
                </li>
                <li>
                  <strong>Meta Business Settings (business.facebook.com/settings/system-users)</strong> altında{" "}
                  <strong>Sistem Kullanıcısı (System User)</strong> seçin, <strong>Generate New Token</strong> ile aktif uygulamanızı ve{" "}
                  <code className="font-mono">instagram_basic, instagram_content_publish, instagram_manage_insights, pages_show_list, pages_read_engagement, pages_manage_posts</code> izinlerini işaretleyip yeni token oluşturun.
                </li>
                <li>
                  Oluşturduğunuz yeni tokenı aşağıdaki <strong>Access Token</strong> ve <strong>Page Token</strong> alanlarına yapıştırıp <strong>Kaydet</strong>&apos;e basın.
                </li>
              </ol>
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Tüm Sosyal Medya API Bilgileri & Otomasyon Ayarları */}
          <article className="prizma-card p-5 sm:p-6 space-y-5">
            <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
              <div>
                <h2 className="text-lg font-bold text-[#241916]">
                  Canlı Sosyal Medya API Entegrasyonu
                </h2>
                <p className="text-xs text-[#57423C]">
                  Meta Graph API v21 (IG/FB), WhatsApp Duyuru, YouTube, Google İşletme &amp; Webhook
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      autoGenerateOnNewProduct: !settings?.autoGenerateOnNewProduct,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                    settings?.autoGenerateOnNewProduct
                      ? "bg-[#166534]/10 text-[#166534]"
                      : "bg-[#FFF1ED] text-[#57423C]"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Yeni Üründe Üret: {settings?.autoGenerateOnNewProduct ? "Açık" : "Kapalı"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      autoPublishOnNewProduct: !settings?.autoPublishOnNewProduct,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                    settings?.autoPublishOnNewProduct
                      ? "bg-[#973311] text-white"
                      : "bg-[#FFF1ED] text-[#57423C]"
                  }`}
                >
                  Oto-Yayın: {settings?.autoPublishOnNewProduct ? "Açık" : "Kapalı"}
                </button>
              </div>
            </header>

            {/* Instagram & Facebook */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#241916]">Instagram Business API</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        instagram: { ...settings?.instagram, enabled: !settings?.instagram?.enabled },
                      })
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      settings?.instagram?.enabled ? "bg-[#166534] text-white" : "bg-[#FFF1ED] text-[#57423C]"
                    }`}
                  >
                    {settings?.instagram?.enabled ? "Aktif" : "Pasif"}
                  </button>
                </div>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[#57423C]">IG Business Account ID</span>
                  <input
                    type="text"
                    value={settings?.instagram?.accountId || ""}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        instagram: { ...settings?.instagram, accountId: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2 font-mono text-xs text-[#241916]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[#57423C] flex items-center justify-between">
                    <span>Access Token</span>
                    <span className={settings?.instagram?.hasAccessToken ? "text-[#166534]" : "text-[#BA1A1A]"}>
                      {settings?.instagram?.hasAccessToken ? "Kayıtlı ✓" : "Eksik"}
                    </span>
                  </span>
                  <input
                    type="password"
                    value={settings?.instagram?.accessToken || ""}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        instagram: { ...settings?.instagram, accessToken: e.target.value },
                      })
                    }
                    placeholder="Değiştirmek için yeni token girin..."
                    className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2 font-mono text-xs text-[#241916]"
                  />
                </label>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings?.instagram?.publishPost)}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          instagram: { ...settings?.instagram, publishPost: e.target.checked },
                        })
                      }
                    />
                    Post Yayınla
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings?.instagram?.publishStory)}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          instagram: { ...settings?.instagram, publishStory: e.target.checked },
                        })
                      }
                    />
                    Story Yayınla
                  </label>
                </div>
              </div>

              <div className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#241916]">Facebook Sayfa API</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        facebook: { ...settings?.facebook, enabled: !settings?.facebook?.enabled },
                      })
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      settings?.facebook?.enabled ? "bg-[#166534] text-white" : "bg-[#FFF1ED] text-[#57423C]"
                    }`}
                  >
                    {settings?.facebook?.enabled ? "Aktif" : "Pasif"}
                  </button>
                </div>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[#57423C]">Facebook Page ID</span>
                  <input
                    type="text"
                    value={settings?.facebook?.pageId || ""}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        facebook: { ...settings?.facebook, pageId: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2 font-mono text-xs text-[#241916]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[#57423C] flex items-center justify-between">
                    <span>Page / System User Token</span>
                    <span className={settings?.facebook?.hasPageAccessToken ? "text-[#166534]" : "text-[#BA1A1A]"}>
                      {settings?.facebook?.hasPageAccessToken ? "Kayıtlı ✓" : "Eksik"}
                    </span>
                  </span>
                  <input
                    type="password"
                    value={settings?.facebook?.pageAccessToken || ""}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        facebook: { ...settings?.facebook, pageAccessToken: e.target.value },
                      })
                    }
                    placeholder="Değiştirmek için yeni token girin..."
                    className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2 font-mono text-xs text-[#241916]"
                  />
                </label>
              </div>
            </div>

            {/* WhatsApp, YouTube, Google İşletme, Evrensel Webhook */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#241916]">WhatsApp Toplu Duyuru</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        whatsapp: { ...settings?.whatsapp, enabled: !settings?.whatsapp?.enabled },
                      })
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      settings?.whatsapp?.enabled ? "bg-[#166534] text-white" : "bg-[#FFF1ED] text-[#57423C]"
                    }`}
                  >
                    {settings?.whatsapp?.enabled ? "Aktif" : "Pasif"}
                  </button>
                </div>
                <input
                  type="text"
                  value={settings?.whatsapp?.broadcastPhones || ""}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      whatsapp: { ...settings?.whatsapp, broadcastPhones: e.target.value },
                    })
                  }
                  placeholder="905xxxxxxxxx, 905yyyyyyyyy"
                  className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2 font-mono text-xs text-[#241916]"
                />
              </div>

              <div className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#241916]">YouTube &amp; Google İşletme</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        youtube: { ...settings?.youtube, enabled: !settings?.youtube?.enabled },
                        googleBusiness: { ...settings?.googleBusiness, enabled: !settings?.youtube?.enabled },
                      })
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      settings?.youtube?.enabled ? "bg-[#166534] text-white" : "bg-[#FFF1ED] text-[#57423C]"
                    }`}
                  >
                    {settings?.youtube?.enabled ? "Aktif" : "Pasif"}
                  </button>
                </div>
                <input
                  type="url"
                  value={settings?.universalWebhookUrl || ""}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, universalWebhookUrl: e.target.value })
                  }
                  placeholder="Evrensel Make / n8n / Zapier Webhook URL..."
                  className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2 font-mono text-xs text-[#241916]"
                />
              </div>
            </div>
          </article>

          {/* 2. Marka Kimliği ve Ses Tonu */}
          <article className="prizma-card p-5 sm:p-6 space-y-5">
            <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
              <div>
                <h2 className="text-lg font-bold text-[#241916]">Marka Kimliği ve Yazım Anayasası</h2>
                <p className="text-xs text-[#57423C]">
                  İlhan Efe mirası ve İspir doğal üretim ilkeleri doğrultusunda yazım kuralları
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#FFF1ED] text-xs font-semibold text-[#973311]">
                Aktif Profil
              </span>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Marka Adı</span>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs sm:text-sm text-[#241916]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Ana Değer Önerisi</span>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs sm:text-sm text-[#241916]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Hedef Kitle Hitabı</span>
                <div className="flex items-center gap-2">
                  {(["Siz", "Sen"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setAddressing(opt);
                        patchBrandVoice({ addressing: opt });
                      }}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                        addressing === opt ? "bg-[#973311] text-white" : "bg-[#FFF1ED] text-[#57423C]"
                      }`}
                    >
                      {opt === "Siz" ? "Güven Veren (Siz)" : "Samimi (Sen)"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Varsayılan Yazım Tonu</span>
                <div className="flex flex-wrap items-center gap-2">
                  {(["Doğal & Zanaatkâr", "Şeffaf Üretim"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setVoice(opt);
                        patchBrandVoice({ voice: opt });
                      }}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                        voice === opt ? "bg-[#973311] text-white" : "bg-[#FFF1ED] text-[#57423C]"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Instagram &amp; FB Hashtagleri</span>
                <input
                  type="text"
                  value={igTags}
                  onChange={(e) => {
                    setIgTags(e.target.value);
                    patchBrandVoice({ igTags: e.target.value });
                  }}
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 font-mono text-xs text-[#241916]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">YouTube Anahtar Kelimeleri</span>
                <input
                  type="text"
                  value={ytTags}
                  onChange={(e) => {
                    setYtTags(e.target.value);
                    patchBrandVoice({ ytTags: e.target.value });
                  }}
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 font-mono text-xs text-[#241916]"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-semibold text-[#241916]">Anayasa Yasaklı İfadeleri</span>
              <input
                type="text"
                value={forbidden}
                onChange={(e) => {
                  setForbidden(e.target.value);
                  patchBrandVoice({ forbidden: e.target.value });
                }}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs sm:text-sm text-[#241916]"
              />
            </label>
          </article>

          {/* 3. Canlı Product Truth (Ürün Doğruluk Kartı) Düzenleyicisi */}
          <article className="prizma-card p-5 sm:p-6 space-y-4">
            <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
              <div>
                <h2 className="text-lg font-bold text-[#241916] flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#973311]" />
                  Ürün Doğruluk Kartı (Product Truth DB)
                </h2>
                <p className="text-xs text-[#57423C]">
                  Her ürün için AI&apos;ın sadık kalacağı doğrulanmış üretim ve köken kartı
                </p>
              </div>
              <button
                type="button"
                onClick={loadTruthCards}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFF1ED] text-xs font-semibold text-[#241916] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Yenile
              </button>
            </header>

            {truthCards.length > 0 && truthDraft && (
              <div className="space-y-4">
                <select
                  value={selectedTruthId}
                  onChange={(e) => {
                    const found = truthCards.find((c) => c.productId === e.target.value);
                    if (found) {
                      setSelectedTruthId(found.productId);
                      setTruthDraft({ ...found });
                    }
                  }}
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs font-semibold text-[#241916]"
                >
                  {truthCards.map((c) => (
                    <option key={c.productId} value={c.productId}>
                      {c.productName} ({c.verificationStatus})
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="font-semibold text-[#57423C]">Coğrafi Köken</span>
                    <input
                      type="text"
                      value={truthDraft.geographicalOrigin || ""}
                      onChange={(e) => setTruthDraft({ ...truthDraft, geographicalOrigin: e.target.value })}
                      className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold text-[#57423C]">İçindekiler</span>
                    <input
                      type="text"
                      value={truthDraft.ingredients || ""}
                      onChange={(e) => setTruthDraft({ ...truthDraft, ingredients: e.target.value })}
                      className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="font-semibold text-[#57423C]">Doğrulanmış Üretim Yöntemi</span>
                    <textarea
                      rows={2}
                      value={truthDraft.productionMethod || ""}
                      onChange={(e) => setTruthDraft({ ...truthDraft, productionMethod: e.target.value })}
                      className="w-full rounded-lg border border-[#DEC0B8] bg-white px-3 py-2"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#166534]">
                    <ShieldCheck className="w-4 h-4" /> Grup: {truthDraft.productGroup}
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveTruth}
                    disabled={savingTruth}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2C221E] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingTruth ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Doğruluk Kartını Kaydet
                  </button>
                </div>
              </div>
            )}
          </article>

          {/* 4. Görsel Şablon Tercihleri */}
          <article className="prizma-card p-5 sm:p-6 space-y-4">
            <header className="pb-3 border-b border-[#DEC0B8]/40">
              <h2 className="text-lg font-bold text-[#241916]">Varsayılan Görsel Şablon Paleti</h2>
              <p className="text-xs text-[#57423C]">
                PEKEFE Brand Book paletine göre tam görünür afiş temaları
              </p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {templateOptions.map((tpl, idx) => (
                <button
                  key={tpl.title}
                  type="button"
                  onClick={() => setSelectedTemplate(idx)}
                  className={`rounded-2xl bg-[#FFF1ED] p-3 text-left flex flex-col gap-2 transition cursor-pointer ${
                    selectedTemplate === idx ? "ring-2 ring-[#973311]" : "hover:bg-[#F9EAE5]"
                  }`}
                >
                  <img
                    src={tpl.img}
                    alt={tpl.title}
                    className="w-full h-40 object-contain rounded-xl bg-white"
                  />
                  <span className="text-xs font-semibold text-[#241916]">{tpl.title}</span>
                </button>
              ))}
            </div>
          </article>
        </div>

        {/* Right 4 Cols: Canlı Özet & Save */}
        <aside className="lg:col-span-4 prizma-card p-5 sm:p-6 space-y-5 sticky top-24">
          <header className="pb-3 border-b border-[#DEC0B8]/40">
            <span className="block text-xs font-semibold text-[#973311]">Canlı Özet</span>
            <h2 className="text-lg font-bold text-[#241916] mt-0.5">PEKEFE Kuralları &amp; API</h2>
          </header>

          <dl className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between py-1">
              <dt className="text-[#57423C]">Instagram Token</dt>
              <dd className={`font-semibold ${settings?.instagram?.hasAccessToken ? "text-[#166534]" : "text-[#BA1A1A]"}`}>
                {settings?.instagram?.hasAccessToken ? "Kayıtlı" : "Eksik"}
              </dd>
            </div>
            <div className="flex items-center justify-between py-1">
              <dt className="text-[#57423C]">Facebook Token</dt>
              <dd className={`font-semibold ${settings?.facebook?.hasPageAccessToken ? "text-[#166534]" : "text-[#BA1A1A]"}`}>
                {settings?.facebook?.hasPageAccessToken ? "Kayıtlı" : "Eksik"}
              </dd>
            </div>
            <div className="flex items-center justify-between py-1">
              <dt className="text-[#57423C]">Aktif Kanallar</dt>
              <dd className="font-mono font-semibold text-[#241916] tabular-nums">
                {activeChannelCount} / 5
              </dd>
            </div>
            <div className="flex items-center justify-between py-1">
              <dt className="text-[#57423C]">Hitap / Ton</dt>
              <dd className="font-semibold text-[#241916]">
                {addressing} · {voice}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl bg-[#FFF1ED] p-4 space-y-1.5">
            <span className="block text-xs font-semibold text-[#57423C]">Anayasa Örneği</span>
            <p className="text-xs text-[#241916] leading-relaxed">
              &ldquo;İspir&apos;in nemsiz yayla güneşinde yoğunlaşan Dut Gün Pekmezi, yüksek ateşe
              değmediği için açık kehribar rengini ve taze meyve aromasını korur.&rdquo;
            </p>
          </div>

          <button
            type="button"
            onClick={onSaveSettings}
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-sm font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "Kaydediliyor..." : "Tüm API & Marka Ayarlarını Kaydet"}</span>
          </button>
        </aside>
      </section>
    </div>
  );
}
