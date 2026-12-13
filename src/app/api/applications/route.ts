import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth-helpers';

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.authorized) return auth.response;

  try {
    const applications = await prisma.user.findMany({
      where: {
        isDeleted: false,
        role: { in: ['DEALER', 'DEALER_REVIEW', 'DEALER_REJECTED'] },
      },
      include: {
        addresses: {
          orderBy: [{ isDefault: 'desc' }, { id: 'desc' }],
          take: 1,
        },
      },
      orderBy: { id: 'desc' },
    });

    const emails = applications
      .map((u) => (u.email || '').trim().toLowerCase())
      .filter(Boolean);

    const accounts =
      emails.length > 0
        ? await prisma.currentAccount
            .findMany({
              where: { email: { in: emails } },
            })
            .catch(() => [])
        : [];

    const accountByEmail = new Map(
      accounts
        .filter((a) => Boolean(a.email))
        .map((a) => [String(a.email).trim().toLowerCase(), a])
    );

    const formattedApps = applications.map((user) => {
      const normalizedEmail = String(user.email || '').trim().toLowerCase();
      const account = normalizedEmail ? accountByEmail.get(normalizedEmail) : undefined;
      const addr = user.addresses?.[0];

      let status = 'BEKLEMEDE';
      if (user.role === 'DEALER_REJECTED') {
        status = 'REDDEDILDI';
      } else if (user.role === 'DEALER_REVIEW') {
        status = 'INCELENIYOR';
      } else if (user.role === 'DEALER' && user.isApproved) {
        status = 'ONAYLANDI';
      }

      const cleanAddress =
        account?.address && account.address !== 'Belirtilmedi'
          ? account.address
          : addr
            ? [addr.fullAddress, addr.district, addr.city]
                .filter((x) => x && x !== 'Belirtilmedi')
                .join(' · ')
            : '';

      const rawPhone =
        (account?.phone && account.phone !== 'Belirtilmedi' ? account.phone : '') ||
        (addr?.phone && addr.phone !== 'Belirtilmedi' ? addr.phone : '');

      const rawTax =
        (account?.taxId && account.taxId !== 'Belirtilmedi' ? account.taxId : '') ||
        (user.tax_id && user.tax_id !== 'Belirtilmedi' ? user.tax_id : '');

      return {
        id: user.id,
        companyName: account?.name || user.company_name || user.name || 'Firma Adı Belirtilmedi',
        contactName: user.name || 'Yetkili Belirtilmedi',
        email: user.email || '',
        phone: rawPhone,
        city: cleanAddress,
        taxNumber: rawTax,
        taxOffice: user.tax_office || '',
        message: account?.taxOffice || '',
        status,
        createdAt: account?.createdAt ? account.createdAt.toISOString() : null,
        hasCurrentAccount: Boolean(account),
        dealerGroup: account?.dealerGroup || 'Standart',
        priceGroup: account?.priceGroup || 'Liste',
        creditLimit: Number(account?.creditLimit ?? user.credit_limit ?? 0),
        riskLimit: Number(account?.riskLimit ?? 0),
        vadeGun: Number(account?.vadeGun ?? 0),
      };
    });

    return NextResponse.json(formattedApps);
  } catch (error) {
    console.error('Error fetching applications:', error);
    return NextResponse.json(
      { error: 'Bayi başvuruları veritabanından alınamadı.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const company = String(body.company || '').trim();
    const tax = String(body.tax || '').trim();
    const contact = String(body.contact || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const notes = String(body.notes || '').trim();
    const sector = String(body.sector || '').trim();

    if (!email || !email.includes('@') || !company || !contact) {
      return NextResponse.json(
        { error: 'Geçerli E-posta, Şirket ve Yetkili Adı zorunludur.' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      if (existingUser.role === 'DEALER_REJECTED') {
        await prisma.$transaction(async (tx) => {
          await tx.address.deleteMany({ where: { userId: existingUser.id } });
          await tx.currentAccount.deleteMany({ where: { email } });
          await tx.user.delete({ where: { id: existingUser.id } });
        });
      } else {
        return NextResponse.json(
          { error: 'Bu e-posta adresiyle daha önce kayıt yapılmış.' },
          { status: 400 }
        );
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: contact,
          email,
          role: 'DEALER',
          customer_type: 'b2b',
          isApproved: false,
          company_name: company,
          tax_id: tax || null,
        },
      });

      await tx.currentAccount.create({
        data: {
          name: company,
          type: 'MUSTERI',
          cariTipi: 'CORPORATE',
          yetkiliKisi: contact,
          taxId: tax || null,
          phone: phone || null,
          email,
          address: '',
          balance: 0,
          dealerGroup: 'Standart',
          priceGroup: 'Liste',
          taxOffice: notes
            ? `${notes}${sector ? ` (Sektör: ${sector})` : ''}`
            : sector
              ? `Sektör: ${sector}`
              : null,
        },
      });

      return user;
    });

    try {
      await prisma.adminNotification.create({
        data: {
          title: `Yeni Kurumsal Bayi Başvurusu: ${company}`,
          message: `${contact} (${email}) tarafından B2B portalından ön başvuru yapıldı. Not: ${notes || 'Yok'}`,
          type: 'APPLICATION',
          isRead: false,
        },
      });
    } catch (notifErr) {
      console.error('Failed to create admin notification for application:', notifErr);
    }

    return NextResponse.json({ success: true, userId: result.id });
  } catch (error) {
    console.error('B2B Application Submission Error:', error);
    return NextResponse.json({ error: 'Başvuru sırasında bir hata oluştu.' }, { status: 500 });
  }
}
