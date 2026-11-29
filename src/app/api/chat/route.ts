import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { queryGeminiSupport } from "@/modules/ai-assistant/gemini-chat";
import { withRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const rateLimitResponse = await withRateLimit(request, "apiLimit");
  if (rateLimitResponse) return rateLimitResponse;

  try {
    const { message } = await request.json();
    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }
    const cleanMessage = message.trim().slice(0, 800);

    // Kullanıcı oturumunu al
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role || "GUEST";
    const userEmail = session?.user?.email || undefined;

    // Gemini AI destekli Pekefe Destek servisine yönlendir
    const reply = await queryGeminiSupport(cleanMessage, userRole, userEmail);

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
