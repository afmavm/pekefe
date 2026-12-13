"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";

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
  const [brandName, setBrandName] = useState("PEKEFE");
  const [tagline, setTagline] = useState("Doğanın En Saf Hali • İspir Yöresel Ürünler");
  const [addressing, setAddressing] = useState<"Siz" | "Sen">("Siz");
  const [voice, setVoice] = useState<"Doğal & Zanaatkâr" | "Şeffaf Üretim">("Doğal & Zanaatkâr");
  const [forbidden, setForbidden] = useState(
    "ucuz, şok indirim, yapay aroma, fabrikasyon, glikoz, odun ateşi, bakır kazan"
  );
  const [igTags, setIgTags] = useState("#Pekefe #İspirDutPekmezi #DutPestili #CevizliKöme");
  const [ytTags, setYtTags] = useState(
    "ispir dut pekmezi, gün pekmezi, yaprak dut pestili, cevizli köme, horis"
  );
  const [selectedTemplate, setSelectedTemplate] = useState(0);

  const previewPackId = packs?.[0]?.id;
  const templateOptions = [
    {
      title: "Açık Kehribar Sunum",
      img: previewPackId
        ? `/api/social-media/visual?packId=${encodeURIComponent(previewPackId)}&format=ig-post&v=0`
        : "/pekefe-dut-pekmezi-kavanoz-tr.jpg",
    },
    {
      title: "Keten Bez Sergi",
      img: previewPackId
        ? `/api/social-media/visual?packId=${encodeURIComponent(previewPackId)}&format=fb-post&v=1`
        : "/pekefe-dut-pestili-tr.jpg",
    },
    {
      title: "İspir Yayla Hasadı",
      img: previewPackId
        ? `/api/social-media/visual?packId=${encodeURIComponent(previewPackId)}&format=wa-card&v=2`
        : "/pekefe-cevizli-kome-tr.jpg",
    },
  ];

  const activeChannelCount = [
    settings?.instagram?.enabled,
    settings?.facebook?.enabled,
    settings?.youtube?.enabled,
    settings?.whatsapp?.enabled,
  ].filter(Boolean).length;

  return (
    <div className="space-y-8">
      <section aria-labelledby="settings-heading" className="max-w-3xl space-y-2">
        <h1 id="settings-heading" className="text-3xl sm:text-[40px] font-bold text-[#241916] leading-tight">
          Marka Sesi ve Şablon Ayarları
        </h1>
        <p className="text-sm sm:text-base text-[#57423C] leading-relaxed max-w-prose">
          PEKEFE (pekefe.com) için tüm sosyal medya kanallarında tutarlı kalan yazım dilini,
          otomatik hashtag kurallarını ve kanal API bağlantılarını buradan yönetin.
        </p>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Marka Kimliği ve Ses Tonu */}
          <article className="prizma-card p-5 sm:p-6 space-y-5">
            <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
              <div>
                <h2 className="text-lg font-bold text-[#241916]">Marka Kimliği ve Ses Tonu</h2>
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
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs sm:text-sm text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Ana Değer Önerisi</span>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs sm:text-sm text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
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
                      onClick={() => setAddressing(opt)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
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
                <span className="block text-xs font-semibold text-[#241916]">Varsayılan Yazım Tonu</span>
                <div className="flex flex-wrap items-center gap-2">
                  {(["Doğal & Zanaatkâr", "Şeffaf Üretim"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setVoice(opt)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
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

            <label className="block space-y-1.5">
              <span className="block text-xs font-semibold text-[#241916]">Kaçınılan İfadeler</span>
              <input
                type="text"
                value={forbidden}
                onChange={(e) => setForbidden(e.target.value)}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 text-xs sm:text-sm text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
              />
              <span className="block text-xs text-[#57423C]">
                Yapay zekâ ve Marka Anayasası bu kelimeleri hiçbir PEKEFE taslağında kullanmaz.
              </span>
            </label>
          </article>

          {/* 2. Otomatik Hashtag & Kanal Bağlantı Ayarları */}
          <article className="prizma-card p-5 sm:p-6 space-y-5">
            <header className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
              <div>
                <h2 className="text-lg font-bold text-[#241916]">
                  Otomatik Hashtag &amp; Kanal API Ayarları
                </h2>
                <p className="text-xs text-[#57423C]">
                  Meta Graph API (Instagram / Facebook), WhatsApp ve otomatik yayın otomasyonu
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({
                    ...settings,
                    autoGenerateOnNewProduct: !settings?.autoGenerateOnNewProduct,
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  settings?.autoGenerateOnNewProduct
                    ? "bg-[#166534]/10 text-[#166534]"
                    : "bg-[#FFF1ED] text-[#57423C]"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Yeni Üründe Otomatik Üret: {settings?.autoGenerateOnNewProduct ? "Açık" : "Kapalı"}
              </button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">
                  Instagram &amp; Facebook Etiketleri
                </span>
                <input
                  type="text"
                  value={igTags}
                  onChange={(e) => setIgTags(e.target.value)}
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 font-mono text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">
                  YouTube Shorts Anahtar Kelimeleri
                </span>
                <input
                  type="text"
                  value={ytTags}
                  onChange={(e) => setYtTags(e.target.value)}
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2.5 font-mono text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Instagram Hesap ID</span>
                <input
                  type="text"
                  value={settings?.instagram?.accountId || ""}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      instagram: { ...settings?.instagram, accountId: e.target.value },
                    })
                  }
                  placeholder="IG Business Account ID"
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2 font-mono text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Facebook Sayfa ID</span>
                <input
                  type="text"
                  value={settings?.facebook?.pageId || ""}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      facebook: { ...settings?.facebook, pageId: e.target.value },
                    })
                  }
                  placeholder="FB Page ID"
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2 font-mono text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">
                  Instagram Access Token (Güncellemek için girin)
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
                  placeholder="Mevcut token korunur..."
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2 font-mono text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#241916]">Evrensel Webhook URL</span>
                <input
                  type="url"
                  value={settings?.universalWebhookUrl || ""}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, universalWebhookUrl: e.target.value })
                  }
                  placeholder="https://hook.make.com/..."
                  className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-2 font-mono text-xs text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
                />
              </label>
            </div>
          </article>

          {/* 3. Görsel Şablon Tercihleri */}
          <article className="prizma-card p-5 sm:p-6 space-y-4">
            <header className="pb-3 border-b border-[#DEC0B8]/40">
              <h2 className="text-lg font-bold text-[#241916]">Görsel Şablon Tercihleri</h2>
              <p className="text-xs text-[#57423C]">
                PEKEFE görsellerinde kullanılacak varsayılan kompozisyon dili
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
                    className="w-full h-28 object-cover rounded-xl bg-white"
                  />
                  <span className="text-xs font-semibold text-[#241916]">{tpl.title}</span>
                </button>
              ))}
            </div>
          </article>
        </div>

        {/* Right 4 Cols: Canlı Özet & Save */}
        <aside className="lg:col-span-4 prizma-card p-5 sm:p-6 space-y-5">
          <header className="pb-3 border-b border-[#DEC0B8]/40">
            <span className="block text-xs font-semibold text-[#973311]">Canlı Özet</span>
            <h2 className="text-lg font-bold text-[#241916] mt-0.5">PEKEFE Kuralları</h2>
          </header>

          <dl className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between py-1">
              <dt className="text-[#57423C]">Marka</dt>
              <dd className="font-semibold text-[#241916]">{brandName}</dd>
            </div>
            <div className="flex items-center justify-between py-1">
              <dt className="text-[#57423C]">Hitap</dt>
              <dd className="font-semibold text-[#241916]">{addressing}</dd>
            </div>
            <div className="flex items-center justify-between py-1">
              <dt className="text-[#57423C]">Yazım Tonu</dt>
              <dd className="font-semibold text-[#241916]">{voice}</dd>
            </div>
            <div className="flex items-center justify-between py-1">
              <dt className="text-[#57423C]">Bağlı Kanallar</dt>
              <dd className="font-mono font-semibold text-[#241916] tabular-nums">
                {activeChannelCount} / 4
              </dd>
            </div>
          </dl>

          <div className="rounded-xl bg-[#FFF1ED] p-4 space-y-1.5">
            <span className="block text-xs font-semibold text-[#57423C]">Örnek Çıktı Cümlesi</span>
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
            <span>{saving ? "Kaydediliyor..." : "Ayarları Kaydet"}</span>
          </button>
        </aside>
      </section>
    </div>
  );
}
