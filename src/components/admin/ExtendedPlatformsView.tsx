"use client";

import { Copy, Info } from "lucide-react";
import { toast } from "sonner";

interface ExtendedPlatformsViewProps {
  pack: any;
}

export default function ExtendedPlatformsView({ pack }: ExtendedPlatformsViewProps) {
  const ext = pack?.extendedPlatforms;

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text || "");
    toast.success(`${label} panoya kopyalandı!`);
  };

  if (!ext) {
    return (
      <div className="bg-[#F2EBDD]/40 border border-[#B69A76]/40 rounded-2xl p-6 text-xs text-[#493326]">
        Bu paket eski sürümle üretilmiş. <strong>TikTok, X (Flood), Threads, Pinterest ve LinkedIn</strong> içeriklerini görmek için bu ürün için tekrar <strong>İçerik Üret</strong> butonuna basın.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3.5 py-2.5">
        <Info className="w-4 h-4 shrink-0 text-amber-700" />
        <span>
          <strong>Şeffaflık Notu:</strong> TikTok, X, Threads, Pinterest ve LinkedIn için doğrudan yayın API&apos;si bağlı değildir; tüm platformlar için özgün metin/senaryo üretilir ve tek tıkla kopyalanarak yayınlanır.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
        {/* TikTok */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="font-black text-[#493326]">TikTok (9:16 Doku / ASMR)</h4>
            <button
              onClick={() => copy(`${ext.tiktok?.caption}\n\n${(ext.tiktok?.hashtags || []).join(" ")}`, "TikTok Metni")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Kopyala
            </button>
          </div>
          <p><strong>0–2sn Kanca:</strong> {ext.tiktok?.hook0_2s}</p>
          <p className="text-slate-600"><strong>ASMR / Çekim Akışı:</strong> {ext.tiktok?.asmrAndVisualFlow}</p>
          <p className="bg-slate-50 p-2.5 rounded-lg whitespace-pre-line">{ext.tiktok?.voiceoverScript}</p>
          <p className="text-[11px] text-[#C58B32] font-semibold">{(ext.tiktok?.hashtags || []).join(" ")}</p>
        </div>

        {/* X (Twitter) + Flood */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="font-black text-[#493326]">X (Twitter) · Tekil &amp; Flood</h4>
            <button
              onClick={() => copy((ext.x?.thread || [ext.x?.singlePost]).join("\n\n"), "X Flood")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Flood Kopyala
            </button>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-lg whitespace-pre-line">{ext.x?.singlePost}</div>
          <div className="space-y-1.5">
            {(ext.x?.thread || []).map((tw: string, idx: number) => (
              <div key={idx} className="border-l-2 border-[#C58B32] pl-2.5 text-slate-700">
                {tw}
              </div>
            ))}
          </div>
        </div>

        {/* Threads */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="font-black text-[#493326]">Threads (Sohbet Odaklı)</h4>
            <button
              onClick={() => copy(`${ext.threads?.postText}\n\n${ext.threads?.conversationPrompt}`, "Threads Gönderisi")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Kopyala
            </button>
          </div>
          <p className="bg-slate-50 p-2.5 rounded-lg whitespace-pre-line">{ext.threads?.postText}</p>
          <p className="text-slate-600 italic">💬 {ext.threads?.conversationPrompt}</p>
        </div>

        {/* Pinterest */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="font-black text-[#493326]">Pinterest (1000×1500 Pin)</h4>
            <button
              onClick={() => copy(`${ext.pinterest?.pinTitle}\n\n${ext.pinterest?.pinDescription}`, "Pinterest Pin")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Kopyala
            </button>
          </div>
          <p className="font-bold text-slate-900">{ext.pinterest?.pinTitle}</p>
          <p className="text-slate-600">{ext.pinterest?.pinDescription}</p>
          <p className="text-[11px] text-slate-500"><strong>Önerilen Pano:</strong> {ext.pinterest?.boardSuggestion}</p>
        </div>

        {/* LinkedIn */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h4 className="font-black text-[#493326]">LinkedIn (Kurumsal Marka &amp; Üretim Hikâyesi)</h4>
            <button
              onClick={() =>
                copy(`${ext.linkedin?.headline}\n\n${ext.linkedin?.postText}\n\n${(ext.linkedin?.hashtags || []).join(" ")}`, "LinkedIn Gönderisi")
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Kopyala
            </button>
          </div>
          <p className="font-bold text-slate-900">{ext.linkedin?.headline}</p>
          <p className="bg-slate-50 p-3 rounded-lg whitespace-pre-line leading-relaxed">{ext.linkedin?.postText}</p>
          <p className="text-[11px] text-[#C58B32] font-semibold">{(ext.linkedin?.hashtags || []).join(" ")}</p>
        </div>
      </div>
    </div>
  );
}
