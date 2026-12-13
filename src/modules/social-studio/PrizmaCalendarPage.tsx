"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Globe,
  Loader2,
  Maximize2,
  MessageSquare,
  PlaySquare,
  Plus,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PrizmaPageId } from "./types";

interface PrizmaCalendarPageProps {
  packs: any[];
  onRefreshData: () => Promise<void>;
  onPublishTarget: (
    packId: string,
    target: "instagramPost" | "instagramStory" | "facebookPost" | "whatsapp" | "youtube" | "googleBusiness" | "all"
  ) => Promise<void> | void;
  publishingKey: string | null;
  onSelectPackForStudio: (packId: string) => void;
  onNavigatePage: (page: PrizmaPageId) => void;
}

type ChannelFilter = "all" | "instagram" | "x" | "facebook" | "youtube";

interface CalendarSlot {
  slotId: string;
  packId: string;
  dayIndex: number;
  time: string;
  platform: "instagram" | "x" | "facebook" | "youtube";
  platformLabel: string;
  title: string;
  copy: string;
  approvalStatus: string;
  scheduledAt: string;
  image: string;
  reachScore: number;
  guardrailPassed: boolean;
}

const DAY_NAMES = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Hafta Sonu"];
const DEFAULT_TIMES = ["19:30", "12:15", "18:00", "20:00", "09:30", "11:00"];

export default function PrizmaCalendarPage({
  packs,
  onRefreshData,
  onPublishTarget,
  publishingKey,
  onSelectPackForStudio,
  onNavigatePage,
}: PrizmaCalendarPageProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [filter, setFilter] = useState<ChannelFilter>("all");
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [updatingSlot, setUpdatingSlot] = useState(false);
  const [scheduleInput, setScheduleInput] = useState("");
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  const slots: CalendarSlot[] = useMemo(() => {
    const out: CalendarSlot[] = [];
    const list = packs || [];
    list.forEach((pk, idx) => {
      const scheduledDate = pk.scheduledAt ? new Date(pk.scheduledAt) : null;
      const baseDay =
        scheduledDate && !Number.isNaN(scheduledDate.getTime())
          ? Math.min((scheduledDate.getDay() + 6) % 7, 5)
          : idx % 6;
      const status = String(pk.approvalStatus || "AI_GENERATED").toUpperCase();
      const reachScore = Number(pk.algorithmReport?.totalScore || 85);
      const guardrailPassed = pk.guardrailAudit?.passed !== false;

      out.push({
        slotId: `${pk.id}-ig`,
        packId: pk.id,
        dayIndex: baseDay,
        time: scheduledDate
          ? scheduledDate.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })
          : DEFAULT_TIMES[idx % DEFAULT_TIMES.length],
        platform: "instagram",
        platformLabel: "Instagram • Post / Carousel",
        title: `${pk.productName} Instagram`,
        copy: pk.instagram?.post?.caption || "",
        approvalStatus: status,
        scheduledAt: pk.scheduledAt || "",
        image: `/api/social-media/visual?packId=${encodeURIComponent(pk.id)}&format=ig-post&v=0`,
        reachScore,
        guardrailPassed,
      });

      if (pk.extendedPlatforms?.x?.singlePost) {
        out.push({
          slotId: `${pk.id}-x`,
          packId: pk.id,
          dayIndex: (baseDay + 1) % 6,
          time: "12:15",
          platform: "x",
          platformLabel: "X • Hikâye Flood",
          title: `${pk.productName} X Paylaşımı`,
          copy: pk.extendedPlatforms.x.singlePost,
          approvalStatus: status,
          scheduledAt: pk.scheduledAt || "",
          image: `/api/social-media/visual?packId=${encodeURIComponent(pk.id)}&format=fb-post&v=0`,
          reachScore,
          guardrailPassed,
        });
      }

      if (pk.facebook?.postText) {
        out.push({
          slotId: `${pk.id}-fb`,
          packId: pk.id,
          dayIndex: (baseDay + 2) % 6,
          time: "20:00",
          platform: "facebook",
          platformLabel: "Facebook • Topluluk",
          title: `${pk.productName} Facebook`,
          copy: pk.facebook.postText,
          approvalStatus: status,
          scheduledAt: pk.scheduledAt || "",
          image: `/api/social-media/visual?packId=${encodeURIComponent(pk.id)}&format=fb-post&v=0`,
          reachScore,
          guardrailPassed,
        });
      }

      if (pk.youtube?.shortsTitle) {
        out.push({
          slotId: `${pk.id}-yt`,
          packId: pk.id,
          dayIndex: (baseDay + 3) % 6,
          time: "19:30",
          platform: "youtube",
          platformLabel: "YouTube • Shorts",
          title: pk.youtube.shortsTitle,
          copy: pk.youtube.script0_30s || "",
          approvalStatus: status,
          scheduledAt: pk.scheduledAt || "",
          image: `/api/social-media/visual?packId=${encodeURIComponent(pk.id)}&format=yt-shorts&v=0`,
          reachScore,
          guardrailPassed,
        });
      }
    });
    return out;
  }, [packs]);

  const filteredSlots = useMemo(() => {
    return slots.filter((s) => filter === "all" || s.platform === filter);
  }, [slots, filter]);

  const selectedSlot = useMemo(() => {
    return filteredSlots.find((s) => s.slotId === selectedSlotId) || filteredSlots[0] || null;
  }, [filteredSlots, selectedSlotId]);

  const weekLabel = useMemo(() => {
    const now = new Date();
    const day = now.getDay();
    const diffToMon = (day === 0 ? -6 : 1 - day) + weekOffset * 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMon);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const fmt = (d: Date) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
    return `${fmt(monday)} – ${fmt(sunday)} ${sunday.getFullYear()}`;
  }, [weekOffset]);

  const stats = useMemo(() => {
    const readyCount = (packs || []).filter((p) =>
      ["APPROVED", "SCHEDULED", "PUBLISHED"].includes(String(p.approvalStatus || "").toUpperCase())
    ).length;
    const pendingCount = (packs || []).filter(
      (p) => !["APPROVED", "SCHEDULED", "PUBLISHED"].includes(String(p.approvalStatus || "").toUpperCase())
    ).length;
    return {
      totalSlots: filteredSlots.length,
      ready: readyCount,
      pending: pendingCount,
    };
  }, [packs, filteredSlots]);

  const handleWorkflowUpdate = async (status: "APPROVED" | "SCHEDULED") => {
    if (!selectedSlot) return;
    setUpdatingSlot(true);
    try {
      const res = await fetch("/api/admin/social-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set-workflow",
          packId: selectedSlot.packId,
          approvalStatus: status,
          scheduledAt: scheduleInput
            ? new Date(scheduleInput).toISOString()
            : selectedSlot.scheduledAt || new Date().toISOString(),
        }),
      });
      if (res.ok) {
        toast.success(status === "SCHEDULED" ? "Prime saat için yayın planlandı!" : "İçerik onaylandı!");
        await onRefreshData();
      } else {
        const j = await res.json().catch(() => ({}));
        toast.error(j.error || "İşlem başarısız.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setUpdatingSlot(false);
    }
  };

  const applyPrimeTimePreset = (hourMinute: string) => {
    const [hh, mm] = hourMinute.split(":").map(Number);
    const d = new Date();
    if (d.getHours() >= hh) d.setDate(d.getDate() + 1);
    d.setHours(hh, mm, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    setScheduleInput(
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    );
  };

  const statusBadge = (status: string) => {
    const upper = status.toUpperCase();
    if (upper === "PUBLISHED") {
      return (
        <span className="self-start px-2.5 py-0.5 rounded-full bg-[#166534]/15 text-[#166534] text-[11px] font-semibold">
          Yayınlandı
        </span>
      );
    }
    if (upper === "APPROVED" || upper === "SCHEDULED") {
      return (
        <span className="self-start px-2.5 py-0.5 rounded-full bg-[#166534]/10 text-[#166534] text-[11px] font-semibold">
          {upper === "SCHEDULED" ? "Planlandı" : "Yayına Hazır"}
        </span>
      );
    }
    if (upper === "REVISION_REQUIRED") {
      return (
        <span className="self-start px-2.5 py-0.5 rounded-full bg-[#FFDAD6] text-[#BA1A1A] text-[11px] font-semibold">
          Anayasa Revizyonu
        </span>
      );
    }
    return (
      <span className="self-start px-2.5 py-0.5 rounded-full bg-[#FFE4B5] text-[#663C00] text-[11px] font-semibold">
        Onay Bekliyor
      </span>
    );
  };

  const platformIcon = (platform: CalendarSlot["platform"]) => {
    if (platform === "instagram") return <Camera className="w-3.5 h-3.5 text-[#973311]" />;
    if (platform === "facebook") return <Globe className="w-3.5 h-3.5 text-[#005C7A]" />;
    if (platform === "youtube") return <PlaySquare className="w-3.5 h-3.5 text-[#973311]" />;
    return <MessageSquare className="w-3.5 h-3.5 text-[#241916]" />;
  };

  return (
    <div className="space-y-8">
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 bg-[#241916]/85 flex items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <div className="bg-[#FFF8F6] rounded-2xl p-4 max-w-3xl max-h-[92vh] relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomImage(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-[#2C221E] text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={zoomImage} alt="Takvim önizlemesi" className="max-h-[82vh] w-auto object-contain rounded-xl" />
          </div>
        </div>
      )}

      {/* Header & Glanceable Weekly Metrics */}
      <section aria-labelledby="calendar-heading" className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 id="calendar-heading" className="text-3xl sm:text-[40px] font-bold text-[#241916] leading-tight">
            İçerik Takvimi ve Planlama
          </h1>
          <p className="text-sm sm:text-base text-[#57423C]">
            PEKEFE İspir lezzetleri için haftalık yayın akışınızı Prime-Time keşfet pencerelerine
            göre planlayın ve onaylayın.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="prizma-card px-4 sm:px-5 py-3.5 space-y-1">
            <span className="block text-[11px] font-semibold text-[#57423C]">Planlanan Slot</span>
            <span className="font-prizma-display text-xl sm:text-2xl font-bold text-[#241916] tabular-nums">
              {stats.totalSlots}
            </span>
          </div>
          <div className="prizma-card px-4 sm:px-5 py-3.5 space-y-1">
            <span className="block text-[11px] font-semibold text-[#57423C]">Onaylı / Planlı</span>
            <span className="font-prizma-display text-xl sm:text-2xl font-bold text-[#166534] tabular-nums">
              {stats.ready}
            </span>
          </div>
          <div className="prizma-card px-4 sm:px-5 py-3.5 space-y-1">
            <span className="block text-[11px] font-semibold text-[#57423C]">Onay Bekleyen</span>
            <span className="font-prizma-display text-xl sm:text-2xl font-bold text-[#973311] tabular-nums">
              {stats.pending}
            </span>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <section className="prizma-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FFF1ED]">
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w - 1)}
              aria-label="Önceki hafta"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-white text-[#241916] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-semibold text-[#241916] tabular-nums">{weekLabel}</span>
            <button
              type="button"
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Sonraki hafta"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-white text-[#241916] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#FFF1ED]">
            {(
              [
                { id: "all", label: "Tümü" },
                { id: "instagram", label: "Instagram" },
                { id: "x", label: "X" },
                { id: "facebook", label: "Facebook" },
                { id: "youtube", label: "YouTube" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  filter === f.id
                    ? "bg-white text-[#241916] shadow-xs"
                    : "text-[#57423C] hover:text-[#241916]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigatePage("studio")}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold shadow-xs transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Yeni İçerik Üret
        </button>
      </section>

      {/* Weekly Schedule Grid + Full Uncropped Inspector */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DAY_NAMES.map((dayName, dayIdx) => {
            const daySlots = filteredSlots.filter((s) => s.dayIndex === dayIdx);
            return (
              <div
                key={dayName}
                className="rounded-2xl bg-[#FFF1ED]/80 border border-[#DEC0B8]/50 p-3.5 space-y-3 min-h-[180px]"
              >
                <header className="flex items-center justify-between pb-2 border-b border-[#DEC0B8]/50">
                  <span className="text-sm font-bold text-[#241916]">{dayName}</span>
                  <span className="font-mono text-[11px] text-[#57423C] tabular-nums">
                    {daySlots.length} içerik
                  </span>
                </header>

                {daySlots.length === 0 ? (
                  <p className="text-[11px] text-[#57423C]/70 py-6 text-center">
                    Bu gün için planlı gönderi yok
                  </p>
                ) : (
                  daySlots.map((slot) => {
                    const isActive = selectedSlot?.slotId === slot.slotId;
                    return (
                      <button
                        key={slot.slotId}
                        type="button"
                        onClick={() => setSelectedSlotId(slot.slotId)}
                        className={`w-full text-left rounded-xl bg-white p-3.5 shadow-[0_4px_12px_rgba(36,25,22,0.05)] flex flex-col gap-2 transition cursor-pointer ${
                          isActive ? "ring-2 ring-[#973311]" : "hover:bg-[#FFF8F6]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#241916] capitalize">
                            {platformIcon(slot.platform)}
                            {slot.platform}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-[#57423C]">
                            {slot.time}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#241916] line-clamp-2">{slot.title}</p>
                        <div className="flex items-center justify-between gap-1">
                          {statusBadge(slot.approvalStatus)}
                          <span className="font-mono text-[10px] font-semibold text-[#973311]">
                            {slot.reachScore}p
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Slot Inspector Panel (Uncropped Image + Prime Time + Approval) */}
        <aside className="xl:col-span-4 prizma-card p-5 space-y-4">
          {selectedSlot ? (
            <>
              <header className="flex items-start justify-between gap-2 pb-3 border-b border-[#DEC0B8]/40">
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#973311]">
                    {selectedSlot.platformLabel}
                  </span>
                  <h2 className="text-base font-bold text-[#241916] mt-0.5 truncate">
                    {selectedSlot.title}
                  </h2>
                </div>
                {statusBadge(selectedSlot.approvalStatus)}
              </header>

              {/* Full Uncropped Preview Image */}
              <div className="relative rounded-xl overflow-hidden bg-[#2C221E]/5 border border-[#DEC0B8]/50 flex items-center justify-center p-2">
                <img
                  src={selectedSlot.image}
                  alt={selectedSlot.title}
                  className="max-h-[380px] w-auto object-contain rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setZoomImage(selectedSlot.image)}
                  className="absolute top-3 right-3 p-2 rounded-full bg-[#2C221E]/80 text-white hover:bg-[#973311] cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-[#166534]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {selectedSlot.guardrailPassed ? "Anayasa Uyumlu" : "Anayasa İhlali"}
                </span>
                <span className="font-mono text-[#973311]">Erişim Puanı: {selectedSlot.reachScore}/100</span>
              </div>

              <div className="rounded-xl bg-[#FFF1ED] px-3.5 py-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#241916]">
                    <Calendar className="w-4 h-4 text-[#973311]" />
                    Prime-Time Zamanlama
                  </span>
                  <span className="font-mono text-xs text-[#57423C] tabular-nums">
                    {DAY_NAMES[selectedSlot.dayIndex]} · {selectedSlot.time}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {["12:15", "19:30", "21:00"].map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => applyPrimeTimePreset(pt)}
                      className="px-2.5 py-1 rounded-full bg-white text-[11px] font-mono font-semibold text-[#973311] hover:bg-[#FFE9E4] cursor-pointer"
                    >
                      {pt}
                    </button>
                  ))}
                </div>
                <input
                  type="datetime-local"
                  value={scheduleInput}
                  onChange={(e) => setScheduleInput(e.target.value)}
                  className="w-full rounded-lg border border-[#DEC0B8] bg-white px-2.5 py-1.5 text-xs text-[#241916] focus:border-[#973311] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-xs font-semibold text-[#57423C]">Tam Yayın Metni</span>
                <p className="text-xs text-[#241916] leading-relaxed whitespace-pre-line max-h-48 overflow-y-auto pr-1">
                  {selectedSlot.copy || "Bu slot için metin taslağı hazırlanıyor."}
                </p>
              </div>

              <footer className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPackForStudio(selectedSlot.packId);
                    onNavigatePage("studio");
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFF1ED] text-[#241916] hover:bg-[#FFE9E4] text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Stüdyoda Aç
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleWorkflowUpdate(scheduleInput ? "SCHEDULED" : "APPROVED")}
                    disabled={updatingSlot}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {updatingSlot ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    {scheduleInput ? "Planla" : "Onayla"}
                  </button>

                  {(selectedSlot.platform === "instagram" || selectedSlot.platform === "facebook") && (
                    <button
                      type="button"
                      onClick={() =>
                        onPublishTarget(
                          selectedSlot.packId,
                          selectedSlot.platform === "facebook" ? "facebookPost" : "instagramPost"
                        )
                      }
                      disabled={
                        publishingKey ===
                        `${selectedSlot.packId}:${
                          selectedSlot.platform === "facebook" ? "facebookPost" : "instagramPost"
                        }`
                      }
                      title="Canlı Yayınla"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#2C221E] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </footer>
            </>
          ) : (
            <p className="text-xs text-[#57423C] text-center py-10">
              İncelemek için soldaki takvimden bir içerik slotu seçin.
            </p>
          )}
        </aside>
      </section>
    </div>
  );
}
