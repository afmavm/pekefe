"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import PrizmaShell from "@/modules/social-studio/PrizmaShell";
import PrizmaContentStudioPage from "@/modules/social-studio/PrizmaContentStudioPage";
import PrizmaAiGeneratorPage from "@/modules/social-studio/PrizmaAiGeneratorPage";
import PrizmaCalendarPage from "@/modules/social-studio/PrizmaCalendarPage";
import PrizmaCampaignKitTab from "@/modules/social-studio/PrizmaCampaignKitTab";
import PrizmaBrandSettingsPage from "@/modules/social-studio/PrizmaBrandSettingsPage";
import PrizmaAnalyticsPage from "@/modules/social-studio/PrizmaAnalyticsPage";
import PrizmaAiHubTab from "@/modules/social-studio/PrizmaAiHubTab";
import { downloadJson, PrizmaPageId } from "@/modules/social-studio/types";

type PublishTarget =
  | "instagramPost"
  | "instagramStory"
  | "facebookPost"
  | "whatsapp"
  | "youtube"
  | "googleBusiness"
  | "all";

export default function AdminSocialMediaPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState<PrizmaPageId>("studio");

  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedTone, setSelectedTone] = useState<"viral" | "heritage" | "promo" | "luxury" | "ugc">("viral");
  const [selectedPillar, setSelectedPillar] = useState<"product_spotlight" | "educational" | "brand_story" | "campaign_sales">("product_spotlight");
  const [selectedAudience, setSelectedAudience] = useState("Segment A: Doğal Sofra & Aile Alıcısı");
  const [publishGoal, setPublishGoal] = useState("Kaydetme + Yorum Tetikleme & pekefe.com Trafiği");
  const [customBrief, setCustomBrief] = useState(
    "Erzurum İspir'de yüksek ateşte yakılmadan güneşte yoğunlaşan %0 ilave şekerli Dut Gün Pekmezi ve keten bezde kurutulan Yaprak Dut Pestili."
  );
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [publishingKey, setPublishingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [settings, setSettings] = useState<any>({
    enabled: true,
    autoGenerateOnNewProduct: true,
    autoPublishOnNewProduct: false,
    universalWebhookUrl: "",
    instagram: {
      enabled: false,
      accountId: "",
      accessToken: "",
      hasAccessToken: false,
      publishPost: true,
      publishStory: false,
    },
    facebook: {
      enabled: false,
      pageId: "",
      pageAccessToken: "",
      hasPageAccessToken: false,
    },
    whatsapp: { enabled: false, broadcastPhones: "" },
    youtube: { enabled: false, channelHandle: "@pekefeispir", webhookUrl: "" },
    googleBusiness: { enabled: false, locationName: "PEKEFE İspir Yöresel Ürünler", webhookUrl: "" },
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/social-media", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.settings) {
          setSettings((prev: any) => ({
            ...prev,
            ...json.settings,
            instagram: {
              ...prev.instagram,
              ...(json.settings.instagram || {}),
              accessToken: "",
            },
            facebook: {
              ...prev.facebook,
              ...(json.settings.facebook || {}),
              pageAccessToken: "",
            },
          }));
        }
        if (json.products?.length && !selectedProductId) {
          setSelectedProductId(json.products[0].id);
        }
        if (json.packs?.length && !selectedPackId) {
          setSelectedPackId(json.packs[0].id);
        }
      }
    } catch {
      toast.error("Prizma stüdyo verileri yüklenemedi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const packs: any[] = data?.packs || [];
  const products: any[] = data?.products || [];

  const activePack = useMemo(() => {
    return packs.find((p) => p.id === selectedPackId) || packs[0] || null;
  }, [packs, selectedPackId]);

  const handleGenerate = async (productIdOverride?: string, briefOverride?: string) => {
    const pid = productIdOverride || selectedProductId;
    if (!pid) {
      toast.error("Lütfen bir PEKEFE ürünü seçin.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          productId: pid,
          tone: selectedTone,
          pillar: selectedPillar,
          targetAudience: selectedAudience,
          publishGoal,
          customBrief: briefOverride ?? customBrief,
        }),
      });
      const json = await res.json();
      if (res.ok && json.pack) {
        toast.success(
          `${json.pack.productName} için içerik üretildi (${json.pack.modelUsed || "Akıllı Motor"} · Erişim: ${
            json.pack.algorithmReport?.totalScore ?? 90
          }/100)!`
        );
        await loadData();
        setSelectedPackId(json.pack.id);
      } else {
        toast.error(json.error || "İçerik paketi üretilemedi.");
      }
    } catch {
      toast.error("Üretim isteğinde bağlantı hatası oluştu.");
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async (packId: string, target: PublishTarget) => {
    const key = `${packId}:${target}`;
    setPublishingKey(key);
    try {
      const targetPack = packs.find((p) => p.id === packId);
      const currentStatus = String(targetPack?.approvalStatus || "AI_GENERATED").toUpperCase();

      // Admin doğrudan Yayınla butonuna bastıysa ve Guardrail temizse önce APPROVED yap
      if (!["APPROVED", "SCHEDULED", "PUBLISHED", "FAILED"].includes(currentStatus)) {
        const approveRes = await fetch("/api/admin/social-media", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "set-workflow",
            packId,
            approvalStatus: "APPROVED",
          }),
        });
        if (!approveRes.ok) {
          const errJ = await approveRes.json().catch(() => ({}));
          toast.error(errJ.error || "Marka Anayasası onayı geçilemedi.");
          return;
        }
      }

      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish", packId, target }),
      });
      const json = await res.json();
      if (res.ok) {
        const resultsObj = json.results || {};
        const anyFailed = Object.values(resultsObj).find((r: any) => r && r.ok === false) as any;
        if (anyFailed) {
          toast.error(anyFailed.error || "Hedef platform API ayarını kontrol edin.");
        } else {
          toast.success("Yayın isteği başarıyla gönderildi!");
        }
        await loadData();
      } else {
        toast.error(json.error || "Yayın başarısız.");
      }
    } catch {
      toast.error("Yayın sırasında hata oluştu.");
    } finally {
      setPublishingKey(null);
    }
  };

  const handleDeletePack = async (packId: string) => {
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete-pack", packId }),
      });
      if (res.ok) {
        toast.success("Paket silindi.");
        if (selectedPackId === packId) setSelectedPackId(null);
        await loadData();
      } else {
        toast.error("Paket silinemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    }
  };

  const handleSavePackPatch = async (packId: string, patch: any) => {
    const res = await fetch("/api/admin/social-media", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update-pack", packId, patch }),
    });
    if (!res.ok) {
      throw new Error("Update failed");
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
        toast.success("Tüm API & Marka Anayasası ayarları kaydedildi!");
        await loadData();
      } else {
        const j = await res.json().catch(() => ({}));
        toast.error(j.error || "Ayarlar kaydedilemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  const handleExportAll = () => {
    downloadJson("pekefe-prizma-studyosu-tam-yedek.json", {
      exportedAt: new Date().toISOString(),
      studio: "Prizma — PEKEFE Çok Kanallı Sosyal Medya Stüdyosu",
      brandVoice: "Doğal & Zanaatkâr",
      totalPacks: packs.length,
      packs,
    });
    toast.success("Tüm Prizma stüdyo paketleri JSON olarak indirildi!");
  };

  if (loading && !data) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3 text-sm font-semibold text-[#57423C]">
        <Loader2 className="w-6 h-6 animate-spin text-[#973311]" />
        <span>Prizma Stüdyo yükleniyor...</span>
      </div>
    );
  }

  return (
    <PrizmaShell
      activePage={activePage}
      onSelectPage={setActivePage}
      brandVoiceLabel={data?.settings?.brandVoice?.voice || "Doğal & Zanaatkâr"}
      onExportAll={handleExportAll}
    >
      {activePage === "studio" && (
        <PrizmaContentStudioPage
          products={products}
          packs={packs}
          activePack={activePack}
          selectedProductId={selectedProductId}
          onSelectProductId={setSelectedProductId}
          onSelectPackId={setSelectedPackId}
          selectedTone={selectedTone}
          onSelectTone={setSelectedTone}
          selectedPillar={selectedPillar}
          onSelectPillar={setSelectedPillar}
          selectedAudience={selectedAudience}
          onChangeAudience={setSelectedAudience}
          publishGoal={publishGoal}
          onChangePublishGoal={setPublishGoal}
          customBrief={customBrief}
          onChangeCustomBrief={setCustomBrief}
          onGenerate={() => handleGenerate()}
          generating={generating}
          onPublishTarget={handlePublish}
          publishingKey={publishingKey}
          onDeletePack={handleDeletePack}
          onSavePackPatch={handleSavePackPatch}
          onNavigatePage={setActivePage}
          aiCapabilities={data?.aiCapabilities}
        />
      )}

      {activePage === "ai-generator" && (
        <PrizmaAiGeneratorPage
          products={products}
          activePack={activePack}
          selectedProductId={selectedProductId}
          onSelectProductId={setSelectedProductId}
          onGenerateTextPack={async (pid, brief) => handleGenerate(pid, brief)}
          generatingText={generating}
          onRefreshData={loadData}
          onNavigatePage={setActivePage}
        />
      )}

      {activePage === "calendar" && (
        <PrizmaCalendarPage
          packs={packs}
          onRefreshData={loadData}
          onPublishTarget={handlePublish}
          publishingKey={publishingKey}
          onSelectPackForStudio={(packId) => setSelectedPackId(packId)}
          onNavigatePage={setActivePage}
        />
      )}

      {activePage === "campaign-kit" && (
        <PrizmaCampaignKitTab
          products={products}
          packs={packs}
          onGenerateForProduct={(pid) => handleGenerate(pid)}
          generating={generating}
        />
      )}

      {activePage === "brand-settings" && (
        <PrizmaBrandSettingsPage
          settings={settings}
          onChangeSettings={setSettings}
          onSaveSettings={handleSaveSettings}
          saving={saving}
          packs={packs}
        />
      )}

      {activePage === "analytics" && (
        <PrizmaAnalyticsPage
          packs={packs}
          onPublishTarget={handlePublish}
          publishingKey={publishingKey}
        />
      )}

      {activePage === "ai-hub" && (
        <PrizmaAiHubTab
          aiCapabilities={data?.aiCapabilities}
          brandBrain={data?.brandBrain}
          brandVoice={data?.settings?.brandVoice}
          onRefreshData={loadData}
        />
      )}
    </PrizmaShell>
  );
}
