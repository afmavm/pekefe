"use client";

import { useEffect, useState } from "react";
import { Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";

interface PrizmaAnalyticsPageProps {
  packs: any[];
  onPublishTarget: (
    packId: string,
    target: "instagramPost" | "instagramStory" | "facebookPost" | "whatsapp" | "youtube" | "googleBusiness" | "all"
  ) => Promise<void> | void;
  publishingKey: string | null;
}

type DateRange = "7d" | "30d" | "campaign";

export default function PrizmaAnalyticsPage({
  packs,
  onPublishTarget,
  publishingKey,
}: PrizmaAnalyticsPageProps) {
  const [range, setRange] = useState<DateRange>("30d");
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/social-media/analytics", { cache: "no-store" });
      if (res.ok) {
        setReport(await res.json());
      } else {
        toast.error("Analitik verileri alınamadı.");
      }
    } catch {
      toast.error("Meta API bağlantı hatası.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const igConnected = Boolean(report?.connections?.instagram?.connected);
  const fbConnected = Boolean(report?.connections?.facebook?.connected);
  const igFollowers = Number(report?.connections?.instagram?.followersCount || 0);
  const igReach = Number(report?.connections?.instagram?.reach || report?.summary?.totalReach || 0);
  const fbReach = Number(report?.connections?.facebook?.reach || 0);
  const totalReach = igReach + fbReach;
  const publishedCount = Number(report?.summary?.publishedCount || 0);
  const logs: any[] = Array.isArray(report?.logs) ? report.logs : [];

  const channelBars = [
    {
      name: "Instagram",
      detail: igConnected
        ? `${igReach.toLocaleString("tr-TR")} erişim · ${igFollowers.toLocaleString("tr-TR")} takipçi`
        : report?.connections?.instagram?.statusMessage || "Token bağlı değil",
      pct: totalReach > 0 ? Math.max(12, Math.round((igReach / Math.max(totalReach, 1)) * 100)) : igConnected ? 60 : 8,
      barCls: "bg-[#973311]",
    },
    {
      name: "Facebook",
      detail: fbConnected
        ? `${fbReach.toLocaleString("tr-TR")} erişim`
        : report?.connections?.facebook?.statusMessage || "Sayfa bağlantısı bekleniyor",
      pct: totalReach > 0 ? Math.max(8, Math.round((fbReach / Math.max(totalReach, 1)) * 100)) : fbConnected ? 40 : 6,
      barCls: "bg-[#005C7A]",
    },
    {
      name: "YouTube",
      detail: `${(packs || []).length} Shorts senaryosu hazır`,
      pct: (packs || []).length > 0 ? 35 : 5,
      barCls: "bg-[#B84A27]",
    },
    {
      name: "X (Twitter)",
      detail: `${(packs || []).length} flood taslağı hazır`,
      pct: (packs || []).length > 0 ? 28 : 5,
      barCls: "bg-[#2C221E]",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header + Timeframe Pills */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-[40px] font-bold text-[#241916] leading-tight">
            Performans ve Etkileşim Analitiği
          </h1>
          <p className="text-sm sm:text-base text-[#57423C]">
            PEKEFE ürünlerinin Instagram, X, Facebook ve YouTube kanallarındaki canlı erişim,
            bağlantı durumu ve yayın logları.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-end">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/50">
            {(
              [
                { id: "7d", label: "Son 7 Gün" },
                { id: "30d", label: "Son 30 Gün" },
                { id: "campaign", label: "Hasat Sezonu" },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  range === r.id ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C] hover:text-[#241916]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2C221E] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            Canlı Yenile
          </button>
        </div>
      </section>

      {/* Top 4 KPI Cards (Real Meta / DB data) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="prizma-card p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold text-[#57423C]">Toplam Canlı Erişim</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-prizma-display text-2xl sm:text-3xl font-bold text-[#241916] tabular-nums">
              {loading && !report ? "..." : totalReach.toLocaleString("tr-TR")}
            </span>
            <span className="font-mono text-xs text-[#166534]">
              {igConnected || fbConnected ? "Meta API" : "Bağlı değil"}
            </span>
          </div>
        </article>

        <article className="prizma-card p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold text-[#57423C]">Instagram Takipçi</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-prizma-display text-2xl sm:text-3xl font-bold text-[#241916] tabular-nums">
              {loading && !report ? "..." : igFollowers.toLocaleString("tr-TR")}
            </span>
            <span className="font-mono text-xs text-[#57423C]">
              {report?.connections?.instagram?.username || "@pekefe.ispir"}
            </span>
          </div>
        </article>

        <article className="prizma-card p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold text-[#57423C]">Yayınlanan / Hazır Paket</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-prizma-display text-2xl sm:text-3xl font-bold text-[#241916] tabular-nums">
              {publishedCount} / {(packs || []).length}
            </span>
            <span className="font-mono text-xs text-[#166534]">Canlı Kayıt</span>
          </div>
        </article>

        <article className="prizma-card p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-semibold text-[#57423C]">En Güçlü Kanal</span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-prizma-display text-2xl sm:text-3xl font-bold text-[#973311]">
              {igConnected ? "Instagram" : fbConnected ? "Facebook" : "Hazırlık"}
            </span>
            <span className="font-mono text-xs text-[#57423C]">
              {igConnected ? "Bağlı" : "Token Bekler"}
            </span>
          </div>
        </article>
      </section>

      {/* Channel Comparison + Top Content */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <article className="lg:col-span-7 prizma-card p-5 sm:p-6 flex flex-col justify-between gap-5">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#241916]">Kanal Bazlı Erişim ve Hazırlık</h2>
              <p className="text-xs text-[#57423C]">
                Dönem filtresi: {range === "7d" ? "Son 7 Gün" : range === "30d" ? "Son 30 Gün" : "Hasat Sezonu"}
              </p>
            </div>
            <span className="text-xs font-semibold text-[#57423C]">4 Ana Kanal</span>
          </header>

          <div className="space-y-4">
            {channelBars.map((ch) => (
              <div key={ch.name} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#241916]">{ch.name}</span>
                  <span className="font-mono text-[#57423C] tabular-nums">{ch.detail}</span>
                </div>
                <div className="w-full h-3 rounded-full bg-[#FFF1ED] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${ch.barCls}`}
                    style={{ width: `${Math.min(100, Math.max(4, ch.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="lg:col-span-5 prizma-card p-5 sm:p-6 space-y-4">
          <header>
            <h2 className="text-lg font-bold text-[#241916]">En Güncel PEKEFE Paketleri</h2>
            <p className="text-xs text-[#57423C]">Katalogda yayına hazır ilk 3 içerik seti</p>
          </header>

          <div className="space-y-3">
            {(packs || []).slice(0, 3).map((pk) => (
              <div
                key={pk.id}
                className="rounded-xl bg-[#FFF1ED] p-3 flex items-center gap-3"
              >
                <img
                  src={`/api/social-media/visual?packId=${encodeURIComponent(pk.id)}&format=ig-post&v=0`}
                  alt={pk.productName}
                  className="w-14 h-16 rounded-lg object-contain shrink-0 bg-white p-0.5"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-[#241916] truncate">{pk.productName}</p>
                  <span className="text-[11px] font-medium text-[#57423C]">
                    4 Kanal Hazır · {pk.approvalStatus || "taslak"}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-[#166534] shrink-0">
                  Hazır
                </span>
              </div>
            ))}
            {(packs || []).length === 0 && (
              <p className="text-xs text-[#57423C] py-6 text-center">
                Henüz kayıtlı içerik paketi yok.
              </p>
            )}
          </div>
        </article>
      </section>

      {/* Audit Logs Table */}
      <section className="prizma-card p-5 sm:p-6 space-y-4">
        <header>
          <h2 className="text-lg font-bold text-[#241916]">Son Yayınlar &amp; Denetim Logları</h2>
          <p className="text-xs text-[#57423C]">
            Gerçekleşen yayın denemeleri ve API durum kayıtları
          </p>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DEC0B8]/60 text-xs font-semibold text-[#57423C]">
                <th className="py-3 pr-4">İçerik / Ürün</th>
                <th className="py-3 px-4">Kanal</th>
                <th className="py-3 px-4">Durum</th>
                <th className="py-3 px-4">Zaman</th>
                <th className="py-3 pl-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DEC0B8]/30 text-xs sm:text-sm">
              {logs.length > 0 ? (
                logs.slice(0, 10).map((log, i) => (
                  <tr key={log.id || i}>
                    <td className="py-3 pr-4 font-semibold text-[#241916]">
                      {log.productName || log.packId}
                    </td>
                    <td className="py-3 px-4 capitalize text-[#57423C]">{log.platform || "all"}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          log.success
                            ? "bg-[#166534]/10 text-[#166534]"
                            : "bg-[#FFDAD6] text-[#BA1A1A]"
                        }`}
                      >
                        {log.success ? "Başarılı" : log.error || "Hata"}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#57423C] tabular-nums">
                      {log.timestamp
                        ? new Date(log.timestamp).toLocaleString("tr-TR")
                        : "—"}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      {!log.success && log.packId && (
                        <button
                          type="button"
                          onClick={() => {
                            const tgt =
                              log.platform === "instagramPost" ||
                              log.platform === "instagramStory" ||
                              log.platform === "facebookPost" ||
                              log.platform === "whatsapp" ||
                              log.platform === "youtube" ||
                              log.platform === "googleBusiness"
                                ? log.platform
                                : "all";
                            onPublishTarget(log.packId, tgt);
                          }}
                          disabled={publishingKey === `${log.packId}:${log.platform || "all"}`}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFF1ED] text-[#973311] text-xs font-semibold cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" /> Tekrar Dene
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-[#57423C]">
                    Henüz canlı yayın logu bulunmuyor. İçerik Stüdyosu&apos;ndan bir paylaşım gönderdiğinizde kayıtlar burada listelenir.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
