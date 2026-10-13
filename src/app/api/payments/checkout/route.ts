import { NextResponse } from "next/server";
import { readOrder, siteOrigin } from "@/lib/payments";
import { getPaymentProvider } from "@/lib/payments/providers";

// POST /api/payments/checkout { token } - starts paying the 50% advance.
// Returns how the browser should go to the gateway (redirect or form POST).
export async function POST(request: Request) {
  let token: string | undefined;
  try {
    token = (await request.json()).token;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const order = readOrder(token);
  if (!order) {
    return NextResponse.json(
      { error: "This payment link has expired. Please contact us to pay your advance." },
      { status: 400 },
    );
  }

  const provider = getPaymentProvider();
  if (!provider) {
    console.error("Unknown PAYMENT_PROVIDER", process.env.PAYMENT_PROVIDER);
    return NextResponse.json({ error: "Online payment is not available right now. Please pay by bank transfer." }, { status: 503 });
  }

  const origin = siteOrigin(request);
  try {
    const action = await provider.createCheckout(order, {
      returnUrl: `${origin}/payment/result`,
      cancelUrl: `${origin}/payment/result?status=cancelled`,
      notifyUrl: `${origin}/api/payments/notify/${provider.name}`,
    });
    return NextResponse.json({ action });
  } catch (error) {
    console.error("Creating checkout failed", error);
    return NextResponse.json({ error: "Couldn't start the payment. Please try again." }, { status: 502 });
  }
}
