"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  History,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  X,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  ExternalLink,
  Code2,
  Link2,
  Copy,
  RotateCw,
  Mail,
  Settings,
  FileText,
  Monitor,
  Smartphone,
  Sparkles,
  Phone,
  MessageCircle,
  ChevronDown,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

interface EmailLog {
  id: string;
  recipient: string;
  subject: string;
  bodyHtml: string;
  eventType: string | null;
  status: string;
  errorMessage: string | null;
  retryCount: number;
  createdAt: string;
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface EmailStats {
  total: number;
  sent: number;
  failed: number;
  pending: number;
}

const EVENT_LABEL_MAP: Record<string, { label: string; badgeClass: string }> = {
  ORDER_RECEIVED: { label: "Sipariş Alındı", badgeClass: "bg-sky-50 text-sky-800 border-sky-200" },
  ORDER_CONFIRMED: { label: "Sipariş Onaylandı", badgeClass: "bg-sky-50 text-sky-800 border-sky-200" },
  CARGO_SHIPPED: { label: "Kargoya Verildi", badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  ORDER_SHIPPED: { label: "Kargoya Verildi", badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  ORDER_STATUS_UPDATED: { label: "Sipariş Durumu", badgeClass: "bg-slate-100 text-slate-700 border-slate-200" },
  ORDER_DELIVERED: { label: "Teslim Edildi", badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  PAYMENT_RECEIVED: { label: "Ödeme Onayı", badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  BANK_TRANSFER_INSTRUCTIONS: { label: "Havale / EFT Talimatı", badgeClass: "bg-amber-50 text-amber-900 border-amber-200" },
  ORDER_CANCELLED: { label: "Sipariş İptal", badgeClass: "bg-rose-50 text-rose-800 border-rose-200" },
  NEWSLETTER_WELCOME: { label: "Bülten Hoş Geldin", badgeClass: "bg-purple-50 text-purple-800 border-purple-200" },
  WELCOME: { label: "Yeni Üyelik", badgeClass: "bg-amber-50 text-amber-900 border-amber-200" },
  FORGOT_PASSWORD: { label: "Parola Sıfırlama", badgeClass: "bg-orange-50 text-orange-800 border-orange-200" },
  PASSWORD_RESET: { label: "Parola Sıfırlama", badgeClass: "bg-orange-50 text-orange-800 border-orange-200" },
  PASSWORD_CHANGED: { label: "Şifre Güncellendi", badgeClass: "bg-orange-50 text-orange-800 border-orange-200" },
  DEALER_APPLIED: { label: "Bayi Başvurusu", badgeClass: "bg-amber-50 text-amber-900 border-amber-200" },
  DEALER_APPROVED: { label: "Bayi Onaylandı", badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  B2B_APPROVED: { label: "Bayi Onaylandı", badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  DEALER_REJECTED: { label: "Bayi Reddedildi", badgeClass: "bg-rose-50 text-rose-800 border-rose-200" },
  MUTABAKAT: { label: "Cari Mutabakat", badgeClass: "bg-teal-50 text-teal-800 border-teal-200" },
  EKSTRE: { label: "Cari Ekstre", badgeClass: "bg-teal-50 text-teal-800 border-teal-200" },
  ABANDONED_CART: { label: "Terk Edilen Sepet", badgeClass: "bg-pink-50 text-pink-800 border-pink-200" },
  REORDER_REMINDER: { label: "Tekrar Sipariş", badgeClass: "bg-amber-50 text-amber-900 border-amber-200" },
  ADMIN_NEW_ORDER: { label: "Yönetici Sipariş", badgeClass: "bg-slate-100 text-slate-700 border-slate-200" },
};

function getEventDisplay(eventType?: string | null) {
  const key = String(eventType || "").trim().toUpperCase();
  if (!key) {
    return { label: "Manuel Gönderim", code: "MANUEL", badgeClass: "bg-slate-100 text-slate-600 border-slate-200" };
  }
  const match = EVENT_LABEL_MAP[key];
  return {
    label: match?.label || key.replace(/_/g, " "),
    code: key,
    badgeClass: match?.badgeClass || "bg-amber-50 text-amber-900 border-amber-200",
  };
}

function isSentStatus(status?: string | null): boolean {
  const s = String(status || "").toUpperCase();
  return s === "SENT" || s === "SUCCESS";
}

function isCorporateFooterLink(href: string): boolean {
  const lower = href.toLowerCase();
  if (lower.startsWith("tel:") || lower.startsWith("mailto:") || lower.includes("wa.me/")) return true;
  try {
    const u = new URL(href);
    const p = u.pathname.replace(/\/+$/, "") || "/";
    return p === "/" || ["/kategoriler", "/hesap", "/teslimat", "/iletisim"].includes(p) && !u.search;
  } catch {
    return false;
  }
}

function getLinkMeta(href: string): { label: string; kind: "cta" | "phone" | "mail" | "whatsapp" | "nav" } {
  const lower = href.toLowerCase();
  if (lower.startsWith("tel:")) return { label: href.replace(/^tel:/i, ""), kind: "phone" };
  if (lower.startsWith("mailto:")) return { label: href.replace(/^mailto:/i, ""), kind: "mail" };
  if (lower.includes("wa.me/")) return { label: "WhatsApp Destek", kind: "whatsapp" };
  if (isCorporateFooterLink(href)) {
    try {
      const p = new URL(href).pathname.replace(/\/+$/, "") || "/";
      const map: Record<string, string> = {
        "/": "Ana Sayfa",
        "/kategoriler": "Mağaza",
        "/hesap": "Hesabım",
        "/teslimat": "Teslimat & İade",
        "/iletisim": "İletişim",
      };
      return { label: map[p] || href, kind: "nav" };
    } catch {}
  }
  return { label: href, kind: "cta" };
}

function isLegacyBrokenUrl(url: string): boolean {
  return /https?:\/\/(?:localhost|127\.0\.0\.1|b2b\.pekefe\.com)/i.test(url);
}

function extractEmailLinks(html?: string | null): string[] {
  if (!html) return [];
  const urls = new Set<string>();
  const regex = /href\s*=\s*["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const val = (match[1] || "").trim();
    if (val && !val.startsWith("#") && !val.toLowerCase().startsWith("javascript:")) {
      urls.add(val);
    }
  }
  return Array.from(urls);
}

function prepareEmailPreviewHtml(rawHtml?: string | null): string {
  const trimmed = String(rawHtml || "").trim();
  if (!trimmed) {
    return `<!DOCTYPE html><html lang="tr"><body style="font-family:sans-serif;padding:32px;color:#64748b;text-align:center;">Bu e-posta kaydında önizlenecek HTML içeriği bulunmuyor.</body></html>`;
  }
  let safe = trimmed.replace(/<script[\s\S]*?<\/script>/gi, "");
  safe = safe.replace(/<a\b([^>]*?)>/gi, (_full, attrs) => {
    const cleanAttrs = attrs
      .replace(/\btarget\s*=\s*["'][^"']*["']/gi, "")
      .replace(/\brel\s*=\s*["'][^"']*["']/gi, "");
    return `<a${cleanAttrs} target="_blank" rel="noopener noreferrer">`;
  });

  if (/<head[\s>]/i.test(safe)) {
    return safe.replace(/<head([^>]*)>/i, `<head$1><base target="_blank" />`);
  }
  if (/<html[\s>]/i.test(safe)) {
    return safe.replace(/<html([^>]*)>/i, `<html$1><head><base target="_blank" /></head>`);
  }
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8" /><base target="_blank" /></head><body style="margin:0;padding:16px;background:#f8fafc;">${safe}</body></html>`;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function StatusBadge({ status }: { status?: string | null }) {
  if (isSentStatus(status)) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Gönderildi
      </span>
    );
  }
  if (status === "FAILED") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full">
        <XCircle className="w-3 h-3 text-rose-600" /> Hata
      </span>
    );
  }
  if (status === "PENDING") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
        <Clock className="w-3 h-3 text-amber-600 animate-pulse" /> Kuyrukta
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
      {status || "-"}
    </span>
  );
}

export default function EmailHistoryPage() {
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [stats, setStats] = useState<EmailStats>({ total: 0, sent: 0, failed: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, limit: 15, totalPages: 1 });

  const [selectedLog, setSelectedLog] = useState<EmailLog | null>(null);
  const [previewMode, setPreviewMode] = useState<"rendered" | "source">("rendered");
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">("desktop");
  const [showFooterLinks, setShowFooterLinks] = useState(false);

  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cleaningFailed, setCleaningFailed] = useState(false);
  const [retryRecipient, setRetryRecipient] = useState("");
  const [retrySuggestion, setRetrySuggestion] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams();
      params.append("page", String(page));
      params.append("limit", "15");
      if (submittedSearch) params.append("search", submittedSearch);
      if (statusFilter) params.append("status", statusFilter);
      if (eventFilter) params.append("eventType", eventFilter);

      const res = await fetch(`/api/admin/email-history?${params.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error || "E-posta gönderim geçmişi alınamadı.";
        setFetchError(msg);
        toast.error(msg);
        return;
      }

      setLogs(Array.isArray(data.logs) ? data.logs : []);
      if (data.stats) setStats(data.stats);
      setPagination(data.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 });
    } catch {
      const msg = "Sunucu bağlantı hatası nedeniyle kayıtlar yüklenemedi.";
      setFetchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, eventFilter, submittedSearch]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim();
    if (cleaned === submittedSearch && page === 1) {
      fetchLogs();
    } else {
      setPage(1);
      setSubmittedSearch(cleaned);
    }
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSubmittedSearch("");
    setStatusFilter("");
    setEventFilter("");
    setPage(1);
  };

  const handleOpenModal = (log: EmailLog) => {
    setSelectedLog(log);
    setPreviewMode("rendered");
    setPreviewViewport("desktop");
    setShowFooterLinks(false);
    setRetryRecipient(log.recipient);
    setRetrySuggestion(null);
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} panoya kopyalandı.`);
    } catch {
      toast.error("Kopyalama başarısız.");
    }
  };

  const handleRetryEmail = async (log: EmailLog, customRecipient?: string) => {
    setRetryingId(log.id);
    setRetrySuggestion(null);
    try {
      const res = await fetch("/api/admin/email-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logId: log.id,
          recipient: (customRecipient ?? log.recipient).trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.suggestedEmail) {
          setRetrySuggestion(data.suggestedEmail);
          if (!selectedLog) {
            handleOpenModal(data.log || log);
            setRetrySuggestion(data.suggestedEmail);
          }
        }
        toast.error(data?.error || "Tekrar gönderim başarısız oldu.");
        if (data?.log) {
          setLogs((prev) => prev.map((item) => (item.id === log.id ? data.log : item)));
          if (selectedLog?.id === log.id) setSelectedLog(data.log);
        }
        return;
      }

      toast.success(data?.message || "E-posta başarıyla tekrar gönderildi!");
      if (data?.log) {
        setLogs((prev) => prev.map((item) => (item.id === log.id ? data.log : item)));
        if (selectedLog?.id === log.id) {
          setSelectedLog(data.log);
          setRetryRecipient(data.log.recipient);
        }
      }
      fetchLogs();
    } catch {
      toast.error("Tekrar gönderim sırasında sunucu hatası oluştu.");
    } finally {
      setRetryingId(null);
    }
  };

  const handleDeleteLog = async (log: EmailLog) => {
    setDeletingId(log.id);
    try {
      const res = await fetch(`/api/admin/email-history?id=${encodeURIComponent(log.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.error || "Kayıt silinemedi.");
        return;
      }
      toast.success(data?.message || "Log kaydı silindi.");
      if (selectedLog?.id === log.id) setSelectedLog(null);
      fetchLogs();
    } catch {
      toast.error("Silme sırasında bağlantı hatası oluştu.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearFailedLogs = async () => {
    if (!confirm("Tüm hatalı (FAILED) e-posta kayıtları silinecek. Onaylıyor musunuz?")) return;
    setCleaningFailed(true);
    try {
      const res = await fetch("/api/admin/email-history?mode=failed", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data?.error || "Hatalı kayıtlar temizlenemedi.");
        return;
      }
      toast.success(data?.message || "Hatalı kayıtlar temizlendi.");
      setSelectedLog(null);
      if (statusFilter === "FAILED") setStatusFilter("");
      setPage(1);
      fetchLogs();
    } catch {
      toast.error("Temizleme sırasında sunucu hatası oluştu.");
    } finally {
      setCleaningFailed(false);
    }
  };

  const hasActiveFilters = Boolean(submittedSearch || statusFilter || eventFilter);

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      {/* Header Deck */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-md bg-amber-50 border border-amber-200/80 flex items-center justify-center shrink-0">
              <History className="w-5 h-5 text-[#b45309]" />
            </span>
            E-posta Gönderim Geçmişi &amp; Logları
          </h1>
          <p className="text-xs text-slate-500 mt-1.5 font-medium">
            Müşterilere ve yöneticilere gönderilen tüm e-postaları, içerik bağlantılarını ve SMTP hata kayıtlarını denetleyin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <Link
            href="/admin/email-templates"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-md text-xs font-bold transition"
          >
            <FileText className="w-3.5 h-3.5 text-[#b45309]" />
            Şablonlar
          </Link>
          <Link
            href="/admin/email-settings"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-md text-xs font-bold transition"
          >
            <Settings className="w-3.5 h-3.5 text-slate-500" />
            SMTP Ayarları
          </Link>
          {stats.failed > 0 && (
            <button
              type="button"
              onClick={handleClearFailedLogs}
              disabled={cleaningFailed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-md text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {cleaningFailed ? "Temizleniyor..." : `Hatalıları Temizle (${stats.failed})`}
            </button>
          )}
          <button
            onClick={() => fetchLogs()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6b1d2f] hover:bg-[#531322] disabled:opacity-60 text-white rounded-md text-xs font-bold transition shadow-sm cursor-pointer ml-auto lg:ml-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Yenile
          </button>
        </div>
      </div>

      {/* Interactive KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => { setStatusFilter(""); setPage(1); }}
          className={`text-left bg-white rounded-2xl p-4 border transition cursor-pointer ${
            statusFilter === "" ? "border-amber-400 ring-2 ring-amber-500/15 shadow-sm" : "border-slate-200 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Toplam Kayıt</span>
            <Mail className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1.5">{stats.total.toLocaleString("tr-TR")}</div>
          <div className="text-[11px] text-slate-400 font-medium mt-0.5">Tüm e-posta logları</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusFilter("SENT"); setPage(1); }}
          className={`text-left bg-white rounded-2xl p-4 border transition cursor-pointer ${
            statusFilter === "SENT" ? "border-emerald-400 ring-2 ring-emerald-500/15 shadow-sm" : "border-slate-200 hover:border-emerald-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Başarılı</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-1.5">{stats.sent.toLocaleString("tr-TR")}</div>
          <div className="text-[11px] text-emerald-600/80 font-medium mt-0.5">SMTP teslimi onaylı</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusFilter("FAILED"); setPage(1); }}
          className={`text-left bg-white rounded-2xl p-4 border transition cursor-pointer ${
            statusFilter === "FAILED" ? "border-rose-400 ring-2 ring-rose-500/15 shadow-sm" : "border-slate-200 hover:border-rose-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Hatalı</span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black text-rose-700 mt-1.5">{stats.failed.toLocaleString("tr-TR")}</div>
          <div className="text-[11px] text-rose-600/80 font-medium mt-0.5">İnceleme / tekrar gerekli</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusFilter("PENDING"); setPage(1); }}
          className={`text-left bg-white rounded-2xl p-4 border transition cursor-pointer ${
            statusFilter === "PENDING" ? "border-amber-400 ring-2 ring-amber-500/15 shadow-sm" : "border-slate-200 hover:border-amber-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Kuyrukta</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-800 mt-1.5">{stats.pending.toLocaleString("tr-TR")}</div>
          <div className="text-[11px] text-amber-700/80 font-medium mt-0.5">Gönderim bekliyor</div>
        </button>
      </div>

      {/* Filters Panel */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search bar with clear & submit button */}
          <div className="relative md:col-span-6 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Alıcı, konu, şablon veya hata kodu ara (örn. hatmail, PKF2026)..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-[#b45309] focus:bg-white text-xs font-semibold text-slate-800 transition"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    if (submittedSearch) {
                      setPage(1);
                      setSubmittedSearch("");
                    }
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="Aramayı temizle"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-slate-900 hover:bg-black text-white rounded-md text-xs font-bold transition shrink-0 cursor-pointer"
            >
              Ara
            </button>
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-[#b45309] text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="">Tüm Durumlar</option>
              <option value="SENT">Gönderildi (Başarılı)</option>
              <option value="FAILED">Hatalı (FAILED)</option>
              <option value="PENDING">Kuyrukta (PENDING)</option>
            </select>
          </div>

          {/* Event Filter */}
          <div className="md:col-span-3">
            <select
              value={eventFilter}
              onChange={(e) => { setEventFilter(e.target.value); setPage(1); }}
              className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-[#b45309] text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="">Tüm Olay Tipleri</option>
              <option value="ORDER_CONFIRMED">Sipariş Alındı</option>
              <option value="ORDER_SHIPPED">Kargoya Verildi</option>
              <option value="ORDER_DELIVERED">Teslim Edildi</option>
              <option value="PAYMENT_RECEIVED">Ödeme Onayı</option>
              <option value="ORDER_CANCELLED">Sipariş İptal</option>
              <option value="NEWSLETTER_WELCOME">Bülten Hoş Geldin</option>
              <option value="WELCOME">Yeni Üyelik</option>
              <option value="PASSWORD_RESET">Parola Sıfırlama</option>
              <option value="B2B_APPROVED">Bayi Onayı</option>
              <option value="ABANDONED_CART">Terk Edilen Sepet</option>
              <option value="REORDER_REMINDER">Tekrar Sipariş</option>
            </select>
          </div>
        </form>

        {hasActiveFilters && (
          <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-100">
            <div className="text-xs text-slate-500 font-semibold flex items-center gap-2 flex-wrap">
              <span>Aktif filtreler:</span>
              {submittedSearch && (
                <span className="px-2 py-0.5 bg-slate-100 rounded-md text-slate-700 font-mono">
                  &ldquo;{submittedSearch}&rdquo;
                </span>
              )}
              {statusFilter && (
                <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 rounded-md text-amber-900">
                  {statusFilter}
                </span>
              )}
              {eventFilter && (
                <span className="px-2 py-0.5 bg-amber-50 border border-amber-200 rounded-md text-amber-900">
                  {eventFilter}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs text-[#b45309] hover:underline font-bold cursor-pointer"
            >
              Filtreleri Temizle
            </button>
          </div>
        )}
      </div>

      {/* API Error Alert */}
      {fetchError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-rose-800 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-rose-900">Veriler Yüklenirken Sorun Oluştu</p>
              <p className="mt-0.5">{fetchError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchLogs()}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-xs font-bold transition cursor-pointer self-start sm:self-auto"
          >
            Tekrar Dene
          </button>
        </div>
      )}

      {/* Logs List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <RefreshCw className="w-8 h-8 animate-spin text-[#b45309]" />
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-3">
              Geçmiş veriler yükleniyor...
            </p>
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-20 px-4 space-y-2.5">
            <History className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">
              {hasActiveFilters ? "Filtrelere Uygun Kayıt Bulunamadı" : "Gönderim Kaydı Bulunamadı"}
            </h3>
            <p className="text-xs text-slate-500 font-medium max-w-sm mx-auto">
              {hasActiveFilters
                ? "Arama terimini veya seçili durum/olay filtrelerini temizleyerek tüm kayıtları görebilirsiniz."
                : "Henüz bir e-posta gönderim kaydı oluşmamıştır. E-posta Şablonları sayfasından test gönderimi yapabilirsiniz."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-md text-xs font-bold transition cursor-pointer"
              >
                Tüm Kayıtları Göster
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-[10px] font-extrabold uppercase tracking-widest border-b border-slate-200">
                    <th className="px-5 py-3">Tarih</th>
                    <th className="px-5 py-3">Alıcı E-Posta</th>
                    <th className="px-5 py-3">Olay / Şablon</th>
                    <th className="px-5 py-3">Konu Başlığı &amp; Hata Özeti</th>
                    <th className="px-5 py-3">Durum</th>
                    <th className="px-5 py-3">Deneme</th>
                    <th className="px-5 py-3 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-semibold text-slate-800">
                  {logs.map((log) => {
                    const ev = getEventDisplay(log.eventType);
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 whitespace-nowrap text-[11px] text-slate-500 font-medium">
                          {formatDate(log.createdAt)}
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 truncate max-w-[210px]" title={log.recipient}>
                              {log.recipient}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(log.recipient, "Alıcı e-posta")}
                              className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                              title="Alıcıyı kopyala"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-0.5">
                            <span className={`px-2 py-0.5 text-[10px] font-bold border rounded-md ${ev.badgeClass}`}>
                              {ev.label}
                            </span>
                            <span className="text-[9px] font-mono text-slate-400 pl-0.5">{ev.code}</span>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 max-w-xs">
                          <div className="truncate font-semibold text-slate-800" title={log.subject}>
                            {log.subject}
                          </div>
                          {log.status === "FAILED" && log.errorMessage && (
                            <div
                              className="text-[10px] text-rose-600 font-mono truncate mt-0.5"
                              title={log.errorMessage}
                            >
                              {log.errorMessage}
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <StatusBadge status={log.status} />
                        </td>

                        <td className="px-5 py-3.5 text-[11px] font-mono whitespace-nowrap">
                          {log.retryCount > 0 ? (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                              {log.retryCount} Deneme
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {(log.status === "FAILED" || log.status === "PENDING") && (
                              <button
                                type="button"
                                onClick={() => handleRetryEmail(log)}
                                disabled={retryingId === log.id}
                                className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-md transition cursor-pointer disabled:opacity-50"
                                title="Tekrar Gönder"
                              >
                                <RotateCw className={`w-4 h-4 ${retryingId === log.id ? "animate-spin" : ""}`} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenModal(log)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-amber-100 hover:text-amber-900 text-slate-700 rounded-md text-[11px] font-bold transition cursor-pointer"
                              title="İçeriği ve Bağlantıları İncele"
                            >
                              <Eye className="w-3.5 h-3.5" /> İncele
                            </button>
                            {log.status === "FAILED" && (
                              <button
                                type="button"
                                onClick={() => handleDeleteLog(log)}
                                disabled={deletingId === log.id}
                                className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-rose-600 rounded-md transition cursor-pointer disabled:opacity-50"
                                title="Hatalı Kaydı Sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100">
              {logs.map((log) => {
                const ev = getEventDisplay(log.eventType);
                return (
                  <div key={log.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-slate-900 truncate">{log.recipient}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{formatDate(log.createdAt)}</div>
                      </div>
                      <StatusBadge status={log.status} />
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 text-[10px] font-bold border rounded-md ${ev.badgeClass}`}>
                        {ev.label}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{ev.code}</span>
                    </div>

                    <p className="text-xs font-semibold text-slate-700 line-clamp-2">{log.subject}</p>

                    {log.status === "FAILED" && log.errorMessage && (
                      <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[10px] font-mono text-rose-700 line-clamp-2">
                        {log.errorMessage}
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      {(log.status === "FAILED" || log.status === "PENDING") && (
                        <button
                          type="button"
                          onClick={() => handleRetryEmail(log)}
                          disabled={retryingId === log.id}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-md text-[11px] font-bold transition cursor-pointer"
                        >
                          <RotateCw className={`w-3.5 h-3.5 ${retryingId === log.id ? "animate-spin" : ""}`} />
                          Tekrar Gönder
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenModal(log)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 text-white rounded-md text-[11px] font-bold transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Detayı Aç
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Pagination Footer */}
        {pagination.total > 0 && (
          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500 font-bold">
              Toplam <strong>{pagination.total}</strong> kayıttan{" "}
              <strong>{(page - 1) * pagination.limit + 1} - {Math.min(page * pagination.limit, pagination.total)}</strong> arası gösteriliyor.
            </div>
            {pagination.totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 border border-slate-200 rounded-md hover:bg-white bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-700 px-3">
                  Sayfa {page} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={page === pagination.totalPages}
                  className="p-1.5 border border-slate-200 rounded-md hover:bg-white bg-slate-50 disabled:opacity-40 transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Log Detail Preview Modal */}
      {selectedLog && (() => {
        const extractedLinks = extractEmailLinks(selectedLog.bodyHtml);
        const primaryLinks = extractedLinks.filter((href) => !isCorporateFooterLink(href));
        const footerLinks = extractedLinks.filter((href) => isCorporateFooterLink(href));
        const ev = getEventDisplay(selectedLog.eventType);
        const isUnknownMailbox = /550|5\.1\.1|user unknown|no such user/i.test(selectedLog.errorMessage || "");
        const recipientUnchanged = retryRecipient.trim().toLowerCase() === selectedLog.recipient.trim().toLowerCase();

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-center items-center p-2 sm:p-4">
            <div className="bg-white rounded-lg w-full max-w-6xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col h-[92vh] max-h-[820px]">
              {/* Header */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex justify-between items-center bg-slate-50 shrink-0">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900">E-posta Gönderim Detayı</h2>
                    <StatusBadge status={selectedLog.status} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
                    Gönderilen nihai HTML çıktısı, müşteri bağlantıları ve gönderim kayıt detayları.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-md transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 2-Column Content (Preview immediately visible on desktop without vertical scroll) */}
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
                {/* Left Column: Error, Meta, Links */}
                <div className="lg:col-span-5 lg:overflow-y-auto lg:border-r border-slate-200 p-4 space-y-3.5 text-xs bg-white">
                  {selectedLog.status === "FAILED" && (
                    <div className="bg-rose-50 border border-rose-200 p-3.5 rounded-md space-y-2.5 text-rose-800 font-semibold">
                      {selectedLog.errorMessage && (
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <h4 className="font-extrabold text-[11px] text-rose-900 uppercase">Hata Ayrıntısı</h4>
                            <p className="font-mono text-[11px] mt-1 whitespace-pre-wrap break-words leading-relaxed">
                              {selectedLog.errorMessage}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Inline Fix & Retry Bar */}
                      <div className="pt-2.5 border-t border-rose-200/80 space-y-2">
                        <label className="text-[11px] font-extrabold text-rose-900 block">
                          {isUnknownMailbox && recipientUnchanged
                            ? "Bu posta kutusu mevcut değil — Alıcı adresini düzeltip gönderin"
                            : "Alıcı Adresini Düzelterek veya Mevcut Adresle Tekrar Gönder"}
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="email"
                            value={retryRecipient}
                            onChange={(e) => {
                              setRetryRecipient(e.target.value);
                              setRetrySuggestion(null);
                            }}
                            className="flex-1 min-w-0 px-3 py-2 bg-white border border-rose-200 rounded-md text-xs font-semibold text-slate-900 focus:outline-none focus:border-rose-500"
                            placeholder="ornek@hotmail.com"
                          />
                          <button
                            type="button"
                            onClick={() => handleRetryEmail(selectedLog, retryRecipient)}
                            disabled={retryingId === selectedLog.id}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-md text-xs font-bold transition cursor-pointer shrink-0"
                          >
                            <RotateCw className={`w-3.5 h-3.5 ${retryingId === selectedLog.id ? "animate-spin" : ""}`} />
                            {retryingId === selectedLog.id ? "Gönderiliyor..." : "Tekrar Gönder"}
                          </button>
                        </div>
                        {retrySuggestion && (
                          <button
                            type="button"
                            onClick={() => {
                              setRetryRecipient(retrySuggestion);
                              setRetrySuggestion(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 rounded-md text-[11px] font-bold transition cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            Önerilen adresi uygula: {retrySuggestion}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Meta Info Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-md border border-slate-200 font-semibold">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Alıcı E-posta</span>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-xs font-bold text-slate-900 break-all">{selectedLog.recipient}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(selectedLog.recipient, "Alıcı e-posta")}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
                          title="Kopyala"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Olay / Şablon Tipi</span>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className={`px-2 py-0.5 text-[10px] font-bold border rounded-md ${ev.badgeClass}`}>
                          {ev.label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">{ev.code}</span>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Konu Başlığı</span>
                      <span className="text-xs font-bold text-slate-900 mt-0.5 block break-words">{selectedLog.subject}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Gönderim Tarihi</span>
                      <span className="text-xs text-slate-700 mt-0.5 block">{formatDate(selectedLog.createdAt)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Log Kayıt ID</span>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[11px] text-slate-500 font-mono truncate">{selectedLog.id}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(selectedLog.id, "Log ID")}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer shrink-0"
                          title="ID kopyala"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Extracted Customer Links Audit */}
                  {extractedLinks.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <Link2 className="w-3.5 h-3.5 text-[#b45309]" />
                          Bağlantılar ({extractedLinks.length})
                        </span>
                        {footerLinks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowFooterLinks((prev) => !prev)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            {showFooterLinks ? "Alt linkleri gizle" : `Kurumsal alt linkler (${footerLinks.length})`}
                            <ChevronDown className={`w-3 h-3 transition-transform ${showFooterLinks ? "rotate-180" : ""}`} />
                          </button>
                        )}
                      </div>

                      {primaryLinks.length > 0 ? (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">Ana İşlem Bağlantısı (CTA)</span>
                          <div className="flex flex-col gap-1.5">
                            {primaryLinks.map((href) => {
                              const broken = isLegacyBrokenUrl(href);
                              return (
                                <a
                                  key={href}
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-[11px] font-mono border transition ${
                                    broken
                                      ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                                      : "bg-white border-slate-200 text-slate-700 hover:border-amber-300 hover:text-amber-900"
                                  }`}
                                  title={href}
                                >
                                  <span className="truncate">{href}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500">Özel işlem bağlantısı yok (yalnızca kurumsal alt linkler mevcut).</p>
                      )}

                      {(showFooterLinks || primaryLinks.length === 0) && footerLinks.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/70">
                          {footerLinks.map((href) => {
                            const meta = getLinkMeta(href);
                            const isExternal = href.startsWith("http://") || href.startsWith("https://");
                            return (
                              <a
                                key={href}
                                href={href}
                                target={isExternal ? "_blank" : undefined}
                                rel={isExternal ? "noopener noreferrer" : undefined}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 hover:border-amber-300 hover:text-amber-900 transition"
                                title={href}
                              >
                                {meta.kind === "phone" && <Phone className="w-3 h-3 text-slate-500" />}
                                {meta.kind === "mail" && <Mail className="w-3 h-3 text-slate-500" />}
                                {meta.kind === "whatsapp" && <MessageCircle className="w-3 h-3 text-emerald-600" />}
                                <span>{meta.label}</span>
                                {isExternal && <ExternalLink className="w-2.5 h-2.5 opacity-50" />}
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Column: Sticky Email Preview */}
                <div className="lg:col-span-7 flex flex-col min-h-[420px] lg:min-h-0 bg-slate-100/70">
                  <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
                      Gönderilen HTML İçerik
                    </span>
                    <div className="flex items-center gap-2">
                      {previewMode === "rendered" && (
                        <div className="inline-flex bg-slate-100 p-0.5 rounded-md border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setPreviewViewport("desktop")}
                            className={`px-2 py-1 rounded-sm text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                              previewViewport === "desktop" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            <Monitor className="w-3 h-3" /> Masaüstü
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewViewport("mobile")}
                            className={`px-2 py-1 rounded-sm text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                              previewViewport === "mobile" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            <Smartphone className="w-3 h-3" /> Mobil
                          </button>
                        </div>
                      )}

                      <div className="inline-flex bg-slate-100 p-0.5 rounded-md border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setPreviewMode("rendered")}
                          className={`px-2.5 py-1 rounded-sm text-[11px] font-bold transition cursor-pointer ${
                            previewMode === "rendered" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          Görsel Önizleme
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewMode("source")}
                          className={`px-2.5 py-1 rounded-sm text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                            previewMode === "source" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
                          }`}
                        >
                          <Code2 className="w-3 h-3" /> HTML Kaynağı
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 p-3 flex justify-center overflow-hidden">
                    {previewMode === "rendered" ? (
                      <iframe
                        key={`${selectedLog.id}-${previewViewport}`}
                        srcDoc={prepareEmailPreviewHtml(selectedLog.bodyHtml)}
                        title="Email Log Preview"
                        className={`h-full bg-white rounded-md border border-slate-200 shadow-xs transition-all ${
                          previewViewport === "mobile" ? "w-[375px] max-w-full" : "w-full"
                        }`}
                        sandbox="allow-popups allow-popups-to-escape-sandbox"
                      />
                    ) : (
                      <pre className="w-full h-full border border-slate-200 rounded-md bg-slate-900 text-slate-100 p-4 overflow-auto text-[11px] font-mono whitespace-pre-wrap break-words">
                        {selectedLog.bodyHtml}
                      </pre>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-between items-center gap-2 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-400 font-medium">
                    Deneme sayısı: {selectedLog.retryCount}
                  </span>
                  {selectedLog.status === "FAILED" && (
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(selectedLog)}
                      disabled={deletingId === selectedLog.id}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:text-rose-800 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Kaydı Sil
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="px-5 py-2 bg-slate-900 hover:bg-black text-white rounded-md text-xs font-bold transition cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
