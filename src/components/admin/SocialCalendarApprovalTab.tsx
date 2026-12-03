"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Send,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "DRAFT (Taslak)", cls: "bg-slate-100 text-slate-700" },
  AI_GENERATED: { label: "AI_GENERATED (Onay Bekliyor)", cls: "bg-blue-50 text-blue-700 border border-blue-200" },
  IN_REVIEW: { label: "IN_REVIEW (İncelemede)", cls: "bg-amber-50 text-amber-800 border border-amber-200" },
  REVISION_REQUIRED: { label: "REVISION_REQUIRED (Revizyon)", cls: "bg-rose-50 text-rose-700 border border-rose-200" },
  APPROVED: { label: "APPROVED (Yönetici Onaylı)", cls: "bg-emerald-50 text-emerald-700 border border-emerald-200" },
  SCHEDULED: { label: "SCHEDULED (Planlandı)", cls: "bg-indigo-50 text-indigo-700 border border-indigo-200" },
  PUBLISHED: { label: "PUBLISHED (Yayınlandı)", cls: "bg-emerald-600 text-white" },
  FAILED: { label: "FAILED (Başarısız)", cls: "bg-rose-600 text-white" },
};

interface SocialCalendarApprovalTabProps {
  packs: any[];
  onUpdated: () => void;
  onPublishApproved: (packId: string) => void;
  publishingKey: string | null;
}

export default function SocialCalendarApprovalTab({
  packs,
  onUpdated,
  onPublishApproved,
  publishingKey,
}: SocialCalendarApprovalTabProps) {
  const [range, setRange] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [scheduleInputs, setScheduleInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const updateWorkflow = async (packId: string, approvalStatus: string, scheduledAt?: string | null) => {
    setBusyId(packId);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set-workflow",
          packId,
          approvalStatus,
          ...(scheduledAt !== undefined ? { scheduledAt } : {}),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(`İçerik durumu güncellendi: ${approvalStatus}`);
        onUpdated();
      } else {
        toast.error(json.error || "Durum güncellenemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setBusyId(null);
    }
  };

  const now = Date.now();
  const rangeMs = range === "daily" ? 86400000 : range === "weekly" ? 7 * 86400000 : 30 * 86400000;

  const filteredPacks = (packs || []).filter((p) => {
    const st = p.approvalStatus || "AI_GENERATED";
    if (statusFilter !== "ALL" && st !== statusFilter) return false;
    const refTime = new Date(p.scheduledAt || p.createdAt).getTime();
    return Math.abs(now - refTime) <= rangeMs;
  });

  return (
    <div className="space-y-5">
      {/* Üst Filtre Çubuğu (Takvim Aralığı + Durum Filtresi) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#C58B32]" />
          <span className="text-sm font-black text-[#493326]">İçerik Takvimi &amp; Yönetici Onay Merkezi</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {(["daily", "weekly", "monthly"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                range === r ? "bg-[#493326] text-[#F2EBDD]" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {r === "daily" ? "Günlük" : r === "weekly" ? "Haftalık" : "Aylık"}
            </button>
          ))}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-700"
          >
            <option value="ALL">Tüm Durumlar ({packs.length})</option>
            {Object.keys(STATUS_BADGES).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Paket Onay & Zamanlama Listesi */}
      {filteredPacks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
          Seçili takvim aralığı veya durum filtresinde içerik paketi bulunmuyor.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPacks.map((pack) => {
            const st = pack.approvalStatus || "AI_GENERATED";
            const badge = STATUS_BADGES[st] || STATUS_BADGES.AI_GENERATED;
            const audit = pack.guardrailAudit;
            const canPublish = ["APPROVED", "SCHEDULED", "PUBLISHED"].includes(st) && (!audit || audit.passed);
            const schedVal = scheduleInputs[pack.id] ?? (pack.scheduledAt ? pack.scheduledAt.slice(0, 16) : "");

            return (
              <div
                key={pack.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${badge.cls}`}>
                      {badge.label}
                    </span>
                    {audit ? (
                      audit.passed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" /> Guardrail: {audit.score}/100
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full">
                          <ShieldAlert className="w-3 h-3" /> {audit.blockCount} Engel · {audit.score}/100
                        </span>
                      )
                    ) : null}
                    {pack.scheduledAt && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                        <Clock className="w-3 h-3" /> {new Date(pack.scheduledAt).toLocaleString("tr-TR")}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-black text-[#292A28] truncate">{pack.productName}</h4>
                  <p className="text-xs text-slate-600 line-clamp-1">
                    {pack.contentIntelligence?.hook || pack.instagram?.post?.hook}
                  </p>
                  {audit && !audit.passed && audit.violations?.length > 0 && (
                    <div className="mt-1 p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800 space-y-0.5">
                      {audit.violations.slice(0, 3).map((v: any, idx: number) => (
                        <p key={idx} className="flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          <strong>{v.field}:</strong> {v.message} {v.matchedText ? `("${v.matchedText}")` : ""}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Onay, Zamanlama & Yayın Aksiyonları */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    type="datetime-local"
                    value={schedVal}
                    onChange={(e) => setScheduleInputs({ ...scheduleInputs, [pack.id]: e.target.value })}
                    className="border border-slate-300 rounded-lg px-2 py-1.5 text-[11px] bg-white"
                  />
                  <button
                    disabled={busyId === pack.id || !schedVal}
                    onClick={() => updateWorkflow(pack.id, "SCHEDULED", new Date(schedVal).toISOString())}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" /> Planla
                  </button>
                  <button
                    disabled={busyId === pack.id}
                    onClick={() => updateWorkflow(pack.id, "APPROVED")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Onayla
                  </button>
                  <button
                    disabled={busyId === pack.id}
                    onClick={() => updateWorkflow(pack.id, "REVISION_REQUIRED")}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Revizyon
                  </button>
                  <button
                    disabled={!canPublish || publishingKey === `${pack.id}:all`}
                    onClick={() => onPublishApproved(pack.id)}
                    title={canPublish ? "Onaylı içeriği bağlı API kanallarında yayınla" : "Önce Onayla (APPROVED) zorunludur"}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#493326] text-[#F2EBDD] text-xs font-bold hover:bg-[#36241a] disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Yayınla
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
