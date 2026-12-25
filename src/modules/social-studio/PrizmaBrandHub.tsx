"use client";

import { useState } from "react";
import { Cpu, LayoutTemplate, Megaphone, SlidersHorizontal } from "lucide-react";
import SocialVisualTemplatesStudio from "@/components/admin/SocialVisualTemplatesStudio";
import PrizmaBrandSettingsPage from "./PrizmaBrandSettingsPage";
import PrizmaAiHubTab from "./PrizmaAiHubTab";
import PrizmaCampaignKitTab from "./PrizmaCampaignKitTab";

interface PrizmaBrandHubProps {
  settings: any;
  onChangeSettings: (next: any) => void;
  onSaveSettings: () => Promise<void>;
  saving: boolean;
  packs: any[];
  activePack: any;
  products: any[];
  aiCapabilities?: any;
  brandBrain?: any;
  onRefreshData: () => Promise<void>;
  onGenerateForProduct: (productId: string) => Promise<void>;
  generating: boolean;
}

type BrandSubTab = "connections" | "templates" | "constitution" | "campaign-kit";

export default function PrizmaBrandHub({
  settings,
  onChangeSettings,
  onSaveSettings,
  saving,
  packs,
  activePack,
  products,
  aiCapabilities,
  brandBrain,
  onRefreshData,
  onGenerateForProduct,
  generating,
}: PrizmaBrandHubProps) {
  const [tab, setTab] = useState<BrandSubTab>("connections");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#FFF1ED] border border-[#DEC0B8]/50 w-fit">
        {(
          [
            { id: "connections", label: "Kanal API & Doğruluk Kartları", Icon: SlidersHorizontal },
            { id: "templates", label: "16 Görsel Şablon Stüdyosu", Icon: LayoutTemplate },
            { id: "constitution", label: "Marka Anayasası & AI Beyni", Icon: Cpu },
            { id: "campaign-kit", label: "Toplu Ürün Kampanya Seti", Icon: Megaphone },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                active ? "bg-white text-[#241916] shadow-xs" : "text-[#57423C] hover:text-[#241916]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-[#973311]" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {tab === "connections" && (
        <PrizmaBrandSettingsPage
          settings={settings}
          onChangeSettings={onChangeSettings}
          onSaveSettings={onSaveSettings}
          saving={saving}
          packs={packs}
        />
      )}

      {tab === "templates" && <SocialVisualTemplatesStudio pack={activePack} />}

      {tab === "constitution" && (
        <PrizmaAiHubTab
          aiCapabilities={aiCapabilities}
          brandBrain={brandBrain}
          brandVoice={settings?.brandVoice}
          onRefreshData={onRefreshData}
        />
      )}

      {tab === "campaign-kit" && (
        <PrizmaCampaignKitTab
          products={products}
          packs={packs}
          onGenerateForProduct={onGenerateForProduct}
          generating={generating}
        />
      )}
    </div>
  );
}
