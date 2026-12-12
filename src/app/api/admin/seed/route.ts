import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";

export async function POST() {
  const { error } = await requireAdmin();
  if (error) return error;
  return NextResponse.json(
    {
      error:
        "Eski şablon seed uç noktası PEKEFE canlı katalog güvenliği için devre dışı bırakılmıştır.",
    },
    { status: 410 }
  );
}

export async function GET() {
  return POST();
}
