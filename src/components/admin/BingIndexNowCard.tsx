"use client";

import { useState, useEffect } from "react";
import { Globe, Send, RefreshCw, CheckCircle2, AlertCircle, ExternalLink, Clock } from "lucide-react";
import { toast } from "sonner";

interface IndexNowLogEntry {
  id: string;
  urls: string[];
  action: string;
  status: "success" | "skipped" | "error";
  responseCode: number;
  message?: string;
  createdAt: string;
}

export default function BingIndexNowCard() {
  const [configured, setConfigured] = useState(false);
  const [bingVerified, setBingVerified] = useState(false);
  const [logs, setLogs] = useState<IndexNowLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [manualUrl, setManualUrl] = useState("https://www.pekefe.com/");

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/indexnow", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setConfigured(Boolean(data.configured));
        setBingVerified(Boolean(data.bingVerificationConfigured));
        setLogs(Array.isArray(data.logs) ? data.logs : []);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleSubmit = async (mode: "single" | "sitemap") => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "sitemap" ? { mode: "sitemap" } : { mode: "single", url: manualUrl }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        toast.success(data.message || "IndexNow bildirimi gönderildi.");
      } else {
        toast.error(data.message || "IndexNow bildirimi gönderilemedi.");
      }
      fetchStatus();
    } catch {
      toast.error("IndexNow sunucu bağlantı hatası.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Bing, Copilot &amp; IndexNow Merkezi
            </h2>
            <p className="text-xs text-slate-500">
              Canlı robots.txt, sitemap.xml, dinamik llms.txt ve anlık IndexNow URL bildirimi
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
              configured
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
            }`}
          >
            {configured ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            IndexNow Anahtarı: {configured ? "Aktif" : "Eksik (.env)"}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
              bingVerified
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-50 text-slate-600 border-slate-200"
            }`}
          >
            Bing Meta: {bingVerified ? "Aktif" : "Opsiyonel (.env)"}
          </span>
        </div>
      </div>

      {/* Hızlı Canlı Uç Önizleme Linkleri */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        {[
          { label: "robots.txt", href: "/robots.txt", desc: "Bingbot, Copilot & Googlebot" },
          { label: "sitemap.xml", href: "/sitemap.xml", desc: "Dinamik Prisma URL Haritası" },
          { label: "llms.txt", href: "/llms.txt", desc: "Canlı AI / Copilot Rehberi" },
          { label: "indexnow-key.txt", href: "/indexnow-key.txt", desc: "IndexNow Anahtar Doğrulama" },
        ].map((item) => (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-sky-300 hover:bg-sky-50/40 transition"
          >
            <div>
              <p className="text-xs font-extrabold text-slate-800">{item.label}</p>
              <p className="text-[11px] text-slate-500">{item.desc}</p>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </a>
        ))}
      </div>

      {/* Manuel URL ve Toplu Sitemap Bildirimi */}
      <div className="flex flex-col md:flex-row gap-3">
        <input
          type="url"
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          placeholder="https://www.pekefe.com/urun/..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 focus:border-sky-500 outline-none"
        />
        <button
          type="button"
          disabled={submitting || !configured}
          onClick={() => handleSubmit("single")}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          Tek URL Bildir
        </button>
        <button
          type="button"
          disabled={submitting || !configured}
          onClick={() => handleSubmit("sitemap")}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${submitting ? "animate-spin" : ""}`} />
          Tüm Sitemap&apos;i Bing&apos;e Bildir
        </button>
      </div>

      {!configured && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-1">
          <p className="font-bold">IndexNow Aktivasyonu İçin Sunucu `.env` Ayarı:</p>
          <p>
            cPanel üzerindeki <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded">~/pekefe.com/.env</code> dosyasına{" "}
            <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded">INDEXNOW_API_KEY=&lt;32-karakter-anahtar&gt;</code>{" "}
            ve Bing Webmaster Tools&apos;tan aldığınız{" "}
            <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded">BING_SITE_VERIFICATION=...</code>{" "}
            satırlarını ekleyip <code className="font-mono bg-white/80 px-1.5 py-0.5 rounded">pm2 restart pekefe-app --update-env</code> çalıştırın.
          </p>
        </div>
      )}

      {/* Gönderim Geçmişi */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Son IndexNow Bildirim Geçmişi
          </h3>
          <button
            type="button"
            onClick={fetchStatus}
            className="text-xs font-bold text-sky-600 hover:underline cursor-pointer bg-transparent border-none"
          >
            Yenile
          </button>
        </div>

        {loading ? (
          <p className="text-xs text-slate-400 py-3">Yükleniyor...</p>
        ) : logs.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">Henüz IndexNow bildirimi yapılmadı.</p>
        ) : (
          <div className="overflow-x-auto border border-slate-100 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold">
                <tr>
                  <th className="p-2.5">Tarih</th>
                  <th className="p-2.5">İşlem</th>
                  <th className="p-2.5">Durum</th>
                  <th className="p-2.5">Özet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.slice(0, 10).map((log) => (
                  <tr key={log.id}>
                    <td className="p-2.5 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("tr-TR")}
                    </td>
                    <td className="p-2.5 font-mono text-slate-700">{log.action}</td>
                    <td className="p-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          log.status === "success"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {log.status.toUpperCase()} ({log.responseCode})
                      </span>
                    </td>
                    <td className="p-2.5 text-slate-600">{log.message || `${log.urls?.length || 0} URL`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
