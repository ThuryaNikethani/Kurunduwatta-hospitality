import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { readOrder, recordSuccessfulPayment, signResult, siteOrigin } from "@/lib/payments";
import { isTestGateway } from "@/lib/payments/providers";
import type { PaymentStatus } from "@/lib/payments/types";

// POST /api/payments/test - the built-in test gateway's "Pay" / "Fail" / "Cancel" buttons.
// Plays the part of the real gateway: records the result, then sends the guest back
// to /payment/result. Disabled when a real gateway is configured.
export async function POST(request: Request) {
  if (!isTestGateway()) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const form = await request.formData();
  const session = String(form.get("session") ?? "");
  const outcome = String(form.get("outcome") ?? "");
  const order = readOrder(session);
  const origin = siteOrigin(request);

  if (!order || !["paid", "failed", "cancelled"].includes(outcome)) {
    return NextResponse.redirect(`${origin}/payment/result`, 303);
  }

  const status = outcome as PaymentStatus;
  let transactionId = "";
  if (status === "paid") {
    transactionId = `TEST-${randomBytes(4).toString("hex").toUpperCase()}`;
    try {
      await recordSuccessfulPayment(order, "test payment gateway", transactionId);
    } catch (error) {
      // The money was "taken", so still show success; the team can be told manually.
      console.error("Payment emails failed", error);
    }
  }

  const result = signResult({
    reference: order.reference,
    kind: order.kind,
    status,
    amountCents: order.amountCents,
    currency: order.currency,
    retry: status === "paid" ? undefined : session,
    receipt:
      status === "paid"
        ? { order, transactionId, gateway: "Test payment gateway", paidAt: new Date().toISOString(), test: true }
        : undefined,
  });
  return NextResponse.redirect(`${origin}/payment/result?r=${encodeURIComponent(result)}`, 303);
}
