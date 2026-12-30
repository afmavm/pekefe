import { prisma, withTimeout } from "@/lib/prisma";
import { DEFAULT_SHOWCASE_SCENES, type ShowcaseScene } from "@/lib/showcase-scenes";

let SHOWCASE_COLUMN_ENSURED = false;

export async function ensureShowcaseColumnExists() {
  if (SHOWCASE_COLUMN_ENSURED) return;
  try {
    await withTimeout(
      prisma.$executeRawUnsafe(
        "ALTER TABLE CMSData ADD COLUMN showcaseScenes LONGTEXT NULL"
      ),
      1500,
      null as any
    );
  } catch {
    // Column already exists or DB temporarily unavailable — safe to ignore
  }
  SHOWCASE_COLUMN_ENSURED = true;
}

function normalizeScenes(raw: any): ShowcaseScene[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_SHOWCASE_SCENES;
  }
  return raw
    .filter((item) => item && typeof item === "object" && (item.titleTop || item.wordmark))
    .map((item, idx) => ({
      ...item,
      id: item.id || `scene-${item.key || idx + 1}`,
      num: String(idx + 1).padStart(2, "0"),
      key: String(item.key || `scene-${idx + 1}`),
      wordmark: String(item.wordmark || "PEKEFE").toUpperCase(),
      chips: Array.isArray(item.chips) ? item.chips : [],
      harvestStages: Array.isArray(item.harvestStages) && item.harvestStages.length > 0
        ? item.harvestStages
        : [
            {
              id: 0,
              code: "01 · Menşei",
              shortTab: "01 · Menşei",
              title: item.storyImgCaption || `${item.titleTop || ""} ${item.titleBottom || ""}`.trim(),
              detail: item.desc || "",
            },
          ],
      fallbackSpecs: Array.isArray(item.fallbackSpecs) && item.fallbackSpecs.length > 0
        ? item.fallbackSpecs
        : [
            { label: "Menşei", value: "İspir / Erzurum" },
            { label: "Üretim", value: "Geleneksel & Doğal" },
          ],
      matchKeywords: Array.isArray(item.matchKeywords) ? item.matchKeywords : [],
      storyMedia: Array.isArray(item.storyMedia)
        ? item.storyMedia
        : item.storyImgSrc
        ? [
            {
              id: `media-${idx}-1`,
              type: "image" as const,
              url: item.storyImgSrc,
              caption: item.storyImgCaption || "",
            },
          ]
        : [],
      floatingProps: Array.isArray(item.floatingProps) ? item.floatingProps : undefined,
      active: item.active !== false,
    }));
}

export async function getShowcaseScenesServer(options?: { includeInactive?: boolean }): Promise<ShowcaseScene[]> {
  try {
    await ensureShowcaseColumnExists();
    const rows: any = await withTimeout(
      prisma.$queryRawUnsafe(
        `SELECT showcaseScenes FROM CMSData WHERE id = 'singleton' LIMIT 1`
      ),
      1500,
      null as any
    );
    const rawStr = Array.isArray(rows) && rows[0] ? rows[0].showcaseScenes : null;
    if (typeof rawStr === "string" && rawStr.trim().startsWith("[")) {
      const parsed = JSON.parse(rawStr);
      const normalized = normalizeScenes(parsed);
      if (normalized.length > 0) {
        return options?.includeInactive ? normalized : normalized.filter((s) => s.active !== false);
      }
    }
  } catch (err) {
    console.warn("[SHOWCASE SCENES LOAD FALLBACK]:", err);
  }

  return options?.includeInactive
    ? DEFAULT_SHOWCASE_SCENES
    : DEFAULT_SHOWCASE_SCENES.filter((s) => s.active !== false);
}

export async function saveShowcaseScenesServer(scenes: ShowcaseScene[]): Promise<ShowcaseScene[]> {
  await ensureShowcaseColumnExists();
  const normalized = normalizeScenes(scenes);
  const payloadJson = JSON.stringify(normalized);

  await prisma.$executeRawUnsafe(
    `UPDATE CMSData SET showcaseScenes = ? WHERE id = 'singleton'`,
    payloadJson
  );

  return normalized;
}
