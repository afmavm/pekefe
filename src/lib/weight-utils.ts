/**
 * Shared weight parsing and variant label normalization helpers for product cards and builders.
 */

export function normalizeWeightLabel(raw: string): { label: string; grams: number } {
  const clean = String(raw || "")
    .replace(/\s*Cam Kavanoz|\s*Vakumlu Paket/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const match = clean.match(/(\d+(?:[.,]\d+)?)\s*(kg|gr|g)\b/i);
  if (!match) return { label: clean, grams: 999999 };

  const num = Number(match[1].replace(",", "."));
  const unit = match[2].toLowerCase();
  const grams = unit === "kg" ? num * 1000 : num;
  const displayUnit = unit === "kg" ? "kg" : "g";

  const anchored = clean.match(/^(\d+(?:[.,]\d+)?)\s*(kg|gr|g)\b/i);
  return {
    label: anchored ? `${anchored[1]} ${displayUnit}` : clean,
    grams,
  };
}

export function parseWeightGrams(raw: string): number {
  return normalizeWeightLabel(raw).grams;
}

export function getNormalizedVariantLabel(variant: any): string {
  if (!variant) return "";
  let attrs = variant.attributes;
  if (typeof attrs === "string") {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = {};
    }
  }
  const raw = String(
    attrs?.size || variant.size || attrs?.weight || variant.weight || attrs?.name || variant.name || ""
  );
  return normalizeWeightLabel(raw).label;
}
