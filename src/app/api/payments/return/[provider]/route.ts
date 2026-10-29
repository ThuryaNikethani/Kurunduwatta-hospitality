import { NextResponse } from "next/server";
import { paymentOfferForBooking, recordSuccessfulPayment, signResult, siteOrigin } from "@/lib/payments";
import { getPaymentProvider } from "@/lib/payments/providers";
import { getBooking } from "@/lib/reservations";

type Props = { params: Promise<{ provider: string }> };

// POST /api/payments/return/{provider} - for gateways (WebXPay) that send the guest's
// browser back with the signed result instead of notifying the server. The adapter
// checks the signature, then the guest is shown /payment/result.
export async function POST(request: Request, { params }: Props) {
  const origin = siteOrigin(request);
  const provider = getPaymentProvider((await params).provider);
  if (!provider?.verifyReturn) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const result = await provider.verifyReturn(request).catch((error) => {
    console.error("Reading the payment result failed", error);
    return null;
  });
  const booking = result?.order ? await getBooking(result.order.reference).catch(() => null) : null;
  if (!result?.order || !booking) return NextResponse.redirect(`${origin}/payment/result`, 303);

  const { order, status } = result;
  // The guest may reload this page: record the payment only once.
  if (status === "paid" && booking.paymentStatus !== "paid") {
    await recordSuccessfulPayment(order, provider.label, result.reference).catch((error) =>
      console.error("Payment emails failed", error),
    );
  }

  const signed = signResult({
    reference: order.reference,
    status,
    amountCents: order.amountCents,
    currency: order.currency,
    retry: status === "paid" ? undefined : paymentOfferForBooking(booking, order.stayName).token,
    receipt:
      status === "paid"
        ? { order, transactionId: result.reference, gateway: provider.label, paidAt: new Date().toISOString(), test: false }
        : undefined,
  });
  return NextResponse.redirect(`${origin}/payment/result?r=${encodeURIComponent(signed)}`, 303);
}
