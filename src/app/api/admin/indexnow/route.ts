import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import {
  isIndexNowConfigured,
  readIndexNowLogs,
  submitIndexNowUrls,
} from "@/lib/indexnow";
import sitemap from "@/app/sitemap";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const logs = readIndexNowLogs();
  return NextResponse.json({
    configured: isIndexNowConfigured(),
    bingVerificationConfigured: Boolean(process.env.BING_SITE_VERIFICATION),
    keyLocation: "https://www.pekefe.com/indexnow-key.txt",
    logs: logs.slice(0, 50),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const mode = String(body?.mode || "single");

    if (mode === "sitemap") {
      const entries = await sitemap();
      const urls = Array.isArray(entries)
        ? entries.map((e: any) => String(e?.url || "")).filter(Boolean)
        : [];
      const result = await submitIndexNowUrls(urls, "manual_sitemap_batch", {
        bypassDebounce: true,
      });
      return NextResponse.json(result, { status: result.ok ? 200 : 400 });
    }

    const rawUrls = Array.isArray(body?.urls)
      ? body.urls
      : body?.url
      ? [String(body.url)]
      : [];

    if (rawUrls.length === 0) {
      return NextResponse.json(
        { ok: false, message: "En az bir URL girilmelidir." },
        { status: 400 }
      );
    }

    const result = await submitIndexNowUrls(rawUrls, "manual_single", {
      bypassDebounce: true,
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, message: err?.message || "IndexNow gönderim hatası" },
      { status: 500 }
    );
  }
}
