import type { Metadata } from "next";
import { readResult } from "@/lib/payments";
import { site } from "@/lib/site";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import LogoMark from "@/components/ui/LogoMark";
import PayButton from "@/components/payment/PayButton";

export const metadata: Metadata = { title: "Payment", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Where the guest lands after the payment gateway: paid, failed or cancelled.
export default async function PaymentResultPage({ searchParams }: Props) {
  const query = await searchParams;
  const result = readResult(first(query.r));
  const status = result?.status ?? (first(query.status) === "cancelled" ? "cancelled" : null);

  const copy = {
    paid: { eyebrow: "Payment successful", title: "Advance received", intro: "Thank you! Your 50% advance has been paid and your reservation is being confirmed." },
    failed: { eyebrow: "Payment not completed", title: "Payment didn't go through", intro: "No money was taken. You can try again, or pay the advance by bank transfer." },
    cancelled: { eyebrow: "Payment cancelled", title: "Payment cancelled", intro: "No money was taken. Your booking request is still with our team." },
    unknown: { eyebrow: "Payment", title: "We couldn't read this payment", intro: "If you completed a payment, our team will confirm it by email. For help, contact us below." },
  }[status ?? "unknown"];

  return (
    <>
      <PageHero eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} />
      <Container className="max-w-2xl py-20 text-center">
        <LogoMark className="mx-auto h-8" />

        {result && (
          <div className="mt-10 border border-forest/15 bg-mist/50 p-8 text-left">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Booking reference</dt>
                <dd className="font-display text-2xl tracking-wider">{result.reference}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">{result.status === "paid" ? "Advance paid" : "Advance due"}</dt>
                <dd>{usd(result.amountCents)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Status</dt>
                <dd className={result.status === "paid" ? "text-leaf-deep" : "text-amber-deep"}>
                  {result.status === "paid" ? "✓ Paid" : result.status === "failed" ? "Not paid" : "Cancelled"}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {result?.status === "paid" && (
          <p className="mt-8 text-muted">
            We&apos;ve emailed your payment receipt. The remaining balance is settled on arrival.
          </p>
        )}

        {result && result.status !== "paid" && result.retry && (
          <div className="mt-10">
            <PayButton token={result.retry} amountCents={result.amountCents} label={`Try again: pay ${usd(result.amountCents)}`} />
            <p className="mt-4 text-sm text-muted">
              Prefer bank transfer? Contact us and we&apos;ll send the bank details.
            </p>
          </div>
        )}

        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Button href="/" variant="dark">Back to home</Button>
          <Button href={`https://wa.me/${site.whatsapp}`} variant="outline">WhatsApp us</Button>
        </div>
      </Container>
    </>
  );
}
