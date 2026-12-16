import type { Metadata } from "next";
import { orderAlreadyPaid, readOrder } from "@/lib/payments";
import { isFullPayment } from "@/lib/payments/types";
import { getBooking } from "@/lib/reservations";
import { site } from "@/lib/site";
import { formatDate } from "@/components/booking/format";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import LogoMark from "@/components/ui/LogoMark";
import PayButton from "@/components/payment/PayButton";
import { getSiteI18n } from "@/lib/i18n/site-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getSiteI18n()).t("Pay online"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;

// Opened from the "Pay your advance" link in the booking email (or a link sent by the team).
// A walk-in guest pays everything still due instead of the advance.
export default async function PayAdvancePage({ searchParams }: Props) {
  const { t, messageT, locale } = await getSiteI18n();
  const param = (await searchParams).t;
  const token = Array.isArray(param) ? param[0] : param;
  const order = readOrder(token);
  const booking = order ? await getBooking(order.reference).catch(() => null) : null;

  const state = !order
    ? "expired"
    : booking && orderAlreadyPaid(order, booking)
      ? "paid"
      : booking?.status === "cancelled"
        ? "cancelled"
        : "due";

  const full = isFullPayment(order);
  const copy = {
    due: full
      ? { eyebrow: t("Pay for your stay"), title: t("Pay by card"), intro: t("Pay for your stay on our secure payment page.") }
      : { eyebrow: t("Secure your booking"), title: t("Pay your 50% advance"), intro: t("Pay by card on our secure payment page. The balance is settled on arrival.") },
    paid: full
      ? { eyebrow: t("Already paid"), title: t("Your stay is paid"), intro: t("Thank you! We have already received this payment.") }
      : { eyebrow: t("Already paid"), title: t("Your advance is paid"), intro: t("Thank you! We have already received the advance for this booking.") },
    cancelled: { eyebrow: t("Booking cancelled"), title: t("This booking was cancelled"), intro: t("Please contact us if you would still like to stay with us.") },
    expired: { eyebrow: t("Link expired"), title: t("This payment link has expired"), intro: t("Payment links are valid for 48 hours. Contact us and we'll send you a new one.") },
  }[state];

  return (
    <>
      <PageHero eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} />
      <Container className="max-w-2xl py-20 text-center">
        <LogoMark className="mx-auto h-8" />

        {order && (
          <div className="mt-10 border border-forest/15 bg-mist/50 p-8 text-start">
            <dl className="space-y-2 text-sm">
              <Row label={t("Booking reference")} value={<span className="font-display text-2xl tracking-wider">{order.reference}</span>} />
              <Row label={t("Guest")} value={order.guestName} />
              <Row label={t("Stay")} value={messageT(order.stayName)} />
              <Row label={t("Dates")} value={`${formatDate(order.checkIn, locale)} → ${formatDate(order.checkOut, locale)}`} />
              <Row label={t("Booking total")} value={usd(order.totalCents)} />
              {full ? (
                <>
                  {order.amountCents < order.totalCents && <Row label={t("Already paid")} value={usd(order.totalCents - order.amountCents)} />}
                  <Row label={t("To pay now")} value={<strong>{usd(order.amountCents)}</strong>} />
                </>
              ) : (
                <>
                  <Row label={t("Advance (50%)")} value={<strong>{usd(order.amountCents)}</strong>} />
                  <Row label={t("Balance on arrival")} value={usd(order.totalCents - order.amountCents)} />
                </>
              )}
            </dl>
          </div>
        )}

        {state === "due" && order && token && (
          <div className="mt-10">
            <PayButton token={token} amountCents={order.amountCents} />
          </div>
        )}

        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Button href={`https://wa.me/${site.whatsapp}`} variant="outline">{t("WhatsApp us")}</Button>
          <Button href="/" variant="dark">{t("Back to home")}</Button>
        </div>
      </Container>
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-end">{value}</dd>
    </div>
  );
}
