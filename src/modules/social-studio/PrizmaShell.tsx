"use client";

import React from "react";
import {
  CalendarClock,
  Download,
  Layers,
  Mic,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { PrizmaPageId, PRIZMA_NAV_ITEMS } from "./types";

interface PrizmaShellProps {
  activePage: PrizmaPageId;
  onSelectPage: (page: PrizmaPageId) => void;
  brandVoiceLabel?: string;
  autopilotEnabled?: boolean;
  onExportAll: () => void;
  children: React.ReactNode;
}

export default function PrizmaShell({
  activePage,
  onSelectPage,
  brandVoiceLabel = "Doğal & Zanaatkâr",
  autopilotEnabled = false,
  onExportAll,
  children,
}: PrizmaShellProps) {
  const renderIcon = (id: PrizmaPageId, cls = "w-4 h-4") => {
    switch (id) {
      case "studio":
        return <Sparkles className={cls} />;
      case "autopilot":
        return <CalendarClock className={cls} />;
      case "brand":
        return <ShieldCheck className={cls} />;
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

            {/* Desktop Soft Pill Page Navigation (3 Unified Hubs) */}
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
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                      active
                        ? "bg-white text-[#241916] shadow-xs"
                        : "text-[#57423C] hover:text-[#241916]"
                    }`}
                  >
                    {renderIcon(item.id, "w-3.5 h-3.5 text-[#973311]")}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Autopilot Status, Voice Badge & Global Export */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border ${
                autopilotEnabled
                  ? "bg-[#166534]/10 text-[#166534] border-[#166534]/20"
                  : "bg-white text-[#57423C] border-[#DEC0B8]/40"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${autopilotEnabled ? "bg-[#166534]" : "bg-[#DEC0B8]"}`} />
              {autopilotEnabled ? "Otopilot Aktif" : "Otopilot Manuel"}
            </span>

            <div className="hidden 2xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white shadow-[0_2px_8px_rgba(36,25,22,0.04)] border border-[#DEC0B8]/40">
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

        {/* Mobile Hub Switcher */}
        <div className="md:hidden px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
          {PRIZMA_NAV_ITEMS.map((item) => {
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
                {item.mobileLabel}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Page Canvas */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {children}
      </main>

      {/* Fixed Mobile Bottom Navigation */}
      <nav
        aria-label="Mobil alt gezinme"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-xs border-t border-[#DEC0B8]/60 px-2 py-1.5 grid grid-cols-3 gap-1 shadow-[0_-4px_16px_rgba(36,25,22,0.06)]"
      >
        {PRIZMA_NAV_ITEMS.map((item) => {
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => onSelectPage(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition cursor-pointer ${
                active ? "text-[#973311] bg-[#FFF1ED]" : "text-[#57423C]"
              }`}
            >
              {renderIcon(item.id, "w-4 h-4 mb-0.5")}
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
