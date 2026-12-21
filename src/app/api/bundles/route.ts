import { NextResponse } from "next/server";
import { prisma, withTimeout } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";
import { jsonNoCache } from "@/lib/noCacheResponse";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const FALLBACK_PATH = path.join(process.cwd(), "public", "data", "ispir_bundles_fallback.json");
let BUNDLE_COLUMNS_ENSURED = false;

export interface BundleConfigItem {
  id: string;
  eyebrow: string;
  title: string;
  badge: string;
  discountPct: number;
  active: boolean;
  sortOrder: number;
  productIds: string[];
}

interface BundlesPayload {
  active: boolean;
  bundles: BundleConfigItem[];
}

async function ensureBundleColumnsExist() {
  if (BUNDLE_COLUMNS_ENSURED) return;
  const queries = [
    "ALTER TABLE CMSData ADD COLUMN ispirBundlesActive TINYINT(1) NOT NULL DEFAULT 1",
    "ALTER TABLE CMSData ADD COLUMN ispirBundlesConfig LONGTEXT NULL",
  ];
  for (const sql of queries) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch {
      // Column already exists or table differs — safe to ignore
    }
  }
  BUNDLE_COLUMNS_ENSURED = true;
}

function readFallback(): BundlesPayload | null {
  try {
    if (fs.existsSync(FALLBACK_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(FALLBACK_PATH, "utf-8"));
      if (parsed && typeof parsed === "object") {
        return {
          active: parsed.active !== false,
          bundles: Array.isArray(parsed.bundles) ? parsed.bundles : [],
        };
      }
    }
  } catch (err) {
    console.error("[API /bundles] Fallback read error:", err);
  }
  return null;
}

function writeFallback(data: BundlesPayload) {
  try {
    const dir = path.dirname(FALLBACK_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(FALLBACK_PATH, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("[API /bundles] Fallback write error:", err);
  }
}

function sanitizeBundles(raw: any): BundleConfigItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((b) => b && typeof b === "object" && String(b.title || "").trim().length > 0)
    .map((b, idx) => ({
      id: String(b.id || `bundle-${Date.now()}-${idx}`).trim(),
      eyebrow: String(b.eyebrow || "").trim().slice(0, 80),
      title: String(b.title || "").trim().slice(0, 80),
      badge: String(b.badge || "Yöresel Paket").trim().slice(0, 40),
      discountPct: Math.min(60, Math.max(0, Math.round(Number(b.discountPct) || 0))),
      active: b.active !== false,
      sortOrder: Number.isFinite(Number(b.sortOrder)) ? Number(b.sortOrder) : idx,
      productIds: Array.isArray(b.productIds)
        ? Array.from(new Set<string>(b.productIds.map((id: any) => String(id).trim()).filter(Boolean))).slice(0, 4)
        : [],
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function GET() {
  try {
    await ensureBundleColumnsExist();
    const rows = await withTimeout(
      prisma.$queryRawUnsafe<any[]>(
        "SELECT id, ispirBundlesActive, ispirBundlesConfig FROM CMSData WHERE id IN ('singleton', 'default') ORDER BY CASE WHEN id = 'singleton' THEN 0 ELSE 1 END LIMIT 1"
      ),
      3500
    );

    if (Array.isArray(rows) && rows.length > 0) {
      const row = rows[0];
      const active =
        row.ispirBundlesActive === undefined || row.ispirBundlesActive === null
          ? true
          : Boolean(Number(row.ispirBundlesActive));
      let bundles: BundleConfigItem[] = [];
      if (row.ispirBundlesConfig) {
        try {
          bundles = sanitizeBundles(JSON.parse(String(row.ispirBundlesConfig)));
        } catch {
          bundles = [];
        }
      }
      return jsonNoCache({ active, bundles });
    }
  } catch (err) {
    console.error("[API /bundles GET] DB read failed, using fallback:", err);
  }

  const fb = readFallback();
  if (fb) return jsonNoCache(fb);
  return jsonNoCache({ active: true, bundles: [] });
}

export async function PUT(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const active = body?.active !== false;
    const bundles = sanitizeBundles(body?.bundles);

    const payload: BundlesPayload = { active, bundles };
    writeFallback(payload);

    await ensureBundleColumnsExist();
    const existing = await withTimeout(
      prisma.$queryRawUnsafe<any[]>("SELECT id FROM CMSData WHERE id IN ('singleton', 'default') ORDER BY CASE WHEN id = 'singleton' THEN 0 ELSE 1 END LIMIT 1"),
      3500
    );

    const jsonStr = JSON.stringify(bundles);
    const activeInt = active ? 1 : 0;

    if (Array.isArray(existing) && existing.length > 0) {
      const targetId = String(existing[0].id || "singleton");
      await withTimeout(
        prisma.$executeRawUnsafe(
          "UPDATE CMSData SET ispirBundlesActive = ?, ispirBundlesConfig = ? WHERE id = ?",
          activeInt,
          jsonStr,
          targetId
        ),
        4000
      );
    } else {
      await withTimeout(
        prisma.$executeRawUnsafe(
          "INSERT INTO CMSData (id, ispirBundlesActive, ispirBundlesConfig) VALUES ('singleton', ?, ?)",
          activeInt,
          jsonStr
        ),
        4000
      );
    }

    return NextResponse.json({ success: true, active, bundles });
  } catch (err: any) {
    console.error("[API /bundles PUT] Error:", err);
    return NextResponse.json(
      { error: "Paket ayarları kaydedilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
