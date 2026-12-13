"use client";

import React from "react";
import {
  BarChart3,
  CalendarDays,
  Cpu,
  Download,
  Layers,
  Megaphone,
  Mic,
  SlidersHorizontal,
  Sparkles,
  Store,
} from "lucide-react";
import { PrizmaPageId, PRIZMA_NAV_ITEMS } from "./types";

interface PrizmaShellProps {
  activePage: PrizmaPageId;
  onSelectPage: (page: PrizmaPageId) => void;
  brandVoiceLabel?: string;
  onExportAll: () => void;
  children: React.ReactNode;
}

const MOBILE_BOTTOM_IDS: PrizmaPageId[] = ["studio", "ai-generator", "calendar", "analytics"];

export default function PrizmaShell({
  activePage,
  onSelectPage,
  brandVoiceLabel = "Doğal & Zanaatkâr",
  onExportAll,
  children,
}: PrizmaShellProps) {
  const renderIcon = (id: PrizmaPageId, cls = "w-5 h-5") => {
    switch (id) {
      case "studio":
        return <Layers className={cls} />;
      case "ai-generator":
        return <Sparkles className={cls} />;
      case "calendar":
        return <CalendarDays className={cls} />;
      case "campaign-kit":
        return <Megaphone className={cls} />;
      case "brand-settings":
        return <SlidersHorizontal className={cls} />;
      case "analytics":
        return <BarChart3 className={cls} />;
      case "ai-hub":
        return <Cpu className={cls} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8F6] text-[#241916]">
      {/* Sticky Top Studio Header — Exact Prizma Shell */}
      <header className="sticky top-0 z-30 bg-[#FFF8F6]/95 backdrop-blur-xs border-b border-[#DEC0B8]/50">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Brand Lockup + Store Pill */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onSelectPage("studio")}
              className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#973311] cursor-pointer shrink-0"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#973311] text-white shadow-xs">
                <Layers className="w-4 h-4" />
              </span>
              <div className="text-left">
                <span className="font-prizma-display text-lg font-bold text-[#241916] block leading-none">
                  Prizma
                </span>
                <span className="md:hidden text-[11px] font-semibold text-[#57423C] block mt-0.5">
                  PEKEFE • İspir
                </span>
              </div>
            </button>

            <span className="hidden sm:inline-block h-5 w-px bg-[#DEC0B8]/70 shrink-0" aria-hidden="true" />

            <div className="hidden 2xl:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1ED] shrink-0">
              <Store className="w-3.5 h-3.5 text-[#973311]" />
              <span className="text-xs font-semibold text-[#241916]">
                PEKEFE • İspir Yöresel Ürünler
              </span>
            </div>

            {/* Desktop Soft Pill Page Navigation (All 7 Stitch Screens) */}
            <nav
              aria-label="Prizma Stüdyo Sayfaları"
              className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[#FFF1ED] border border-[#DEC0B8]/40 overflow-x-auto max-w-full"
            >
              {PRIZMA_NAV_ITEMS.map((item) => {
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => onSelectPage(item.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                      active
                        ? "bg-white text-[#241916] shadow-xs"
                        : "text-[#57423C] hover:text-[#241916]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Voice Badge & Global Export */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xl:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white shadow-[0_2px_8px_rgba(36,25,22,0.04)] border border-[#DEC0B8]/40">
              <Mic className="w-3.5 h-3.5 text-[#005C7A]" />
              <span className="text-xs font-semibold text-[#57423C]">
                Marka Sesi: {brandVoiceLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={onExportAll}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full bg-white text-[#241916] border border-[#DEC0B8] hover:bg-[#FFF1ED] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#973311]" />
              <span className="hidden sm:inline">Tümünü Dışa Aktar</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Module Bar (all secondary pages reachable in 1 tap on mobile) */}
        <div className="md:hidden px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
          {PRIZMA_NAV_ITEMS.filter((n) => !MOBILE_BOTTOM_IDS.includes(n.id)).map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPage(item.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#973311] text-white shadow-xs"
                    : "bg-white text-[#241916] border border-[#DEC0B8]/60"
                }`}
              >
                {renderIcon(item.id, "w-3.5 h-3.5")}
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Page Canvas */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {children}
      </main>

      {/* Fixed Mobile Bottom Navigation (Stitch Mobile Spec) */}
      <nav
        aria-label="Mobil alt gezinme"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-xs border-t border-[#DEC0B8]/60 px-2 py-1.5 grid grid-cols-4 gap-1 shadow-[0_-4px_16px_rgba(36,25,22,0.06)]"
      >
        {MOBILE_BOTTOM_IDS.map((id) => {
          const item = PRIZMA_NAV_ITEMS.find((n) => n.id === id)!;
          const active = activePage === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onSelectPage(id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                active ? "text-[#973311] bg-[#FFF1ED]" : "text-[#57423C]"
              }`}
            >
              {renderIcon(id, "w-4 h-4 mb-0.5")}
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
