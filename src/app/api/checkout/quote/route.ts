import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { resolveCheckoutPricing } from "@/lib/checkout-pricing";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || !Array.isArray(body.cart)) {
      return NextResponse.json({ error: "Geçersiz sepet verisi." }, { status: 400 });
    }

    let sessionEmail = "";
    try {
      const session = await getServerSession(authOptions);
      if (session?.user?.email) {
        sessionEmail = session.user.email;
      }
    } catch {}

    const email =
      body.email && typeof body.email === "string" && body.email.includes("@")
        ? body.email.trim()
        : sessionEmail;

    const quote = await resolveCheckoutPricing({
      cart: body.cart,
      customerEmail: email,
      paymentMethod: body.paymentMethod || "creditCard",
      selectedCarrierName: body.selectedCarrierName || "",
      couponCode: body.couponCode || "",
      strictCoupon: false,
    });

    if (!quote.ok) {
      return NextResponse.json({ error: quote.error, quote }, { status: quote.status });
    }

    return NextResponse.json({
      success: true,
      items: quote.items,
      itemsSubtotal: quote.itemsSubtotal,
      itemDiscountTotal: quote.itemDiscountTotal,
      cartDiscount: quote.cartDiscount,
      cartDiscountApplied: quote.cartDiscountApplied,
      couponDiscount: quote.couponDiscount,
      couponWarning: quote.couponWarning || null,
      isCouponFreeShipping: quote.isCouponFreeShipping,
      bankTransferDiscount: quote.bankTransferDiscount,
      bankTransferDiscountRate: quote.bankTransferDiscountRate,
      codFee: quote.codFee,
      shippingFee: quote.shippingFee,
      carrierBaseFee: quote.carrierBaseFee,
      carrierName: quote.carrierName,
      isFreeShipping: quote.isFreeShipping,
      isReceiverPay: quote.isReceiverPay,
      freeThreshold: quote.freeThreshold,
      totalDesi: quote.totalDesi,
      totalWeightKg: quote.totalWeightKg,
      grandTotal: quote.grandTotal,
      priceAdjustments: quote.priceAdjustments,
      isB2BUser: quote.isB2BUser,
    });
  } catch (err: any) {
    console.error("[CHECKOUT_QUOTE] Error:", err);
    return NextResponse.json(
      { error: "Sepet tutarı hesaplanırken beklenmeyen bir hata oluştu." },
      { status: 500 }
    );
  }
}
