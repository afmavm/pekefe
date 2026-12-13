export type PrizmaPageId =
  | "studio"
  | "ai-generator"
  | "calendar"
  | "campaign-kit"
  | "brand-settings"
  | "analytics"
  | "ai-hub";

export const PRIZMA_NAV_ITEMS: Array<{
  id: PrizmaPageId;
  label: string;
  mobileLabel: string;
}> = [
  { id: "studio", label: "İçerik Stüdyosu", mobileLabel: "Stüdyo" },
  { id: "ai-generator", label: "Metin & Görsel", mobileLabel: "Üretim" },
  { id: "calendar", label: "İçerik Takvimi", mobileLabel: "Takvim" },
  { id: "campaign-kit", label: "Kampanya Seti", mobileLabel: "Kampanya" },
  { id: "brand-settings", label: "Marka Ayarları", mobileLabel: "Marka" },
  { id: "analytics", label: "Analitik", mobileLabel: "Analitik" },
  { id: "ai-hub", label: "AI & Antigravity", mobileLabel: "AI Hub" },
];

export function stripHtml(raw: string): string {
  return String(raw || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function downloadJson(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
