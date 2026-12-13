import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-helpers';
import { emailNotificationService } from '@/lib/email-notification-service';

function parseSafeLimits(body: any) {
  const rawCredit = body.creditLimit !== undefined ? Number(body.creditLimit) : 0;
  const rawRisk =
    body.riskLimit !== undefined && body.riskLimit !== ''
      ? Number(body.riskLimit)
      : Math.round(rawCredit * 1.2);
  const rawVade = body.vadeGun !== undefined ? Number(body.vadeGun) : 0;

  if (
    !Number.isFinite(rawCredit) ||
    !Number.isFinite(rawRisk) ||
    !Number.isFinite(rawVade) ||
    rawCredit < 0 ||
    rawRisk < 0 ||
    rawVade < 0
  ) {
    return { ok: false as const, error: 'Kredi limiti, maksimum risk ve vade gün sayısı sıfırdan küçük olamaz.' };
  }

  return {
    ok: true as const,
    creditLimit: rawCredit,
    riskLimit: rawRisk,
    vadeGun: Math.floor(rawVade),
  };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  const { id } = await params;
  try {
    const body = await request.json().catch(() => ({}));
    const { status, dealerGroup, priceGroup } = body;

    if (status === 'ONAYLANDI' || status === 'UPDATE_LIMITS') {
      const limits = parseSafeLimits(body);
      if (!limits.ok) {
        return NextResponse.json({ error: limits.error }, { status: 400 });
      }

      const user = await prisma.user.findUnique({
        where: { id },
        include: {
          addresses: {
            orderBy: [{ isDefault: 'desc' }, { id: 'desc' }],
            take: 1,
          },
        },
      });
      if (!user) {
        return NextResponse.json({ error: 'Başvuru kaydı bulunamadı.' }, { status: 404 });
      }

      await prisma.user.update({
        where: { id },
        data: {
          isApproved: true,
          role: 'DEALER',
          customer_type: 'b2b',
          credit_limit: limits.creditLimit,
        },
      });

      const defaultAddr = user.addresses?.[0];
      const derivedCompany = user.company_name || user.name || 'Yeni Bayi';
      const derivedAddress = defaultAddr
        ? [defaultAddr.fullAddress, defaultAddr.district, defaultAddr.city]
            .filter((x) => x && x !== 'Belirtilmedi')
            .join(' · ')
        : undefined;

      if (user.email) {
        const existingAccount = await prisma.currentAccount.findFirst({
          where: { email: user.email },
        });

        if (!existingAccount) {
          await prisma.currentAccount.create({
            data: {
              name: derivedCompany,
              type: 'MUSTERI',
              cariTipi: 'CORPORATE',
              yetkiliKisi: user.name || undefined,
              taxId: user.tax_id || undefined,
              phone: defaultAddr?.phone || undefined,
              address: derivedAddress || undefined,
              email: user.email,
              balance: 0,
              dealerGroup: dealerGroup || 'Standart',
              priceGroup: priceGroup || 'Liste',
              creditLimit: limits.creditLimit,
              riskLimit: limits.riskLimit,
              vadeGun: limits.vadeGun,
              isActive: true,
            },
          });
        } else {
          await prisma.currentAccount.update({
            where: { id: existingAccount.id },
            data: {
              name:
                existingAccount.name && existingAccount.name !== 'Bilinmeyen Firma'
                  ? existingAccount.name
                  : derivedCompany,
              yetkiliKisi: existingAccount.yetkiliKisi || user.name || undefined,
              taxId: existingAccount.taxId || user.tax_id || undefined,
              phone: existingAccount.phone || defaultAddr?.phone || undefined,
              address: existingAccount.address || derivedAddress || undefined,
              dealerGroup: dealerGroup || existingAccount.dealerGroup || 'Standart',
              priceGroup: priceGroup || existingAccount.priceGroup || 'Liste',
              creditLimit: limits.creditLimit,
              riskLimit: limits.riskLimit,
              vadeGun: limits.vadeGun,
              isActive: true,
            },
          });
        }

        if (status === 'ONAYLANDI') {
          try {
            await emailNotificationService.queueEmail(user.email, 'dealer_approved', {
              kullanici_adi: user.name || user.email,
              bayi_grubu: dealerGroup || 'Standart',
              fiyat_grubu: priceGroup || 'Liste',
              kredi_limiti: limits.creditLimit.toLocaleString('tr-TR'),
            });
          } catch (mailErr) {
            console.error('Failed to queue dealer approved email:', mailErr);
          }
        }
      }

      return NextResponse.json({
        success: true,
        message:
          status === 'UPDATE_LIMITS'
            ? `"${derivedCompany}" cari limit ve grup ayarları güncellendi.`
            : `"${derivedCompany}" onaylandı ve bayi olarak aktifleştirildi.`,
      });
    }

    if (status === 'REDDEDILDI') {
      const user = await prisma.user.update({
        where: { id },
        data: { role: 'DEALER_REJECTED', isApproved: false },
      });
      if (user.email) {
        await prisma.currentAccount.updateMany({
          where: { email: user.email },
          data: { isActive: false },
        });
        try {
          await emailNotificationService.queueEmail(user.email, 'dealer_rejected', {
            kullanici_adi: user.name || user.email,
          });
        } catch (mailErr) {
          console.error('Failed to queue dealer rejected email:', mailErr);
        }
      }

      return NextResponse.json({ success: true, message: 'Başvuru reddedildi.' });
    }

    if (status === 'INCELENIYOR') {
      await prisma.user.update({
        where: { id },
        data: { role: 'DEALER_REVIEW', isApproved: false },
      });
      return NextResponse.json({ success: true, message: 'Başvuru inceleme durumuna alındı.' });
    }

    if (status === 'BEKLEMEDE') {
      await prisma.user.update({
        where: { id },
        data: { role: 'DEALER', isApproved: false },
      });
      return NextResponse.json({ success: true, message: 'Başvuru bekleme durumuna alındı.' });
    }

    if (status === 'DELETE') {
      const user = await prisma.user.findUnique({ where: { id } });
      if (user?.email) {
        await prisma.currentAccount.deleteMany({ where: { email: user.email } });
      }
      await prisma.address.deleteMany({ where: { userId: id } });
      await prisma.user.delete({ where: { id } });
      return NextResponse.json({ success: true, message: 'Kayıt veritabanından tamamen silindi.' });
    }

    return NextResponse.json({ error: 'Geçersiz işlem.' }, { status: 400 });
  } catch (error: any) {
    console.error('Error updating application:', error);
    return NextResponse.json({ error: 'İşlem sırasında bir hata oluştu.' }, { status: 500 });
  }
}
