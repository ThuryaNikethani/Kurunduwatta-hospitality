import type { Metadata } from "next";
import { getExperiences, getExtras, getOffers, getStays } from "@/lib/cms";
import { todayIso } from "@/lib/booking";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import BookingFlow from "@/components/booking/BookingFlow";
import { addDays } from "@/components/booking/format";

export const metadata: Metadata = {
  title: "Book Your Stay",
  description: "Check availability and reserve your stay at Kurunduwatta Villa.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const param = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

// Booking flow:
// 1. Dates & guests -> 2. Choose stay (/api/availability) -> 3. Extras
// 4. Guest details & payment -> 5. Confirmation (/api/bookings)
// Links can pre-fill it, e.g. /booking?checkIn=2026-12-01&checkOut=2026-12-04&guests=2&stay=villa-double-suite&offer=honeymoon-romantic-escape
export default async function BookingPage({ searchParams }: Props) {
  const query = await searchParams;
  const [stays, extras, experiences, offers] = await Promise.all([getStays(), getExtras(), getExperiences(), getOffers()]);

  const today = todayIso();
  const checkIn = param(query.checkIn) ?? addDays(today, 14);
  const staySlug = param(query.stay);
  const offerSlug = param(query.offer);
  const offer = offers.find((o) => o.slug === offerSlug) ?? null;

  const initial = {
    checkIn,
    checkOut: param(query.checkOut) ?? addDays(checkIn, 3),
    adults: Math.max(1, Number(param(query.guests) ?? param(query.adults) ?? 2) || 2),
    children: Math.max(0, Number(param(query.children) ?? 0) || 0),
    staySlug: stays.some((s) => s.slug === staySlug) ? staySlug : null,
    offer: offer?.slug ?? null,
  };

  return (
    <>
      <PageHero eyebrow="Reserve" title="Book your stay" intro="A 50% advance payment confirms your reservation; the balance is settled on arrival. Confirmed bookings cannot be cancelled." />
      <Container className="py-20">
        {offer && (
          <p className="mb-12 border-l-2 border-leaf-deep bg-leaf/15 px-5 py-4">
            <span className="font-medium">{offer.title}:</span> {offer.summary}
          </p>
        )}
        <BookingFlow today={today} initial={initial} stays={stays} extras={extras} experiences={experiences} offer={offer} />
      </Container>
    </>
  );
}
