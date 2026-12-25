"use client";

import { useState } from "react";
import {
  CalendarClock,
  Check,
  Copy,
  Loader2,
  Play,
  Save,
  Sparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import PrizmaCalendarPage from "./PrizmaCalendarPage";
import PrizmaAnalyticsPage from "./PrizmaAnalyticsPage";
import { PrizmaPageId, PublishTarget } from "./types";

interface PrizmaAutopilotHubProps {
  packs: any[];
  settings: any;
  onChangeSettings: (next: any) => void;
  onRefreshData: () => Promise<void>;
  onPublishTarget: (packId: string, target: PublishTarget) => Promise<void> | void;
  publishingKey: string | null;
  onSelectPackForStudio: (packId: string) => void;
  onNavigatePage: (page: PrizmaPageId) => void;
}

const WEEK_DAYS = [
  { id: 1, short: "Pzt" },
  { id: 2, short: "Sal" },
  { id: 3, short: "Çar" },
  { id: 4, short: "Per" },
  { id: 5, short: "Cum" },
  { id: 6, short: "Cmt" },
  { id: 0, short: "Paz" },
];

const PRIME_PRESETS = ["09:30", "12:15", "18:00", "19:30", "21:00"];

export default function PrizmaAutopilotHub({
  packs,
  settings,
  onChangeSettings,
  onRefreshData,
  onPublishTarget,
  publishingKey,
  onSelectPackForStudio,
  onNavigatePage,
}: PrizmaAutopilotHubProps) {
  const [subTab, setSubTab] = useState<"calendar" | "analytics">("calendar");
  const [autoFilling, setAutoFilling] = useState(false);
  const [runningCron, setRunningCron] = useState(false);
  const [savingRules, setSavingRules] = useState(false);
  const [copiedCron, setCopiedCron] = useState(false);

  const ap = settings?.autopilot || {
    enabled: false,
    daysOfWeek: [2, 4, 6],
    primeTimes: ["12:15", "19:30"],
    autoApprovePassingPacks: false,
    minAlgorithmScore: 85,
    channels: {
      instagramPost: true,
      instagramCarousel: false,
      instagramStory: true,
      facebookPost: true,
      whatsapp: false,
      youtube: false,
      googleBusiness: false,
    },
  };

  const patchAutopilot = (nextAp: Record<string, any>) => {
    onChangeSettings({
      ...settings,
      autopilot: {
        ...ap,
        ...nextAp,
      },
    });
  };

  const toggleDay = (dayId: number) => {
    const exists = (ap.daysOfWeek || []).includes(dayId);
    const nextDays = exists
      ? ap.daysOfWeek.filter((d: number) => d !== dayId)
      : [...(ap.daysOfWeek || []), dayId];
    patchAutopilot({ daysOfWeek: nextDays.length ? nextDays : [2, 4, 6] });
  };

  const toggleTime = (tm: string) => {
    const exists = (ap.primeTimes || []).includes(tm);
    const nextTimes = exists
      ? ap.primeTimes.filter((t: string) => t !== tm)
      : [...(ap.primeTimes || []), tm];
    patchAutopilot({ primeTimes: nextTimes.length ? nextTimes : ["19:30"] });
  };

  const handleSaveRules = async () => {
    setSavingRules(true);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save-autopilot", autopilot: ap }),
      });
      if (res.ok) {
        toast.success("Otopilot yayın kuralları kaydedildi!");
        await onRefreshData();
      } else {
        toast.error("Otopilot kuralları kaydedilemedi.");
      }
    } finally {
      setSavingRules(false);
    }
  };

  const handleAutoFillWeek = async () => {
    setAutoFilling(true);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "auto-fill-week",
          daysOfWeek: ap.daysOfWeek,
          primeTimes: ap.primeTimes,
          count: Math.max(3, (ap.daysOfWeek || []).length),
          generateMissing: true,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(
          `${json.scheduledCount || 0} slot planlandı (${json.generatedCount || 0} yeni AI paket üretildi)!`
        );
        await onRefreshData();
      } else {
        toast.error(json.error || "Haftalık plan doldurulamadı.");
      }
    } catch {
      toast.error("Haftalık otomatik doldurma sırasında hata oluştu.");
    } finally {
      setAutoFilling(false);
    }
  };

  const handleRunCronNow = async () => {
    setRunningCron(true);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run-cron-now" }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(
          `Cron çalıştı: ${json.dueCount || 0} bekleyen, ${json.publishedCount || 0} yayınlandı!`
        );
        await onRefreshData();
      } else {
        toast.error(json.error || "Cron çalıştırılamadı.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setRunningCron(false);
    }
  };

  const cpanelCronCmd = `curl -s "https://www.pekefe.com/api/social-media/cron?key=CRON_ANAHTARINIZ" > /dev/null 2>&1`;

  return (
    <div className="space-y-6">
      {/* Otopilot Kontrol Merkezi Kartı */}
      <section className="prizma-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#DEC0B8]/40">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#973311]" />
              <h2 className="text-xl font-bold text-[#241916]">Akıllı Otopilot &amp; Haftalık Yayın Kuyruğu</h2>
            </div>
            <p className="text-xs text-[#57423C]">
              Marka Anayasası&apos;ndan geçen yüksek skorlu içerikleri belirlediğiniz gün ve prime-time saatlerinde otomatik planlar ve yayınlar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAutoFillWeek}
              disabled={autoFilling}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {autoFilling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{autoFilling ? "Takvim Dolduruluyor..." : "7 Günlük Takvimi AI ile Doldur"}</span>
            </button>

            <button
              type="button"
              onClick={handleRunCronNow}
              disabled={runningCron}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2C221E] hover:bg-[#241916] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {runningCron ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>Zamanı Gelenleri Şimdi Yayınla</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Yayın Günleri & Saatler */}
          <div className="lg:col-span-6 space-y-3 rounded-2xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#241916]">Yayın Günleri</span>
              <button
                type="button"
                onClick={() => patchAutopilot({ enabled: !ap.enabled })}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                  ap.enabled ? "bg-[#166534] text-white" : "bg-[#FFF1ED] text-[#57423C]"
                }`}
              >
                {ap.enabled ? "Otopilot Açık" : "Otopilot Kapalı"}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {WEEK_DAYS.map((d) => {
                const active = (ap.daysOfWeek || []).includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDay(d.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                      active ? "bg-[#973311] text-white" : "bg-white border border-[#DEC0B8] text-[#57423C]"
                    }`}
                  >
                    {d.short}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-xs font-bold text-[#241916] block">Prime-Time Yayın Saatleri</span>
              <div className="flex flex-wrap gap-1.5">
                {PRIME_PRESETS.map((tm) => {
                  const active = (ap.primeTimes || []).includes(tm);
                  return (
                    <button
                      key={tm}
                      type="button"
                      onClick={() => toggleTime(tm)}
                      className={`px-3 py-1 rounded-full font-mono text-xs font-semibold cursor-pointer ${
                        active ? "bg-[#2C221E] text-white" : "bg-white border border-[#DEC0B8] text-[#57423C]"
                      }`}
                    >
                      {tm}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hedef Kanallar & Kalite Kilidi */}
          <div className="lg:col-span-6 space-y-3 rounded-2xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-4">
            <span className="text-xs font-bold text-[#241916] block">
              Otopilot Hedef Kanalları &amp; Anayasa Güvenliği
            </span>

            <div className="flex flex-wrap gap-2 text-xs">
              {(
                [
                  { key: "instagramPost", label: "Instagram Post" },
                  { key: "instagramCarousel", label: "IG 4'lü Carousel" },
                  { key: "instagramStory", label: "IG Story" },
                  { key: "facebookPost", label: "Facebook Sayfa" },
                  { key: "whatsapp", label: "WhatsApp" },
                  { key: "youtube", label: "YouTube Webhook" },
                  { key: "googleBusiness", label: "Google İşletme" },
                ] as const
              ).map((ch) => (
                <label
                  key={ch.key}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#DEC0B8]/70 cursor-pointer font-medium"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(ap.channels?.[ch.key])}
                    onChange={(e) =>
                      patchAutopilot({
                        channels: { ...(ap.channels || {}), [ch.key]: e.target.checked },
                      })
                    }
                  />
                  <span>{ch.label}</span>
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#241916] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(ap.autoApprovePassingPacks)}
                  onChange={(e) => patchAutopilot({ autoApprovePassingPacks: e.target.checked })}
                />
                <span>Erişim ≥ {ap.minAlgorithmScore || 85} &amp; Anayasa %100 ise oto-onayla</span>
              </label>

              <button
                type="button"
                onClick={handleSaveRules}
                disabled={savingRules}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#973311] text-white text-xs font-semibold cursor-pointer"
              >
                {savingRules ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Kuralları Kaydet
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DEC0B8]/40 text-[11px] text-[#57423C]">
              <span>
                Son Çalışma:{" "}
                <strong className="text-[#241916]">
                  {ap.lastRunAt ? `${new Date(ap.lastRunAt).toLocaleString("tr-TR")} · ${ap.lastRunSummary || ""}` : "Henüz çalıştırılmadı"}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(cpanelCronCmd);
                  setCopiedCron(true);
                  toast.success("cPanel Cron komutu panoya kopyalandı!");
                  setTimeout(() => setCopiedCron(false), 1800);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#DEC0B8] text-[10px] font-mono text-[#241916] cursor-pointer"
              >
                {copiedCron ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                cPanel Cron Kopyala
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Alt Görünüm Seçici: Haftalık Takvim | Canlı Meta Analitiği */}
      <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/50">
        <button
          type="button"
          onClick={() => setSubTab("calendar")}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
            subTab === "calendar" ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C]"
          }`}
        >
          <CalendarClock className="w-3.5 h-3.5 text-[#973311]" />
          Haftalık Yayın Takvimi
        </button>
        <button
          type="button"
          onClick={() => setSubTab("analytics")}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
            subTab === "analytics" ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C]"
          }`}
        >
          Canlı Meta Analitiği &amp; Loglar
        </button>
      </div>

      {subTab === "calendar" ? (
        <PrizmaCalendarPage
          packs={packs}
          onRefreshData={onRefreshData}
          onPublishTarget={onPublishTarget}
          publishingKey={publishingKey}
          onSelectPackForStudio={onSelectPackForStudio}
          onNavigatePage={onNavigatePage}
        />
      ) : (
        <PrizmaAnalyticsPage
          packs={packs}
          onPublishTarget={onPublishTarget}
          publishingKey={publishingKey}
        />
      )}
    </div>
  );
}
