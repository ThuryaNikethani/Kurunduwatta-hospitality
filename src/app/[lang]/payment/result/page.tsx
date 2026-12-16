import type { Metadata } from "next";
import { readResult } from "@/lib/payments";
import { getBooking } from "@/lib/reservations";
import { site } from "@/lib/site";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import LogoMark from "@/components/ui/LogoMark";
import PayButton from "@/components/payment/PayButton";
import { getSiteI18n } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getSiteI18n()).t("Payment"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Where the guest lands after the payment gateway: paid, failed or cancelled.
export default async function PaymentResultPage({ searchParams }: Props) {
  const query = await searchParams;
  const { t } = await getSiteI18n();
  const token = first(query.r);
  const result = readResult(token);
  const cancelled = first(query.status) === "cancelled";
  // PayHere sends the guest back with just ?order_id=; its server notification marks the booking paid.
  const orderId = !result && !cancelled ? first(query.order_id) : undefined;
  const booking = orderId ? await getBooking(orderId).catch(() => null) : null;
  const status =
    result?.status ?? (cancelled ? "cancelled" : booking ? (booking.paymentStatus === "paid" ? "paid" : "processing") : null);

  const full = result?.kind === "full";
  const copy = {
    paid: full
      ? { eyebrow: t("Payment successful"), title: t("Payment received"), intro: t("Thank you! Your stay is paid. We hope you enjoy your time at Kurunduwatta Villa.") }
      : { eyebrow: t("Payment successful"), title: t("Advance received"), intro: t("Thank you! Your 50% advance has been paid and your reservation is being confirmed.") },
    failed: full
      ? { eyebrow: t("Payment not completed"), title: t("Payment didn't go through"), intro: t("No money was taken. You can try again, or pay at Reception.") }
      : { eyebrow: t("Payment not completed"), title: t("Payment didn't go through"), intro: t("No money was taken. You can try again, or pay the advance by bank transfer.") },
    processing: { eyebrow: t("Payment received"), title: t("Confirming your payment"), intro: t("This usually takes a few seconds. Refresh this page in a moment; we'll also email you once it's confirmed.") },
    cancelled: { eyebrow: t("Payment cancelled"), title: t("Payment cancelled"), intro: t("No money was taken. Your booking request is still with our team.") },
    unknown: { eyebrow: t("Payment"), title: t("We couldn't read this payment"), intro: t("If you completed a payment, our team will confirm it by email. For help, contact us below.") },
  }[status ?? "unknown"];

  return (
    <>
      <PageHero eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} />
      <Container className="max-w-2xl py-20 text-center">
        <LogoMark className="mx-auto h-8" />

        {result && (
          <div className="mt-10 border border-forest/15 bg-mist/50 p-8 text-start">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">{t("Booking reference")}</dt>
                <dd className="font-display text-2xl tracking-wider">{result.reference}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">{t(full ? (result.status === "paid" ? "Paid" : "To pay") : result.status === "paid" ? "Advance paid" : "Advance due")}</dt>
                <dd>{usd(result.amountCents)}</dd>
              </div>
              {result.receipt && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{t("Transaction ID")}</dt>
                  <dd>{result.receipt.transactionId}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-muted">{t("Status")}</dt>
                <dd className={result.status === "paid" ? "text-leaf-deep" : "text-amber-deep"}>
                  {result.status === "paid" ? `✓ ${t("Paid")}` : t(result.status === "failed" ? "Not paid" : "Cancelled")}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {booking && (
          <div className="mt-10 border border-forest/15 bg-mist/50 p-8 text-start">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">{t("Booking reference")}</dt>
                <dd className="font-display text-2xl tracking-wider">{booking.reference}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">{t("Status")}</dt>
                <dd className={status === "paid" ? "text-leaf-deep" : "text-amber-deep"}>{status === "paid" ? `✓ ${t("Paid")}` : t("Confirming…")}</dd>
              </div>
            </dl>
            {status === "paid" && (
              <p className="mt-6 text-muted">
                {t("We've emailed your payment receipt.")}{booking.source === "walk-in" ? "" : ` ${t("The remaining balance is settled on arrival.")}`}
              </p>
            )}
          </div>
        )}

        {result?.status === "paid" && (
          <>
            {result.receipt && token && (
              <a
                href={`/api/payments/receipt?r=${encodeURIComponent(token)}`}
                download={`Kurunduwatta-Receipt-${result.reference}.pdf`}
                className="mt-8 inline-flex items-center gap-3 rounded-full bg-amber px-8 py-4 text-[0.95rem] font-medium text-forest transition-colors hover:bg-amber-light"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M12 3v12m0 0l-5-5m5 5l5-5M4 21h16" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t("Download receipt (PDF)")}
              </a>
            )}
            <p className="mt-6 text-muted">
              {t("We've also emailed your payment receipt. The remaining balance is settled on arrival.")}
            </p>
          </>
        )}

        {result && result.status !== "paid" && result.retry && (
          <div className="mt-10">
            <PayButton token={result.retry} amountCents={result.amountCents} label={t("Try again: pay {amount}", { amount: usd(result.amountCents) })} />
            <p className="mt-4 text-sm text-muted">
              {t("Prefer bank transfer? Contact us and we'll send the bank details.")}
            </p>
          </div>
        )}

        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Button href="/" variant="dark">{t("Back to home")}</Button>
          <Button href={`https://wa.me/${site.whatsapp}`} variant="outline">{t("WhatsApp us")}</Button>
        </div>
      </Container>
    </>
  );
}
