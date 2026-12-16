import type { Metadata } from "next";
import { getSiteT } from "@/lib/i18n/site-server";
import { getExperiences, getExtras, getOffers, getStays } from "@/lib/site-content";
import { todayIso } from "@/lib/booking";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import BookingFlow from "@/components/booking/BookingFlow";
import { addDays } from "@/components/booking/format";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Book Your Stay"),
    description: t("Check availability and reserve your stay at Kurunduwatta Villa."),
  };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const param = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? null;

// Booking flow:
// 1. Dates & guests -> 2. Choose stay (/api/availability) -> 3. Extras
// 4. Guest details & payment -> 5. Confirmation (/api/bookings)
// Links can pre-fill it, e.g. /booking?checkIn=2026-12-01&checkOut=2026-12-04&guests=2&stay=villa-double-suite&offer=honeymoon-romantic-escape
export default async function BookingPage({ searchParams }: Props) {
  const query = await searchParams;
  const [stays, extras, experiences, offers, t] = await Promise.all([getStays(), getExtras(), getExperiences(), getOffers(), getSiteT()]);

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
      <PageHero eyebrow={t("Reserve")} title={t("Book your stay")} intro={t("A 50% advance payment confirms your reservation; the balance is settled on arrival. Confirmed bookings cannot be cancelled.")} />
      <Container className="py-20">
        {offer && (
          <p className="mb-12 border-s-2 border-leaf-deep bg-leaf/15 px-5 py-4">
            <span className="font-medium">{offer.title}:</span> {offer.summary}
          </p>
        )}
        <BookingFlow today={today} initial={initial} stays={stays} extras={extras} experiences={experiences} offer={offer} />
      </Container>
    </>
  );
}
