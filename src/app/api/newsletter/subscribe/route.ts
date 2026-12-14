import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withRateLimit, maskPII } from '@/lib/rate-limit';
import { emailNotificationService } from '@/lib/email-notification-service';
import { validateEmailDomain } from '@/lib/email-domain-validator';
import { prisma } from '@/lib/prisma';

const subscribeSchema = z.object({
  email: z.string().email("Geçerli bir e-posta adresi giriniz."),
});

export async function POST(request: Request) {
  try {
    const rateLimitResult = await withRateLimit(request, 'newsletter', 5, 60000);
    if (rateLimitResult) return rateLimitResult;

    const body = await request.json();
    const validation = subscribeSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({
        error: validation.error.issues[0].message
      }, { status: 400 });
    }

    const domainCheck = await validateEmailDomain(validation.data.email);
    if (!domainCheck.valid) {
      return NextResponse.json(
        {
          error: domainCheck.error || "Geçerli bir e-posta alan adı giriniz.",
          suggestedEmail: domainCheck.suggestedEmail,
        },
        { status: 400 }
      );
    }

    const email = domainCheck.normalizedEmail;
    const maskedEmail = maskPII(email);
    console.log(`[NEWSLETTER] New subscription request for: ${maskedEmail}`);

    // Veritabanına kaydet (Yönetici panelinden erişim için)
    try {
      const existing = await prisma.feedback.findFirst({
        where: { email, message: "Bülten Aboneliği" }
      });
      if (!existing) {
        await prisma.feedback.create({
          data: {
            name: email.split('@')[0] || "Bülten Abonesi",
            email,
            rating: 5,
            message: "Bülten Aboneliği",
            status: "ACTIVE"
          }
        });
      }
    } catch (dbErr) {
      console.error("[NEWSLETTER] DB save error:", dbErr);
    }

    // Hoş geldin e-postası gönder
    try {
      const envUrl = process.env.NEXTAUTH_URL_INTERNAL || process.env.NEXTAUTH_URL || "https://www.pekefe.com";
      const hostUrl = envUrl.includes("localhost") ? "https://www.pekefe.com" : envUrl;
      await emailNotificationService.queueEmail(
        email,
        "newsletter_welcome",
        {
          email,
          brandName: "PEKEFE İspir Yöresel Ürünler",
          siteUrl: hostUrl
        }
      );
    } catch (mailError) {
      console.error("[NEWSLETTER] Mail queueing non-fatal error:", mailError);
    }

    return NextResponse.json({
      success: true,
      message: "Bülten aboneliğiniz başarıyla tamamlandı. Teşekkür ederiz!",
      email: maskedEmail
    });

  } catch (error) {
    console.error("[NEWSLETTER_ERROR]", error);
    return NextResponse.json({
      error: "Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyiniz."
    }, { status: 500 });
  }
}
