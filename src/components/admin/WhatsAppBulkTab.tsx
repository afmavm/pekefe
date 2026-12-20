"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Send,
  Users,
  Search,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Ban,
  RefreshCw,
  Plus,
  Clock,
  Info,
  Megaphone,
  Unlock,
} from "lucide-react";
import { toast } from "sonner";

interface BulkRecipient {
  id: string;
  name: string;
  phone: string;
  type: string;
  cariTipi: string;
  optedOut: boolean;
}

interface OptOutRecord {
  phone: string;
  reason: string;
  createdAt: string;
}

interface BroadcastLog {
  id: string;
  templateName: string;
  languageCode: string;
  requestedCount: number;
  sentCount: number;
  skippedOptOutCount: number;
  failedCount: number;
  createdAt: string;
}

interface SendResultItem {
  phone: string;
  name?: string;
  status: "sent" | "skipped" | "failed";
  detail?: string;
}

const MAX_BATCH = 50;

export default function WhatsAppBulkTab() {
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [metaConfigured, setMetaConfigured] = useState(false);
  const [provider, setProvider] = useState("meta");

  const [recipients, setRecipients] = useState<BulkRecipient[]>([]);
  const [optOuts, setOptOuts] = useState<OptOutRecord[]>([]);
  const [logs, setLogs] = useState<BroadcastLog[]>([]);

  // Selection & filters
  const [searchQuery, setSearchQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<"ALL" | "INDIVIDUAL" | "CORPORATE">("ALL");
  const [selectedPhones, setSelectedPhones] = useState<Record<string, boolean>>({});
  const [manualPhone, setManualPhone] = useState("");
  const [manualName, setManualName] = useState("");

  // Template configuration
  const [templateName, setTemplateName] = useState("pekefe_genel_duyuru");
  const [languageCode, setLanguageCode] = useState("tr");
  const [param1, setParam1] = useState("{MUSTERI_ADI}");
  const [param2, setParam2] = useState("Yeni hasat İspir şeker fasulye ve yöresel ürünlerimiz taze stoğa girdi! Sipariş ve detaylar için sitemizi ziyaret edebilirsiniz.");
  const [param3, setParam3] = useState("");

  // Last dispatch report
  const [lastResults, setLastResults] = useState<SendResultItem[] | null>(null);
  const [lastSummary, setLastSummary] = useState<{
    requestedCount: number;
    sentCount: number;
    skippedOptOutCount: number;
    failedCount: number;
  } | null>(null);

  const fetchBulkData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/email-settings/bulk-whatsapp");
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Veriler alınamadı.");
      }
      const data = await res.json();
      setProvider(data.provider || "meta");
      setMetaConfigured(Boolean(data.metaConfigured));
      setRecipients(Array.isArray(data.recipients) ? data.recipients : []);
      setOptOuts(Array.isArray(data.optOuts) ? data.optOuts : []);
      setLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Toplu WhatsApp verileri yüklenemedi.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBulkData();
  }, []);

  const filteredRecipients = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    return recipients.filter((r) => {
      if (segmentFilter !== "ALL" && r.cariTipi !== segmentFilter) return false;
      if (!q) return true;
      return (
        r.name.toLocaleLowerCase("tr-TR").includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.type.toLocaleLowerCase("tr-TR").includes(q)
      );
    });
  }, [recipients, searchQuery, segmentFilter]);

  const activeSelectedList = useMemo(() => {
    return recipients.filter((r) => selectedPhones[r.phone] && !r.optedOut);
  }, [recipients, selectedPhones]);

  const togglePhone = (phone: string, optedOut: boolean) => {
    if (optedOut) {
      toast.warning("Bu numara duyuru listesinden çıkış yaptığı için seçilemez.");
      return;
    }
    setSelectedPhones((prev) => {
      const next = { ...prev };
      if (next[phone]) {
        delete next[phone];
      } else {
        const currentCount = Object.keys(next).length;
        if (currentCount >= MAX_BATCH) {
          toast.warning(`Tek seferde en fazla ${MAX_BATCH} alıcı seçebilirsiniz.`);
          return prev;
        }
        next[phone] = true;
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    const eligible = filteredRecipients.filter((r) => !r.optedOut);
    if (eligible.length === 0) {
      toast.info("Seçilebilecek uygun alıcı bulunamadı.");
      return;
    }
    const next: Record<string, boolean> = {};
    for (const r of eligible.slice(0, MAX_BATCH)) {
      next[r.phone] = true;
    }
    setSelectedPhones(next);
    if (eligible.length > MAX_BATCH) {
      toast.info(`Güvenli gönderim sınırı gereği ilk ${MAX_BATCH} alıcı seçildi.`);
    } else {
      toast.success(`${eligible.length} alıcı seçildi.`);
    }
  };

  const clearSelection = () => {
    setSelectedPhones({});
  };

  const handleAddManualRecipient = () => {
    const raw = manualPhone.trim();
    if (!raw) return;
    const digits = raw.replace(/\D/g, "");
    let normalized = "";
    if (digits.length === 10 && digits.startsWith("5")) {
      normalized = `+90${digits}`;
    } else if (digits.length === 11 && digits.startsWith("05")) {
      normalized = `+9${digits}`;
    } else if (digits.length === 12 && digits.startsWith("905")) {
      normalized = `+${digits}`;
    } else {
      toast.error("Geçerli bir Türkiye cep numarası girin (ör. 05XX XXX XX XX).");
      return;
    }

    const exists = recipients.find((r) => r.phone === normalized);
    if (exists) {
      if (exists.optedOut) {
        toast.error("Bu numara ret (opt-out) listesinde kayıtlı.");
        return;
      }
      setSelectedPhones((prev) => ({ ...prev, [normalized]: true }));
      toast.info("Numara listede mevcut, seçili duruma getirildi.");
      setManualPhone("");
      setManualName("");
      return;
    }

    const optOutSet = new Set(optOuts.map((o) => o.phone.replace(/\D/g, "")));
    const optedOut = optOutSet.has(normalized.replace(/\D/g, ""));
    const newRec: BulkRecipient = {
      id: `manual-${Date.now()}`,
      name: manualName.trim() || "Değerli Müşterimiz",
      phone: normalized,
      type: "Manuel",
      cariTipi: "INDIVIDUAL",
      optedOut,
    };

    setRecipients((prev) => [newRec, ...prev]);
    if (!optedOut) {
      if (Object.keys(selectedPhones).length < MAX_BATCH) {
        setSelectedPhones((prev) => ({ ...prev, [normalized]: true }));
      }
      toast.success(`${normalized} alıcı listesine eklendi.`);
    } else {
      toast.warning(`${normalized} opt-out listesinde olduğu için kilitli olarak eklendi.`);
    }
    setManualPhone("");
    setManualName("");
  };

  const handleToggleOptOut = async (phone: string, currentlyOptedOut: boolean) => {
    try {
      const action = currentlyOptedOut ? "remove_optout" : "add_optout";
      const res = await fetch("/api/admin/email-settings/bulk-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "İşlem başarısız.");

      toast.success(
        currentlyOptedOut
          ? `${phone} için gönderim kilidi kaldırıldı.`
          : `${phone} duyuru ret listesine eklendi.`
      );
      if (!currentlyOptedOut) {
        setSelectedPhones((prev) => {
          const copy = { ...prev };
          delete copy[phone];
          return copy;
        });
      }
      await fetchBulkData();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Opt-out işlemi güncellenemedi.");
    }
  };

  const handleSendBulk = async () => {
    if (!metaConfigured) {
      toast.error("Önce WhatsApp API sekmesinden Meta Cloud API bilgilerini kaydedin.");
      return;
    }
    const cleanTpl = templateName.trim();
    if (!cleanTpl) {
      toast.error("Onaylı Meta şablon adını girin.");
      return;
    }
    if (activeSelectedList.length === 0) {
      toast.error("En az bir aktif alıcı seçmelisiniz.");
      return;
    }

    const bodyParams = [param1, param2, param3]
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    setSending(true);
    setLastResults(null);
    setLastSummary(null);

    try {
      const res = await fetch("/api/admin/email-settings/bulk-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          templateName: cleanTpl,
          languageCode: languageCode.trim() || "tr",
          bodyParams,
          recipients: activeSelectedList.map((r) => ({ phone: r.phone, name: r.name })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Toplu gönderim başarısız.");
      }

      setLastResults(Array.isArray(data.results) ? data.results : []);
      setLastSummary({
        requestedCount: data.requestedCount ?? activeSelectedList.length,
        sentCount: data.sentCount ?? 0,
        skippedOptOutCount: data.skippedOptOutCount ?? 0,
        failedCount: data.failedCount ?? 0,
      });
      if (Array.isArray(data.logs)) {
        setLogs(data.logs);
      }

      if (data.sentCount > 0 && data.failedCount === 0) {
        toast.success(`${data.sentCount} alıcıya duyuru başarıyla iletildi.`);
      } else if (data.sentCount > 0) {
        toast.warning(`${data.sentCount} gönderildi, ${data.failedCount} başarısız.`);
      } else {
        toast.error("Mesajlar iletilemedi. Ayrıntıları rapordan inceleyin.");
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Toplu gönderim sırasında hata oluştu.");
    } finally {
      setSending(false);
    }
  };

  const previewSampleName = activeSelectedList[0]?.name || "Ahmet Yılmaz";
  const resolvedPreviewParams = [param1, param2, param3]
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) =>
      p
        .replace(/\{MUSTERI_ADI\}/gi, previewSampleName)
        .replace(/\{\{NAME\}\}/gi, previewSampleName)
    );

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-16 flex flex-col items-center justify-center shadow-sm">
        <RefreshCw className="w-7 h-7 text-[#b45309] animate-spin" />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-3">
          Müşteri listesi ve opt-out kayıtları yükleniyor...
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 Columns: Recipient Picker + Template Composer */}
      <div className="lg:col-span-2 space-y-6">
        {/* Quota & Configuration Warning */}
        {!metaConfigured ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="text-xs text-red-900 space-y-1">
              <p className="font-bold">Meta WhatsApp Cloud API Henüz Aktif Değil</p>
              <p>
                Şu an aktif sağlayıcı: <span className="font-mono font-bold">{provider}</span>. Toplu şablon
                gönderebilmek için önce <span className="font-bold">WhatsApp API</span> sekmesinden{" "}
                <span className="font-bold">Meta Cloud API</span> seçip Token ve Phone Number ID kaydedin.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-950 space-y-1">
              <p className="font-bold">Meta Günlük Gönderim Kotası ve Hesap Güvenliği</p>
              <p>
                İşletme doğrulaması tamamlanmamış yeni hesaplarda Meta günlük başlatılan sohbet sınırını{" "}
                <strong>250 alıcı/24 saat</strong> olarak uygular. Her istek maksimum{" "}
                <strong>{MAX_BATCH} alıcı</strong> ile sınırlandırılmıştır ve{" "}
                <strong>&quot;İptal&quot; / &quot;Duyuru İstemiyorum&quot;</strong> diyen numaralar
                sistem tarafından otomatik olarak engellenir.
              </p>
            </div>
          </div>
        )}

        {/* Recipient Selection Card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#b45309]" />
              <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                1. Alıcı Seçimi ({activeSelectedList.length}/{MAX_BATCH} Seçili)
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllFiltered}
                className="px-3 py-1.5 text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition cursor-pointer"
              >
                Uygun Olanları Seç (Maks {MAX_BATCH})
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="px-3 py-1.5 text-[11px] font-bold bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition cursor-pointer"
              >
                Temizle
              </button>
            </div>
          </div>

          {/* Filters + Manual Add */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="İsim veya telefon ara..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#b45309] outline-none"
              />
            </div>
            <div className="md:col-span-6 flex gap-1.5">
              {(
                [
                  { id: "ALL", label: "Tümü" },
                  { id: "INDIVIDUAL", label: "Bireysel" },
                  { id: "CORPORATE", label: "Kurumsal (B2B)" },
                ] as const
              ).map((seg) => (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSegmentFilter(seg.id)}
                  className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    segmentFilter === seg.id
                      ? "bg-[#b45309] text-white border-[#b45309]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {seg.label}
                </button>
              ))}
            </div>
          </div>

          {/* Manual Phone Add */}
          <div className="flex flex-col sm:flex-row gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <input
              type="text"
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Ad Soyad (Opsiyonel)"
              className="sm:w-44 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#b45309] outline-none"
            />
            <input
              type="text"
              value={manualPhone}
              onChange={(e) => setManualPhone(e.target.value)}
              placeholder="Manuel Numara: 05XX XXX XX XX"
              className="flex-1 px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#b45309] outline-none"
            />
            <button
              type="button"
              onClick={handleAddManualRecipient}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Listeye Ekle
            </button>
          </div>

          {/* Recipient Table */}
          <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
            {filteredRecipients.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Kayıtlı cep telefonu olan müşteri bulunamadı veya filtreye uyan kayıt yok.
              </div>
            ) : (
              filteredRecipients.map((r) => {
                const isSelected = Boolean(selectedPhones[r.phone]) && !r.optedOut;
                return (
                  <div
                    key={`${r.id}-${r.phone}`}
                    className={`flex items-center justify-between px-3.5 py-2.5 text-xs transition ${
                      r.optedOut
                        ? "bg-red-50/40 text-slate-400"
                        : isSelected
                          ? "bg-amber-50/70"
                          : "hover:bg-slate-50"
                    }`}
                  >
                    <label className="flex items-center gap-3 flex-1 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={r.optedOut}
                        onChange={() => togglePhone(r.phone, r.optedOut)}
                        className="w-4 h-4 accent-[#b45309] rounded cursor-pointer disabled:opacity-40"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{r.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">{r.phone}</p>
                      </div>
                    </label>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
                        {r.cariTipi === "CORPORATE" ? "Kurumsal" : r.type || "Müşteri"}
                      </span>

                      {r.optedOut ? (
                        <button
                          type="button"
                          onClick={() => handleToggleOptOut(r.phone, true)}
                          title="Çıkış kilidini kaldır"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold bg-red-100 text-red-700 hover:bg-red-200 transition cursor-pointer"
                        >
                          <Ban className="w-3 h-3" /> Ret (Kaldır <Unlock className="w-2.5 h-2.5" />)
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleOptOut(r.phone, false)}
                          title="Duyuru listesinden çıkar"
                          className="px-2 py-1 rounded-md text-[10px] font-semibold text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        >
                          Engelle
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Template Composer Card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Megaphone className="w-4 h-4 text-[#b45309]" />
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              2. Meta Onaylı Pazarlama Şablonu &amp; Parametreler
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                Meta Şablon Adı *
              </label>
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Örn: pekefe_genel_duyuru"
                className="w-full px-3.5 py-2.5 text-xs font-mono border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#b45309] outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Şablon Dili *</label>
              <input
                type="text"
                value={languageCode}
                onChange={(e) => setLanguageCode(e.target.value)}
                placeholder="tr"
                className="w-full px-3.5 py-2.5 text-xs font-mono border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#b45309] outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Değişken {`{{1}}`} (Müşteri Hitabı)</span>
                <span className="text-[10px] font-normal text-slate-500">
                  İpucu: <code className="bg-slate-100 px-1 rounded">{"{MUSTERI_ADI}"}</code> her
                  alıcıya kendi adını otomatik yazar.
                </span>
              </label>
              <input
                type="text"
                value={param1}
                onChange={(e) => setParam1(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#b45309] outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                Değişken {`{{2}}`} (Duyuru / Kampanya Metni)
              </label>
              <textarea
                rows={3}
                value={param2}
                onChange={(e) => setParam2(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#b45309] outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                Değişken {`{{3}}`} (Opsiyonel — Şablonunuzda 3. değişken yoksa boş bırakın)
              </label>
              <input
                type="text"
                value={param3}
                onChange={(e) => setParam3(e.target.value)}
                placeholder="Örn: PEKEFE10 veya son geçerlilik tarihi"
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#b45309] outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
            <p className="text-[11px] text-slate-500">
              Seçili <strong className="text-slate-800">{activeSelectedList.length}</strong> alıcıya{" "}
              <code className="font-mono text-[#b45309] font-bold">{templateName}</code> şablonu
              gönderilecek.
            </p>
            <button
              type="button"
              disabled={sending || activeSelectedList.length === 0 || !metaConfigured}
              onClick={handleSendBulk}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#128C7E] hover:bg-[#075E54] text-white text-xs font-bold rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              {sending ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {sending
                ? "Şablonlar Gönderiliyor..."
                : `Seçili ${activeSelectedList.length} Alıcıya Gönder`}
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Live Preview, Opt-out Registry & Logs */}
      <div className="space-y-6">
        {/* Live Preview */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <ShieldCheck className="w-4 h-4 text-[#128C7E]" />
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              Gönderim Önizlemesi
            </h3>
          </div>

          <div className="bg-[#e5ddd5] rounded-2xl p-4 space-y-2 border border-slate-200">
            <div className="bg-white rounded-xl p-3.5 shadow-xs space-y-2 text-xs text-slate-800">
              <p className="font-bold text-[#075E54] text-[11px]">
                PEKEFE İspir Yöresel Ürünler
              </p>
              <p className="leading-relaxed">
                Değerli Müşterimiz{" "}
                <span className="font-bold text-[#b45309]">
                  {resolvedPreviewParams[0] || previewSampleName}
                </span>
                ,
              </p>
              {resolvedPreviewParams[1] && (
                <p className="leading-relaxed whitespace-pre-line">{resolvedPreviewParams[1]}</p>
              )}
              {resolvedPreviewParams[2] && (
                <p className="font-semibold text-slate-700">{resolvedPreviewParams[2]}</p>
              )}
              <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                PEKEFE İspir Yöresel Ürünler · Duyuru
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="bg-white/95 rounded-lg py-1.5 px-3 text-center text-[11px] font-semibold text-sky-700 shadow-2xs">
                Ürünleri İncele
              </div>
              <div className="bg-white/95 rounded-lg py-1.5 px-3 text-center text-[11px] font-semibold text-slate-600 shadow-2xs">
                Duyuru İstemiyorum
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            <strong>Otomatik Koruma:</strong> Müşteri WhatsApp&apos;tan{" "}
            <span className="font-semibold text-slate-700">&quot;Duyuru İstemiyorum&quot;</span>,{" "}
            <span className="font-semibold text-slate-700">&quot;İptal&quot;</span> veya{" "}
            <span className="font-semibold text-slate-700">&quot;Dur&quot;</span> yazdığında Webhook
            tarafından otomatik ret listesine alınır.
          </p>
        </div>

        {/* Last Dispatch Result */}
        {lastSummary && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-3">
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              Son Gönderim Sonucu
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2">
                <p className="text-lg font-black text-emerald-700">{lastSummary.sentCount}</p>
                <p className="text-[10px] font-bold text-emerald-800">İletildi</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2">
                <p className="text-lg font-black text-amber-700">
                  {lastSummary.skippedOptOutCount}
                </p>
                <p className="text-[10px] font-bold text-amber-800">Opt-Out</p>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-xl p-2">
                <p className="text-lg font-black text-red-700">{lastSummary.failedCount}</p>
                <p className="text-[10px] font-bold text-red-800">Hatalı</p>
              </div>
            </div>

            {lastResults && lastResults.length > 0 && (
              <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-xl text-[11px]">
                {lastResults.map((item, idx) => (
                  <div key={`${item.phone}-${idx}`} className="p-2 flex items-start gap-2">
                    {item.status === "sent" ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-slate-800">{item.phone}</p>
                      {item.detail && (
                        <p className="text-slate-500 break-words">{item.detail}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Opt-Out Count & Recent Logs */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#b45309]" />
              <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                Son Duyuru Kayıtları
              </h3>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
              {optOuts.length} Opt-Out
            </span>
          </div>

          {logs.length === 0 ? (
            <p className="text-xs text-slate-400">Henüz toplu duyuru gönderimi yapılmadı.</p>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {logs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span className="font-mono">{log.templateName}</span>
                    <span className="text-[10px] font-normal text-slate-500">
                      {new Date(log.createdAt).toLocaleString("tr-TR")}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    İletilen: <strong>{log.sentCount}</strong> · Hatalı:{" "}
                    <strong>{log.failedCount}</strong> · Opt-out: <strong>{log.skippedOptOutCount}</strong>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
