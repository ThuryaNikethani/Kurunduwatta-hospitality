import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readOrder } from "@/lib/payments";
import { isTestGateway } from "@/lib/payments/providers";
import { site } from "@/lib/site";
import Container from "@/components/ui/Container";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;

// Stand-in for the company's real payment gateway, so the payment flow can be
// tested end to end. No card is charged. Hidden once a real gateway is configured.
export default async function TestGatewayPage({ searchParams }: Props) {
  if (!isTestGateway()) notFound();
  const session = (await searchParams).session;
  const token = Array.isArray(session) ? session[0] : session;
  const order = readOrder(token);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container className="max-w-lg">
        <div className="mb-6 border border-amber-deep/40 bg-amber/15 px-5 py-3 text-sm">
          <strong>Test mode.</strong> This page stands in for the real payment gateway. No card is charged.
        </div>

        <div className="border border-forest/10 bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between border-b border-forest/10 pb-5">
            <p className="font-medium">Secure checkout</p>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">🔒 Test gateway</p>
          </div>

          {!order ? (
            <p className="mt-6 text-muted">This payment session has expired or is invalid. Please go back and start the payment again.</p>
          ) : (
            <>
              <dl className="mt-6 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Merchant</dt>
                  <dd className="text-right">{site.name}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Booking</dt>
                  <dd className="text-right">{order.reference} · {order.stayName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Guest</dt>
                  <dd className="text-right">{order.guestName}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-t border-forest/10 pt-4">
                  <dt className="font-medium">Amount {order.kind === "full" ? "(full payment)" : "(50% advance)"}</dt>
                  <dd className="font-display text-3xl">{usd(order.amountCents)}</dd>
                </div>
              </dl>

              <div className="mt-6 space-y-3 text-sm" aria-hidden>
                <div className="border border-forest/15 px-4 py-3 text-muted">Card number: 4111 1111 1111 1111 (test)</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="border border-forest/15 px-4 py-3 text-muted">Expiry: 12/30</div>
                  <div className="border border-forest/15 px-4 py-3 text-muted">CVV: 123</div>
                </div>
              </div>

              <form method="POST" action="/api/payments/test" className="mt-8 space-y-3">
                <input type="hidden" name="session" value={token} />
                <button
                  type="submit"
                  name="outcome"
                  value="paid"
                  className="w-full rounded-full bg-forest px-6 py-4 text-[0.95rem] font-medium text-cream hover:bg-moss"
                >
                  Pay {usd(order.amountCents)} (test)
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button type="submit" name="outcome" value="failed" className="rounded-full border border-forest/20 px-4 py-3 text-sm font-medium hover:border-forest/50">
                    Simulate failure
                  </button>
                  <button type="submit" name="outcome" value="cancelled" className="rounded-full border border-forest/20 px-4 py-3 text-sm font-medium hover:border-forest/50">
                    Cancel
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </Container>
    </section>
  );
}
