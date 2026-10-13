import { NextResponse } from "next/server";
import { recordSuccessfulPayment } from "@/lib/payments";
import { getPaymentProvider } from "@/lib/payments/providers";

type Props = { params: Promise<{ provider: string }> };

// POST /api/payments/notify/{provider} - server-to-server payment notification
// from the real gateway. The adapter checks the gateway's signature before
// anything is trusted. (The built-in test gateway doesn't use this route.)
export async function POST(request: Request, { params }: Props) {
  const provider = getPaymentProvider((await params).provider);
  if (!provider?.verifyNotification) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const result = await provider.verifyNotification(request);
  if (!result) return NextResponse.json({ error: "Invalid notification." }, { status: 400 });

  if (result.status === "paid" && result.order) {
    await recordSuccessfulPayment(result.order, provider.label, result.reference).catch((error) =>
      console.error("Payment emails failed", error),
    );
  }
  return NextResponse.json({ ok: true });
}
