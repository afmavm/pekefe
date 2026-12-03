"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

interface SocialAnalyticsTabProps {
  onRetryPublish: (packId: string, target: string) => void;
  publishingKey: string | null;
}

export default function SocialAnalyticsTab({ onRetryPublish, publishingKey }: SocialAnalyticsTabProps) {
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
      toast.error("Bağlantı hatası.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading && !report) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" /> Gerçek Meta API verileri ve yayın logları sorgulanıyor...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Bağlantı Sağlığı Kartları */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-black text-[#493326] flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#C58B32]" />
          Gerçek Performans Analitiği &amp; Yayın Denetim Logları
        </h3>
        <button
          onClick={loadAnalytics}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#493326] text-[#F2EBDD] text-xs font-bold hover:bg-[#36241a] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Canlı Yenile
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Instagram */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-black text-[#292A28]">Instagram ({report?.connections?.instagram?.username || "@pekefe.ispir"})</span>
            {report?.connections?.instagram?.connected ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" /> Bağlı
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                <AlertCircle className="w-3 h-3" /> Veri Yok
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-600">{report?.connections?.instagram?.statusMessage}</p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="bg-[#F2EBDD]/50 rounded-xl p-2.5">
              <p className="text-[10px] text-slate-500">Takipçi</p>
              <p className="text-base font-black text-[#493326]">
                {report?.connections?.instagram?.followersCount ?? "—"}
              </p>
            </div>
            <div className="bg-[#F2EBDD]/50 rounded-xl p-2.5">
              <p className="text-[10px] text-slate-500">Gönderi</p>
              <p className="text-base font-black text-[#493326]">
                {report?.connections?.instagram?.mediaCount ?? "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Facebook */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-black text-[#292A28]">{report?.connections?.facebook?.pageName || "Facebook Sayfa"}</span>
            {report?.connections?.facebook?.connected ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" /> Bağlı
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                <AlertCircle className="w-3 h-3" /> Veri Yok
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-600">{report?.connections?.facebook?.statusMessage}</p>
          <div className="bg-[#F2EBDD]/50 rounded-xl p-2.5">
            <p className="text-[10px] text-slate-500">Sayfa Takipçisi</p>
            <p className="text-base font-black text-[#493326]">
              {report?.connections?.facebook?.followersCount ?? "—"}
            </p>
          </div>
        </div>

        {/* WhatsApp & Veri Dürüstlüğü Notu */}
        <div className="bg-[#F2EBDD]/50 border border-[#B69A76]/40 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 font-black text-[#493326]">
            <Info className="w-4 h-4 text-[#C58B32]" />
            Veri Şeffaflığı Garantisi
          </div>
          <p className="text-[11px] text-[#292A28]/80 leading-relaxed">
            Bu ekranda yalnızca platform API&apos;lerinden <strong>gerçek zamanlı alınan veriler</strong> gösterilir. API bağlantısı olmayan kanallar için tahmini veya sahte istatistik üretilmez.
          </p>
          <p className="text-[10px] text-slate-600">
            API Dışı Kanallar: {(report?.unavailablePlatforms || []).map((u: any) => u.name).join(", ")}
          </p>
        </div>
      </div>

      {/* Gerçek Gönderi Performansı & Öneriler */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <h4 className="text-xs font-black text-[#493326] uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#C58B32]" />
            Gerçek Gönderi Performansı (Instagram &amp; Facebook)
          </h4>
          {!report?.recentRealPosts?.length ? (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
              Bağlı hesaplardan henüz gerçek gönderi metriği dönmedi veya API izni kısıtlı.
            </div>
          ) : (
            <div className="space-y-2">
              {report.recentRealPosts.map((p: any) => (
                <div key={p.id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase text-[#C58B32]">{p.platform}</span>
                    <p className="font-bold text-slate-900 truncate">{p.title}</p>
                    <p className="text-[10px] text-slate-500">{new Date(p.createdAt).toLocaleString("tr-TR")}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-bold text-slate-700">
                    <span>❤️ {p.likes ?? "—"}</span>
                    <span>💬 {p.comments ?? "—"}</span>
                    {p.shares !== null && <span>🔁 {p.shares}</span>}
                    {p.permalink && (
                      <a href={p.permalink} target="_blank" rel="noreferrer" className="text-[#493326] hover:text-[#C58B32]">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Gelecek İçerik Önerileri */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <h4 className="text-xs font-black text-[#493326] uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C58B32]" />
            Performans Bazlı İçerik Önerileri
          </h4>
          <div className="space-y-2 text-xs text-slate-700">
            {(report?.recommendations || []).map((rec: string, i: number) => (
              <div key={i} className="p-3 rounded-xl bg-[#F2EBDD]/40 border border-[#B69A76]/30 leading-relaxed">
                {rec}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Yayın Hata & Başarı Logları (Yeniden Dene Desteğiyle) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <h4 className="text-xs font-black text-[#493326] uppercase tracking-wider">
          Yayınlama Denetim &amp; Hata Logları (Son 30 İşlem)
        </h4>
        {!report?.publishLogs?.length ? (
          <p className="text-xs text-slate-500 py-4 text-center">Henüz kayıtlı yayın logu bulunmuyor.</p>
        ) : (
          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {report.publishLogs.map((log: any) => (
              <div
                key={log.id}
                className="border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {log.status === "published" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded font-bold">
                    {log.platform}
                  </span>
                  <span className="text-slate-800 truncate">{log.message}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] text-slate-400">
                    {log.at ? new Date(log.at).toLocaleString("tr-TR") : ""}
                  </span>
                  {log.status === "failed" && log.packId && (
                    <button
                      disabled={publishingKey === `${log.packId}:${log.platform}`}
                      onClick={() => onRetryPublish(log.packId, log.platform)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-bold text-[11px] cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3 h-3" /> Yeniden Dene
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
