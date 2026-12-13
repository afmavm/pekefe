"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Flame,
  Loader2,
  Megaphone,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import PrizmaQuickGrid from "./PrizmaQuickGrid";
import { PrizmaPageId } from "./types";

interface PrizmaContentStudioPageProps {
  products: any[];
  packs: any[];
  activePack: any;
  selectedProductId: string;
  onSelectProductId: (id: string) => void;
  onSelectPackId: (id: string) => void;
  selectedTone: "viral" | "heritage" | "promo" | "luxury" | "ugc";
  onSelectTone: (t: "viral" | "heritage" | "promo" | "luxury" | "ugc") => void;
  selectedPillar: "product_spotlight" | "educational" | "brand_story" | "campaign_sales";
  onSelectPillar: (p: "product_spotlight" | "educational" | "brand_story" | "campaign_sales") => void;
  selectedAudience: string;
  onChangeAudience: (a: string) => void;
  publishGoal: string;
  onChangePublishGoal: (g: string) => void;
  customBrief: string;
  onChangeCustomBrief: (val: string) => void;
  onGenerate: () => void;
  generating: boolean;
  onPublishTarget: (
    packId: string,
    target: "instagramPost" | "instagramStory" | "facebookPost" | "whatsapp" | "youtube" | "googleBusiness" | "all"
  ) => Promise<void> | void;
  publishingKey: string | null;
  onDeletePack: (packId: string) => Promise<void> | void;
  onSavePackPatch: (packId: string, patch: any) => Promise<void>;
  onNavigatePage: (page: PrizmaPageId) => void;
  aiCapabilities?: any;
}

const TONE_OPTIONS: Array<{
  id: "viral" | "heritage" | "ugc" | "luxury" | "promo";
  label: string;
}> = [
  { id: "viral", label: "Keşfet & Kanca (Viral)" },
  { id: "heritage", label: "Zanaat & Hikâye" },
  { id: "ugc", label: "Sofra & Samimi" },
  { id: "luxury", label: "Şeffaf Üretim" },
  { id: "promo", label: "Sezon & Hasat" },
];

const PILLAR_OPTIONS: Array<{
  id: "product_spotlight" | "educational" | "brand_story" | "campaign_sales";
  label: string;
}> = [
  { id: "product_spotlight", label: "Ürün Vitrini" },
  { id: "educational", label: "Bilgi & İtiraz Giderme" },
  { id: "brand_story", label: "İspir & Marka Hikâyesi" },
  { id: "campaign_sales", label: "Sezonluk Seçki" },
];

const AUDIENCE_OPTIONS = [
  "Segment A: Doğal Sofra & Aile Alıcısı",
  "Segment B: Gurme & Hediyelik Seçici",
  "Segment C: Memleket Hasreti & Yöresel",
  "Segment D: B2B Şarküteri, Otel & Restoran",
];

const GOAL_OPTIONS = [
  "Kaydetme + Yorum Tetikleme & pekefe.com Trafiği",
  "İlk 3 Sn Keşfet Erişimi & Yeni Takipçi",
  "Marka Güveni & İtiraz Çözümü",
  "WhatsApp & B2B Toptan Talep Başlatma",
];

export default function PrizmaContentStudioPage({
  products,
  packs,
  activePack,
  selectedProductId,
  onSelectProductId,
  onSelectPackId,
  selectedTone,
  onSelectTone,
  selectedPillar,
  onSelectPillar,
  selectedAudience,
  onChangeAudience,
  publishGoal,
  onChangePublishGoal,
  customBrief,
  onChangeCustomBrief,
  onGenerate,
  generating,
  onPublishTarget,
  publishingKey,
  onDeletePack,
  onSavePackPatch,
  onNavigatePage,
  aiCapabilities,
}: PrizmaContentStudioPageProps) {
  const [packQuery, setPackQuery] = useState("");
  const [showAlgoDetails, setShowAlgoDetails] = useState(true);

  const filteredPacks = (packs || []).filter((pk) =>
    !packQuery.trim()
      ? true
      : String(pk.productName || "").toLowerCase().includes(packQuery.toLowerCase())
  );

  const algo = activePack?.algorithmReport;
  const guardrail = activePack?.guardrailAudit;

  return (
    <div className="space-y-8">
      {/* Page Hero + Prompt Workbench Card */}
      <section aria-labelledby="studio-heading" className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-3xl space-y-2">
            <h1
              id="studio-heading"
              className="text-3xl sm:text-[40px] font-bold text-[#241916] leading-tight"
            >
              PEKEFE için çok kanallı içerik stüdyosu
            </h1>
            <p className="text-sm sm:text-base text-[#57423C] leading-relaxed max-w-prose">
              pekefe.com ürün özetinizi seçin; Google Gemini 2.5 Pro + Flash, Marka Anayasası
              denetimi ve 2026 erişim algoritmasıyla tüm kanallara tam görünür içerik üretsin.
            </p>
          </div>
          <span className="self-start lg:self-end inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#DEC0B8]/60 text-xs font-semibold text-[#241916]">
            <Sparkles className="w-3.5 h-3.5 text-[#973311]" />
            {aiCapabilities?.textModel || "Google Gemini 2.5 Pro + 2.5 Flash"}
          </span>
        </div>

        {/* Prompt Workbench Card */}
        <div className="prizma-card p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-4 space-y-1.5">
              <label className="block text-xs font-semibold text-[#241916]">
                pekefe.com Ürün Seçimi
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => onSelectProductId(e.target.value)}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-3 text-xs sm:text-sm font-medium text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-5 space-y-1.5">
              <label className="block text-xs font-semibold text-[#241916]">
                Kampanya fikri veya ürün vurgusu (Fiyatsız Marka Dili)
              </label>
              <input
                type="text"
                value={customBrief}
                onChange={(e) => onChangeCustomBrief(e.target.value)}
                placeholder="Örn. İspir güneşinde kurutma, keten hasavan hasadı, %0 ilave şeker..."
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3.5 py-3 text-xs sm:text-sm text-[#241916] placeholder:text-[#57423C]/65 focus:bg-white focus:border-[#973311] focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3 flex items-center lg:justify-end">
              <button
                type="button"
                onClick={onGenerate}
                disabled={generating || !selectedProductId}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#973311] hover:bg-[#B84A27] text-white text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                {generating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{generating ? "Üretiliyor..." : "Tüm Kanallar İçin Üret"}</span>
              </button>
            </div>
          </div>

          {/* Pillar, Audience & Goal Strategy Row */}
          <div className="pt-3 border-t border-[#DEC0B8]/40 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#57423C]">
                İçerik Sütunu (Marketing Strategy)
              </label>
              <select
                value={selectedPillar}
                onChange={(e) => onSelectPillar(e.target.value as any)}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 text-xs font-medium text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
              >
                {PILLAR_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#57423C]">
                Hedef Kitle Personası
              </label>
              <select
                value={selectedAudience}
                onChange={(e) => onChangeAudience(e.target.value)}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 text-xs font-medium text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
              >
                {AUDIENCE_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#57423C]">
                Yayın Amacı &amp; KPI
              </label>
              <select
                value={publishGoal}
                onChange={(e) => onChangePublishGoal(e.target.value)}
                className="w-full rounded-xl border border-[#DEC0B8] bg-[#FFF8F6] px-3 py-2 text-xs font-medium text-[#241916] focus:bg-white focus:border-[#973311] focus:outline-none"
              >
                {GOAL_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tone Pills & Status */}
          <div className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#57423C]">İçerik Tonu:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {TONE_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTone(t.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      selectedTone === t.id
                        ? "bg-[#973311] text-white"
                        : "bg-[#FFF1ED] text-[#57423C] hover:text-[#241916]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57423C]">
              <CheckCircle2 className="w-4 h-4 text-[#166534]" />
              <span>
                {activePack
                  ? `${activePack.productName} · ${activePack.modelUsed || "Akıllı Motor"}`
                  : "Ürünü seçip içerik üretin"}
              </span>
            </div>
          </div>
        </div>

        {/* Quick-Access Studio Modules */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigatePage("campaign-kit")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#241916] shadow-[0_2px_8px_rgba(36,25,22,0.04)] border border-[#DEC0B8]/50 hover:bg-[#FFF1ED] text-xs font-semibold transition cursor-pointer"
          >
            <Megaphone className="w-4 h-4 text-[#973311]" />
            <span>PEKEFE Ürün Kampanya Seti</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#57423C]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage("ai-hub")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#241916] shadow-[0_2px_8px_rgba(36,25,22,0.04)] border border-[#DEC0B8]/50 hover:bg-[#FFF1ED] text-xs font-semibold transition cursor-pointer"
          >
            <Cpu className="w-4 h-4 text-[#973311]" />
            <span>Yapay Zeka Asistanları &amp; Anayasa</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#57423C]" />
          </button>

          {activePack && (
            <button
              type="button"
              onClick={() => onPublishTarget(activePack.id, "all")}
              disabled={publishingKey === `${activePack.id}:all`}
              className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2C221E] text-white hover:bg-[#241916] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              {publishingKey === `${activePack.id}:all` ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Tüm Bağlı Kanallara Yayınla</span>
            </button>
          )}
        </div>
      </section>

      {/* Viral Erişim Algoritması + Marka Anayasası Scorecard */}
      {activePack && algo && (
        <section className="prizma-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#973311] text-white font-mono text-xs font-bold">
                <Flame className="w-3.5 h-3.5" />
                Erişim Algoritması: {algo.totalScore} / 100
              </span>
              <span className="text-xs font-bold text-[#241916]">{algo.tierLabel}</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  guardrail?.passed === false
                    ? "bg-[#FFDAD6] text-[#BA1A1A]"
                    : "bg-[#166534]/10 text-[#166534]"
                }`}
              >
                {guardrail?.passed === false ? (
                  <>
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Anayasa Engeli ({guardrail.blockCount})
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Marka Anayasası Tam Uyumlu ({guardrail?.score ?? 100}/100)
                  </>
                )}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowAlgoDetails((v) => !v)}
              className="text-xs font-semibold text-[#973311] hover:underline cursor-pointer"
            >
              {showAlgoDetails ? "Detayı Gizle" : "Algoritma Analizini Göster"}
            </button>
          </div>

          {showAlgoDetails && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-[#DEC0B8]/40">
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(algo.metrics || []).map((m: any) => (
                  <div key={m.key} className="rounded-xl bg-[#FFF8F6] border border-[#DEC0B8]/50 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-[#57423C]">{m.label}</span>
                      <span className="font-mono text-[#241916]">
                        {m.score}/{m.max}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#FFE9E4] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#973311]"
                        style={{ width: `${Math.round((m.score / m.max) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-[#57423C] leading-snug">{m.note}</p>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-5 rounded-xl bg-[#FFF1ED] p-3.5 space-y-1.5 text-xs">
                <span className="font-bold text-[#973311] block">
                  Kitle Büyütme &amp; Yayın Önerisi
                </span>
                <ul className="space-y-1 text-[#241916]">
                  {(algo.actionableTips || []).map((tip: string, i: number) => (
                    <li key={i} className="leading-snug">
                      • {tip}
                    </li>
                  ))}
                  {guardrail?.violations?.slice(0, 2).map((v: any, i: number) => (
                    <li key={`v-${i}`} className="text-[#BA1A1A] font-semibold leading-snug">
                      • [{v.field}] {v.message} {v.matchedText ? `("${v.matchedText}")` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Pack Switcher Strip */}
      {packs.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#57423C]">
              Üretilmiş Kampanya Paketleri ({packs.length})
            </span>
            {packs.length > 4 && (
              <input
                type="search"
                value={packQuery}
                onChange={(e) => setPackQuery(e.target.value)}
                placeholder="Paketlerde ara..."
                className="rounded-full border border-[#DEC0B8] bg-white px-3.5 py-1 text-xs text-[#241916] focus:border-[#973311] focus:outline-none"
              />
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {filteredPacks.map((pk) => {
              const isSelected = activePack?.id === pk.id;
              return (
                <div
                  key={pk.id}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-full pl-3.5 pr-2 py-1.5 text-xs font-semibold border transition ${
                    isSelected
                      ? "bg-[#973311] text-white border-[#973311] shadow-xs"
                      : "bg-white text-[#241916] border-[#DEC0B8]/60 hover:bg-[#FFF1ED]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectPackId(pk.id)}
                    className="cursor-pointer whitespace-nowrap"
                  >
                    {pk.productName}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePack(pk.id)}
                    title="Paketi Sil"
                    className={`p-1 rounded-full cursor-pointer ${
                      isSelected ? "hover:bg-white/20 text-white/85" : "hover:bg-[#FFE9E4] text-[#57423C]"
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Full-View Channel Cards */}
      {activePack ? (
        <PrizmaQuickGrid
          pack={activePack}
          onRegeneratePack={onGenerate}
          regenerating={generating}
          onPublishTarget={onPublishTarget}
          publishingKey={publishingKey}
          onSavePackPatch={onSavePackPatch}
        />
      ) : (
        <div className="prizma-card p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#241916]">Henüz kayıtlı içerik paketi yok.</p>
          <p className="text-xs text-[#57423C]">
            Yukarıdan bir PEKEFE ürünü seçip &ldquo;Tüm Kanallar İçin Üret&rdquo; butonuna tıklayın.
          </p>
        </div>
      )}
    </div>
  );
}
