export type PrizmaPageId =
  | "studio"
  | "autopilot"
  | "brand";

export type PublishTarget =
  | "instagramPost"
  | "instagramCarousel"
  | "instagramStory"
  | "facebookPost"
  | "whatsapp"
  | "youtube"
  | "googleBusiness"
  | "all";

export const PRIZMA_NAV_ITEMS: Array<{
  id: PrizmaPageId;
  label: string;
  mobileLabel: string;
}> = [
  { id: "studio", label: "Komuta Merkezi", mobileLabel: "Stüdyo" },
  { id: "autopilot", label: "Takvim & Otopilot", mobileLabel: "Otopilot" },
  { id: "brand", label: "Marka Beyni & Kanallar", mobileLabel: "Marka & API" },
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
