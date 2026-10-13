"use client";

import { useMemo, useRef, useState } from "react";
import type { AvailabilityResult, BookingConfirmation, GuestDetails, SearchInput } from "@/lib/booking";
import { validateSearch } from "@/lib/booking";
import type { Experience, Extra, MealPlan, Stay } from "@/lib/types";
import { calculateQuote, countNights } from "@/lib/pricing";
import { trackEvent } from "@/lib/analytics";
import StepIndicator, { steps } from "./StepIndicator";
import BookingSummary from "./BookingSummary";
import StepDates from "./StepDates";
import StepStay from "./StepStay";
import StepExtras from "./StepExtras";
import StepDetails from "./StepDetails";
import StepConfirmation from "./StepConfirmation";

export type BookingInitial = SearchInput & { staySlug: string | null; offer: string | null };

const emptyGuest: GuestDetails = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  country: "",
  arrivalTime: "",
  requests: "",
  payment: "pay-at-hotel",
};

// The five-step booking flow:
// dates & guests -> choose stay -> extras -> guest details -> confirmation
export default function BookingFlow({
  today,
  initial,
  stays,
  extras,
  experiences,
}: {
  today: string;
  initial: BookingInitial;
  stays: Stay[];
  extras: Extra[];
  experiences: Experience[];
}) {
  const top = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [search, setSearch] = useState<SearchInput>(initial);
  const [staySlug, setStaySlug] = useState<string | null>(initial.staySlug);
  const [mealPlan, setMealPlan] = useState<MealPlan>("BB");
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [experienceSlugs, setExperienceSlugs] = useState<string[]>([]);
  const [experienceUnits, setExperienceUnits] = useState<Record<string, number>>({});
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [guest, setGuest] = useState<GuestDetails>(emptyGuest);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityResult[]>([]);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const guests = search.adults + search.children;
  const nights = countNights(search.checkIn, search.checkOut);
  const stay = stays.find((s) => s.slug === staySlug) ?? null;

  const quote = useMemo(
    () =>
      stay && nights > 0
        ? calculateQuote({
            stay,
            nights,
            guests,
            mealPlan,
            extras: extras.filter((e) => extraIds.includes(e.id)),
            experiences: experiences.filter((e) => experienceSlugs.includes(e.slug)),
            experienceUnits,
            offer: initial.offer,
          })
        : null,
    [stay, nights, guests, mealPlan, extras, extraIds, experiences, experienceSlugs, experienceUnits, initial.offer],
  );

  function goTo(next: number) {
    setError(null);
    setStep(next);
    trackEvent("booking_step", { step: next + 1, name: steps[next] });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function searchAvailability() {
    const invalid = validateSearch(search, today);
    if (invalid) return setError(invalid);

    setBusy(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        checkIn: search.checkIn,
        checkOut: search.checkOut,
        adults: String(search.adults),
        children: String(search.children),
      });
      const res = await fetch(`/api/availability?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      const results: AvailabilityResult[] = data.results;
      setAvailability(results);
      // Drop a previously chosen stay if it no longer fits
      if (staySlug && !results.find((r) => r.staySlug === staySlug)?.available) setStaySlug(null);
      goTo(1);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't check availability. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitBooking() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...search,
          staySlug,
          mealPlan,
          extraIds,
          experienceSlugs,
          experienceUnits,
          offer: initial.offer,
          guest,
          turnstileToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTurnstileToken(""); // a spam check token works once
        setTurnstileReset((n) => n + 1);
        throw new Error(data.error);
      }

      setConfirmation(data);
      trackEvent("booking_complete", { value: data.quote.total, currency: "USD", stay: staySlug });
      goTo(4);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't send your booking. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  return (
    <div ref={top} className="scroll-mt-28">
      <StepIndicator current={step} onSelect={goTo} />

      {step === 4 && confirmation && stay ? (
        <div className="mt-16">
          <StepConfirmation confirmation={confirmation} stay={stay} guest={guest} checkIn={search.checkIn} checkOut={search.checkOut} />
        </div>
      ) : (
        <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_380px]">
          <div>
            {step === 0 && (
              <StepDates search={search} today={today} error={error} busy={busy} onChange={setSearch} onSubmit={searchAvailability} />
            )}
            {step === 1 && (
              <StepStay
                stays={stays}
                availability={availability}
                nights={nights}
                selected={staySlug}
                error={error}
                onSelect={setStaySlug}
                onBack={() => goTo(0)}
                onSubmit={() => (staySlug ? goTo(2) : setError("Please choose a room or villa."))}
              />
            )}
            {step === 2 && (
              <StepExtras
                stay={stay}
                mealPlan={mealPlan}
                onMealPlan={setMealPlan}
                experienceUnits={experienceUnits}
                onUnits={(slug, units) => setExperienceUnits((u) => ({ ...u, [slug]: units }))}
                extras={extras}
                experiences={experiences}
                extraIds={extraIds}
                experienceSlugs={experienceSlugs}
                guests={guests}
                onToggleExtra={(id) => setExtraIds((ids) => toggle(ids, id))}
                onToggleExperience={(slug) => setExperienceSlugs((slugs) => toggle(slugs, slug))}
                onBack={() => goTo(1)}
                onSubmit={() => goTo(3)}
              />
            )}
            {step === 3 && (
              <StepDetails
                guest={guest}
                acceptedTerms={acceptedTerms}
                error={error}
                busy={busy}
                onChange={setGuest}
                onAcceptTerms={setAcceptedTerms}
                onTurnstileToken={setTurnstileToken}
                turnstileReset={turnstileReset}
                onBack={() => goTo(2)}
                onSubmit={submitBooking}
              />
            )}
          </div>

          <BookingSummary
            checkIn={search.checkIn}
            checkOut={search.checkOut}
            adults={search.adults}
            childCount={search.children}
            stay={stay}
            quote={quote}
            mealPlan={mealPlan}
          />
        </div>
      )}
    </div>
  );
}
