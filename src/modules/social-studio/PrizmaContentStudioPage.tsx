"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Loader2,
  Megaphone,
  Send,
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
  customBrief: string;
  onChangeCustomBrief: (val: string) => void;
  onGenerate: () => void;
  generating: boolean;
  onPublishTarget: (packId: string, target: "instagram" | "facebook" | "all") => Promise<void> | void;
  publishingKey: string | null;
  onDeletePack: (packId: string) => Promise<void> | void;
  onSavePackPatch: (packId: string, patch: any) => Promise<void>;
  onNavigatePage: (page: PrizmaPageId) => void;
}

const TONE_OPTIONS: Array<{
  id: "heritage" | "ugc" | "luxury" | "promo";
  label: string;
}> = [
  { id: "heritage", label: "Zanaat & Hikâye" },
  { id: "ugc", label: "Sofra & Samimi" },
  { id: "luxury", label: "Şeffaf Üretim" },
  { id: "promo", label: "Kampanya Odaklı" },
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
  customBrief,
  onChangeCustomBrief,
  onGenerate,
  generating,
  onPublishTarget,
  publishingKey,
  onDeletePack,
  onSavePackPatch,
  onNavigatePage,
}: PrizmaContentStudioPageProps) {
  const [packQuery, setPackQuery] = useState("");

  const filteredPacks = (packs || []).filter((pk) =>
    !packQuery.trim()
      ? true
      : String(pk.productName || "").toLowerCase().includes(packQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Page Hero + Prompt Workbench Card (Stitch Desktop & Mobile Spec) */}
      <section aria-labelledby="studio-heading" className="space-y-5">
        <div className="max-w-3xl space-y-2">
          <h1
            id="studio-heading"
            className="text-3xl sm:text-[40px] font-bold text-[#241916] leading-tight"
          >
            PEKEFE için çok kanallı içerik stüdyosu
          </h1>
          <p className="text-sm sm:text-base text-[#57423C] leading-relaxed max-w-prose">
            pekefe.com ürün özetinizi seçin; Prizma, İspir Dut Gün Pekmezi, Yaprak Dut Pestili ve
            tüm yöresel ürünleriniz için dört platforma hazır içerikler üretsin.
          </p>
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
                Kampanya fikri veya ürün vurgusu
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
                <span>{generating ? "Üretiliyor..." : "4 Platform İçin Üret"}</span>
              </button>
            </div>
          </div>

          {/* Tone Pills & Live Status */}
          <div className="pt-3 border-t border-[#DEC0B8]/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#57423C]">İçerik Tonu:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {TONE_OPTIONS.map((t) => {
                  const active = selectedTone === t.id || (t.id === "heritage" && selectedTone === "viral");
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onSelectTone(t.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        active
                          ? "bg-[#973311] text-white"
                          : "bg-[#FFF1ED] text-[#57423C] hover:text-[#241916]"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57423C]">
              <CheckCircle2 className="w-4 h-4 text-[#166534]" />
              <span>
                {activePack
                  ? `${activePack.productName} için taslaklar hazır`
                  : "Ürünü seçip içerik üretin"}
              </span>
            </div>
          </div>
        </div>

        {/* Quick-Access Studio Modules (Matches Stitch chips) */}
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
            <span>Yapay Zeka Asistanları &amp; Antigravity</span>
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
              <span>Tüm Kanallara Gönder</span>
            </button>
          )}
        </div>
      </section>

      {/* Active Pack Switcher Strip (DB'deki kayıtlı paketler) */}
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

      {/* 4-Channel Editorial Grid */}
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
            Yukarıdan bir PEKEFE ürünü seçip &ldquo;4 Platform İçin Üret&rdquo; butonuna tıklayın.
          </p>
        </div>
      )}
    </div>
  );
}
