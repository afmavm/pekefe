import { NextResponse } from "next/server";
import { getIndexNowKey, isIndexNowConfigured } from "@/lib/indexnow";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isIndexNowConfigured()) {
    return new NextResponse("IndexNow key not configured", { status: 404 });
  }
  return new NextResponse(getIndexNowKey(), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
