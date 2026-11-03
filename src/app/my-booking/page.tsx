import type { Metadata } from "next";
import Link from "next/link";
import { todayIso } from "@/lib/booking";
import { getStay } from "@/lib/cms";
import { bookingForToken } from "@/lib/guest-booking";
import { paymentOfferForBooking } from "@/lib/payments";
import { mealPlanLabels } from "@/lib/pricing";
import { site } from "@/lib/site";
import { formatDate } from "@/components/booking/format";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import FindBookingForm from "@/components/booking/FindBookingForm";
import ArrivalDetailsForm from "@/components/booking/ArrivalDetailsForm";
import PayButton from "@/components/payment/PayButton";

export const metadata: Metadata = { title: "My booking", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;

// Guests find their booking with its reference and email, see its status,
// pay the 50% advance and update their arrival details.
export default async function MyBookingPage({ searchParams }: Props) {
  const t = (await searchParams).t;
  const token = (Array.isArray(t) ? t[0] : t) ?? "";
  const booking = token ? await bookingForToken(token) : null;

  if (!booking) {
    return (
      <>
        <PageHero eyebrow="My booking" title="Find your booking" intro="Enter your booking reference (it starts with KV-) and the email you booked with." />
        <Container className="max-w-md py-20">
          {token && (
            <p className="mb-8 rounded-xl bg-amber/10 px-4 py-3 text-sm">This link has expired. Please enter your details again.</p>
          )}
          <FindBookingForm />
          <p className="mt-8 text-sm text-muted">
            Can&apos;t find your reference? It&apos;s in your booking email. Or{" "}
            <a href={`https://wa.me/${site.whatsapp}`} className="text-leaf-deep underline">WhatsApp us</a>.
          </p>
        </Container>
      </>
    );
  }

  const stay = await getStay(booking.staySlug);
  const stayName = stay?.name ?? booking.staySlug;
  const nights = Math.round((Date.parse(booking.checkOut) - Date.parse(booking.checkIn)) / 86_400_000);
  const upcoming = booking.checkIn >= todayIso();
  const cancelled = booking.status === "cancelled";
  const canPay = !cancelled && !booking.holdExpired && upcoming && booking.paymentStatus === "unpaid" && booking.totalCents > 0;
  const offer = canPay ? paymentOfferForBooking(booking, stayName) : null;

  const status = cancelled
    ? { label: "Cancelled", text: "This booking was cancelled.", className: "bg-forest/10 text-muted" }
    : booking.status === "confirmed"
      ? { label: "Confirmed", text: "Your stay is confirmed. We look forward to welcoming you!", className: "bg-leaf/40 text-forest" }
      : booking.holdExpired
        ? { label: "Request expired", text: "We held these dates for 48 hours. Please contact us to check they're still free.", className: "bg-amber/20 text-amber-deep" }
        : { label: "Request received", text: "Our team will confirm availability by email. Paying the advance secures your dates.", className: "bg-amber/30 text-forest" };

  const rows: [string, string][] = [
    ["Dates", `${formatDate(booking.checkIn)} → ${formatDate(booking.checkOut)}`],
    ["Nights", String(nights)],
    ["Guests", `${booking.adults} adult${booking.adults === 1 ? "" : "s"}${booking.children ? `, ${booking.children} child${booking.children === 1 ? "" : "ren"}` : ""}`],
    ["Meal plan", mealPlanLabels[booking.mealPlan] ?? booking.mealPlan],
    ["Check-in / out", `${site.checkIn} / ${site.checkOut}`],
    ["Total", usd(booking.totalCents)],
    ["50% advance", `${usd(booking.advanceCents)} · ${booking.paymentStatus === "paid" ? "✓ Paid" : "Not paid yet"}`],
  ];

  return (
    <>
      <PageHero
        eyebrow="My booking"
        title={`Booking ${booking.reference}`}
        intro={`Hello ${booking.guestName.split(/\s+/)[0]}, here are the details of your stay.`}
        crumbs={[{ label: "My booking", href: "/my-booking" }, { label: booking.reference }]}
      />

      <Container className="grid gap-10 py-20 lg:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-forest/10 bg-cream">
          <MediaPlaceholder label={stay?.image.alt ?? stayName} src={stay?.image.src} position={stay?.image.position} className="aspect-[16/9]" sizes="(min-width: 1024px) 55vw, 100vw" />
          <div className="p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-3xl">{stayName}</h2>
              <span className={`rounded-full px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] ${status.className}`}>{status.label}</span>
            </div>
            <p className="mt-2 text-sm text-muted">{status.text}</p>
            <dl className="mt-6 space-y-3 border-t border-forest/10 pt-6 text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="space-y-6">
          {offer && (
            <div className="theme-dark rounded-2xl bg-forest p-6 text-cream md:p-8">
              <p className="eyebrow">Secure your booking</p>
              <p className="mt-3 font-display text-3xl">Pay your 50% advance</p>
              <p className="mt-2 text-sm text-cream/70">{usd(offer.amountCents)} by card. The balance is settled on arrival.</p>
              <div className="mt-6">
                <PayButton token={offer.token} amountCents={offer.amountCents} />
              </div>
            </div>
          )}

          {!cancelled && upcoming && (
            <div className="rounded-2xl border border-forest/10 bg-mist/50 p-6 md:p-8">
              <h2 className="font-display text-2xl">Arrival details</h2>
              <p className="mt-1 mb-6 text-sm text-muted">Let us know when you&apos;ll arrive and anything we can prepare.</p>
              <ArrivalDetailsForm token={token} arrivalTime={booking.arrivalTime} requests={booking.requests} />
            </div>
          )}

          <div className="rounded-2xl border border-forest/10 p-6 text-sm md:p-8">
            <p className="font-medium">Need to change dates or cancel?</p>
            <p className="mt-1 text-muted">Please contact our team.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hello! About my booking ${booking.reference}:`)}`} className="rounded-full bg-leaf px-5 py-2 font-medium text-forest hover:bg-amber">
                WhatsApp us
              </a>
              <a href={`mailto:${site.bookingEmail}?subject=${encodeURIComponent(`Booking ${booking.reference}`)}`} className="rounded-full border border-forest/20 px-5 py-2 font-medium hover:border-forest/50">
                Email us
              </a>
            </div>
          </div>

          <Link href="/my-booking" className="block text-center text-sm text-muted hover:text-forest">Find another booking</Link>
        </div>
      </Container>
    </>
  );
}
