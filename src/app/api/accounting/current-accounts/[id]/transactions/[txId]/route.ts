import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { computeAccountLedger } from "@/modules/accounting/server/cariLedger";

export const dynamic = "force-dynamic";

async function recalcAndPersistAccountBalance(accountId: string) {
  const account = await prisma.currentAccount.findUnique({
    where: { id: accountId },
    select: { id: true, openingBalance: true },
  });
  if (!account) return 0;

  const [txs, orders, invoices] = await Promise.all([
    prisma.transaction.findMany({
      where: { currentAccountId: accountId },
      select: { id: true, type: true, amount: true, description: true, date: true },
    }),
    prisma.order.findMany({
      where: { currentAccountId: accountId, isDeleted: false },
      select: { id: true, total: true, status: true, date: true },
    }),
    prisma.invoice.findMany({
      where: { currentAccountId: accountId, isDeleted: false },
      select: {
        id: true,
        orderId: true,
        type: true,
        status: true,
        totalAmount: true,
        notes: true,
        externalLink: true,
        items: true,
        date: true,
      },
    }),
  ]);

  const { netBalance } = computeAccountLedger({
    openingBalance: account.openingBalance,
    transactions: txs,
    invoices,
    orders,
    deduplicateCrossSources: true,
  });

  await prisma.currentAccount.update({
    where: { id: accountId },
    data: { balance: netBalance },
  });

  return netBalance;
}

async function ensureAdminSession() {
  const session = await getServerSession(authOptions);
  const role = String((session?.user as any)?.role || "").toUpperCase();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN", "MUHASEBE", "ACCOUNTANT", "MANAGER"].includes(role)) {
    return null;
  }
  return session;
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; txId: string }> }
) {
  try {
    const session = await ensureAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
    }

    const { id: accountId, txId } = await params;
    const body = await request.json();

    const existing = await prisma.transaction.findFirst({
      where: { id: txId, currentAccountId: accountId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Hareket kaydı bulunamadı." },
        { status: 404 }
      );
    }

    const amount = Math.abs(Number(body.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Geçerli ve sıfırdan büyük bir tutar girin." },
        { status: 400 }
      );
    }

    const nextType = String(body.type || existing.type || "TAHSILAT").trim();
    const nextDescription = String(
      body.description !== undefined ? body.description : existing.description
    ).trim();
    const nextPaymentMethod =
      body.paymentMethod !== undefined
        ? String(body.paymentMethod || "").trim() || null
        : existing.paymentMethod;

    let nextDate = existing.date;
    if (body.date) {
      const parsed = new Date(body.date);
      if (!isNaN(parsed.getTime())) nextDate = parsed;
    }

    const updated = await prisma.transaction.update({
      where: { id: txId },
      data: {
        type: nextType,
        amount,
        description: nextDescription || nextType,
        paymentMethod: nextPaymentMethod,
        date: nextDate,
      },
    });

    const newBalance = await recalcAndPersistAccountBalance(accountId);

    return NextResponse.json({
      success: true,
      transaction: updated,
      newBalance,
    });
  } catch (error: any) {
    console.error("[TX UPDATE ERROR]", error);
    return NextResponse.json(
      { error: error?.message || "Hareket güncellenemedi." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; txId: string }> }
) {
  try {
    const session = await ensureAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
    }

    const { id: accountId, txId } = await params;

    const existing = await prisma.transaction.findFirst({
      where: { id: txId, currentAccountId: accountId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Hareket kaydı bulunamadı." },
        { status: 404 }
      );
    }

    await prisma.transaction.delete({
      where: { id: txId },
    });

    const newBalance = await recalcAndPersistAccountBalance(accountId);

    return NextResponse.json({
      success: true,
      deletedId: txId,
      newBalance,
    });
  } catch (error: any) {
    console.error("[TX DELETE ERROR]", error);
    return NextResponse.json(
      { error: error?.message || "Hareket silinemedi." },
      { status: 500 }
    );
  }
}
