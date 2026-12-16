import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { requireAdmin } from "@/lib/auth-helpers";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const DATA_PATH = path.join(process.cwd(), "src", "data", "scan-results.json");

function formatIstanbulNow(): string {
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      timeZone: "Europe/Istanbul",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toLocaleString("tr-TR");
  }
}

async function probeStorefrontPage(originUrl: string): Promise<{
  ok: boolean;
  ttfbMs: number;
  totalMs: number;
  htmlBytes: number;
  clsRisk: number;
}> {
  const start = performance.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(originUrl, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
      headers: { "User-Agent": "PekefePerfProbe/1.0" },
    });
    const ttfbMs = performance.now() - start;
    const html = await res.text();
    const totalMs = performance.now() - start;
    clearTimeout(timer);

    // Estimate visual stability risk from <img> tags without explicit dimensions
    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    let unsizedImages = 0;
    for (const tag of imgTags) {
      const hasDims =
        /\bwidth\s*=/i.test(tag) ||
        /\bheight\s*=/i.test(tag) ||
        /\baspect-/i.test(tag) ||
        /\bobject-/i.test(tag);
      if (!hasDims) unsizedImages += 1;
    }
    const unsizedRatio = imgTags.length > 0 ? unsizedImages / imgTags.length : 0;
    const clsRisk = Number(Math.min(0.25, unsizedRatio * 0.12).toFixed(2));

    return {
      ok: res.ok,
      ttfbMs: Math.round(ttfbMs),
      totalMs: Math.round(totalMs),
      htmlBytes: Buffer.byteLength(html, "utf8"),
      clsRisk,
    };
  } catch {
    return {
      ok: false,
      ttfbMs: Math.round(performance.now() - start),
      totalMs: Math.round(performance.now() - start),
      htmlBytes: 0,
      clsRisk: 0.05,
    };
  }
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    if (fs.existsSync(DATA_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
      return NextResponse.json({ success: true, results: parsed });
    }
  } catch {
    // fallback below
  }

  return NextResponse.json({
    success: true,
    results: {
      speedScore: 0,
      loadTime: "Ölçülmedi",
      interactivity: "Ölçülmedi",
      visualStability: "0.00",
      serverResponse: "Ölçülmedi",
      lastScanDate: "Henüz taranmadı",
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    let clientLoadMs: number | null = null;
    try {
      const body = await req.json();
      if (typeof body?.clientLoadMs === "number" && body.clientLoadMs > 0 && body.clientLoadMs < 60000) {
        clientLoadMs = Math.round(body.clientLoadMs);
      }
    } catch {
      // Optional JSON body
    }

    // 1. Measure real Prisma MySQL query latency
    const dbStart = performance.now();
    let dbOk = true;
    try {
      await prisma.product.count({ where: { isDeleted: false } });
    } catch {
      dbOk = false;
    }
    const dbMs = Math.round(performance.now() - dbStart);

    // 2. Measure real SSR response on local server origin (avoid loopback DNS block)
    const port = process.env.PORT || "3000";
    const localOrigin = `http://127.0.0.1:${port}`;
    const publicOrigin =
      req.nextUrl?.origin && !req.nextUrl.origin.includes("localhost")
        ? req.nextUrl.origin
        : "https://www.pekefe.com";

    let homeProbe = await probeStorefrontPage(`${localOrigin}/`);
    if (!homeProbe.ok) {
      homeProbe = await probeStorefrontPage(`${publicOrigin}/`);
    }

    const effectiveServerMs = homeProbe.ttfbMs > 0 ? homeProbe.ttfbMs : dbMs;
    const effectiveLoadMs = clientLoadMs ?? Math.max(homeProbe.totalMs, effectiveServerMs + dbMs);
    const effectiveCls = homeProbe.clsRisk;

    // Deterministic Lighthouse-style score calculation from real timings
    let score = 100;
    if (!homeProbe.ok) score -= 25;
    if (!dbOk) score -= 20;
    if (effectiveLoadMs > 1200) score -= Math.min(28, Math.round((effectiveLoadMs - 1200) / 140));
    if (effectiveServerMs > 300) score -= Math.min(18, Math.round((effectiveServerMs - 300) / 90));
    if (dbMs > 120) score -= Math.min(14, Math.round((dbMs - 120) / 60));
    if (effectiveCls > 0.05) score -= Math.min(10, Math.round((effectiveCls - 0.05) * 80));

    const speedScore = Math.max(15, Math.min(100, score));

    const newResults = {
      speedScore,
      loadTime: `${(effectiveLoadMs / 1000).toFixed(2)}s`,
      interactivity: `${Math.max(5, dbMs)}ms`,
      visualStability: effectiveCls.toFixed(2),
      serverResponse: `${(effectiveServerMs / 1000).toFixed(2)}s`,
      lastScanDate: formatIstanbulNow(),
      source: "live-probe",
    };

    const dir = path.dirname(DATA_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(newResults, null, 2), "utf8");

    return NextResponse.json({ success: true, results: newResults });
  } catch (error: any) {
    console.error("Error running real site scan:", error);
    return NextResponse.json({ error: error?.message || "Site taraması başarısız." }, { status: 500 });
  }
}
