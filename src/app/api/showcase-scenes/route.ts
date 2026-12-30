import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { DEFAULT_SHOWCASE_SCENES } from "@/lib/showcase-scenes";
import { getShowcaseScenesServer, saveShowcaseScenesServer } from "@/lib/showcase-scenes-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  const includeInactive = request.nextUrl.searchParams.get("all") === "1";
  const scenes = await getShowcaseScenesServer({ includeInactive });
  return NextResponse.json(
    { scenes, defaultsCount: DEFAULT_SHOWCASE_SCENES.length },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    if (body?.action === "reset") {
      const saved = await saveShowcaseScenesServer(DEFAULT_SHOWCASE_SCENES);
      return NextResponse.json({ success: true, scenes: saved });
    }

    const inputScenes = Array.isArray(body) ? body : body?.scenes;
    if (!Array.isArray(inputScenes) || inputScenes.length === 0) {
      return NextResponse.json(
        { error: "En az bir geçerli vitrin sahnesi gönderilmelidir." },
        { status: 400 }
      );
    }

    const saved = await saveShowcaseScenesServer(inputScenes);
    return NextResponse.json({ success: true, scenes: saved });
  } catch (error: any) {
    console.error("[POST /api/showcase-scenes ERROR]:", error);
    return NextResponse.json(
      { error: error?.message || "Vitrin sahneleri kaydedilemedi." },
      { status: 500 }
    );
  }
}
