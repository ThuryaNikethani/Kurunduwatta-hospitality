"use client";

import { withOptions } from "@/lib/experience-options";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AvailabilityResult, BookingConfirmation, GuestDetails, SearchInput } from "@/lib/booking";
import { validateSearch } from "@/lib/booking";
import type { Experience, Extra, MealPlan, Offer, Stay } from "@/lib/types";
import { calculateQuote, countNights } from "@/lib/pricing";
import { trackEvent } from "@/lib/analytics";
import type { ActivityTime } from "@/lib/activity-hours";
import StepIndicator, { steps } from "./StepIndicator";
import BookingSummary from "./BookingSummary";
import StepDates from "./StepDates";
import StepStay from "./StepStay";
import StepExtras from "./StepExtras";
import StepDetails from "./StepDetails";
import StepConfirmation from "./StepConfirmation";
import { useSiteT } from "@/components/i18n/SiteLanguage";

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

// Progress is kept in this tab so going back from the payment gateway (or reloading)
// returns the guest to where they were instead of an empty form.
const SAVED_KEY = "kv-booking";

type SavedBooking = {
  step: number;
  search: SearchInput;
  staySlug: string | null;
  mealPlan: MealPlan;
  extraIds: string[];
  experienceSlugs: string[];
  experienceUnits: Record<string, number>;
  experienceOptions?: Record<string, number>;
  experienceTimes?: Record<string, ActivityTime>;
  guest: GuestDetails;
  acceptedTerms: boolean;
  availability: AvailabilityResult[];
  confirmation: BookingConfirmation | null;
};

// Only restore when the guest came back to this page (Back button or reload), not on a fresh visit.
function returningVisit() {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === "back_forward" || nav?.type === "reload";
}

// The five-step booking flow:
// dates & guests -> choose stay -> extras -> guest details -> confirmation
export default function BookingFlow({
  today,
  initial,
  stays,
  extras,
  experiences,
  offer,
}: {
  today: string;
  initial: BookingInitial;
  stays: Stay[];
  extras: Extra[];
  experiences: Experience[];
  offer: Offer | null;
}) {
  const { t, messageT } = useSiteT();
  const top = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [search, setSearch] = useState<SearchInput>(initial);
  const [staySlug, setStaySlug] = useState<string | null>(initial.staySlug);
  const [mealPlan, setMealPlan] = useState<MealPlan>("BB");
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [experienceSlugs, setExperienceSlugs] = useState<string[]>([]);
  const [experienceUnits, setExperienceUnits] = useState<Record<string, number>>({});
  const [experienceTimes, setExperienceTimes] = useState<Record<string, ActivityTime>>({});
  const [experienceOptions, setExperienceOptions] = useState<Record<string, number>>({}); // price option per activity
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [guest, setGuest] = useState<GuestDetails>(emptyGuest);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [availability, setAvailability] = useState<AvailabilityResult[]>([]);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const restored = useRef(false);

  useEffect(() => {
    if (!restored.current) {
      restored.current = true;
      try {
        const raw = returningVisit() ? sessionStorage.getItem(SAVED_KEY) : null;
        if (raw) {
          const saved: SavedBooking = JSON.parse(raw);
          setSearch(saved.search);
          setStaySlug(saved.staySlug);
          setMealPlan(saved.mealPlan);
          setExtraIds(saved.extraIds);
          setExperienceSlugs(saved.experienceSlugs);
          setExperienceUnits(saved.experienceUnits);
          setExperienceTimes(saved.experienceTimes ?? {});
          setExperienceOptions(saved.experienceOptions ?? {});
          setGuest(saved.guest);
          setAcceptedTerms(saved.acceptedTerms);
          setAvailability(saved.availability);
          setConfirmation(saved.confirmation);
          setStep(saved.step === 4 && !saved.confirmation ? 3 : saved.step);
          return;
        }
      } catch {
        // storage blocked or unreadable: start a fresh booking
      }
    }
    try {
      const saved: SavedBooking = {
        step, search, staySlug, mealPlan, extraIds, experienceSlugs, experienceUnits, experienceOptions, experienceTimes, guest, acceptedTerms, availability, confirmation,
      };
      sessionStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    } catch {
      // storage blocked: the booking still works, it just isn't remembered
    }
  }, [step, search, staySlug, mealPlan, extraIds, experienceSlugs, experienceUnits, experienceOptions, experienceTimes, guest, acceptedTerms, availability, confirmation]);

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
            experiences: withOptions(experiences.filter((e) => experienceSlugs.includes(e.slug)), experienceOptions),
            experienceUnits,
            offer,
            t,
          })
        : null,
    [stay, nights, guests, mealPlan, extras, extraIds, experiences, experienceSlugs, experienceUnits, experienceOptions, offer, t],
  );

  function goTo(next: number) {
    setError(null);
    setStep(next);
    trackEvent("booking_step", { step: next + 1, name: steps[next] });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function searchAvailability() {
    const invalid = validateSearch(search, today);
    if (invalid) return setError(messageT(invalid));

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
      setError(err instanceof Error && err.message ? messageT(err.message) : t("Couldn't check availability. Please try again."));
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
          experienceOptions,
          // only for activities still chosen, and only days of these dates
          experienceTimes: Object.fromEntries(
            Object.entries(experienceTimes).filter(([slug, t]) => experienceSlugs.includes(slug) && t.day >= search.checkIn && t.day <= search.checkOut),
          ),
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
      setError(err instanceof Error && err.message ? messageT(err.message) : t("Couldn't send your booking. Please try again."));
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
                onSubmit={() => (staySlug ? goTo(2) : setError(t("Please choose a room or villa.")))}
              />
            )}
            {step === 2 && (
              <StepExtras
                stay={stay}
                mealPlan={mealPlan}
                onMealPlan={setMealPlan}
                experienceUnits={experienceUnits}
                onUnits={(slug, units) => {
                  setExperienceUnits((u) => ({ ...u, [slug]: units }));
                  setExperienceTimes(({ [slug]: _, ...rest }) => rest); // free times depend on how many
                }}
                experienceOptions={experienceOptions}
                onOption={(slug, option) => {
                  setExperienceOptions((o) => ({ ...o, [slug]: option }));
                  setExperienceTimes(({ [slug]: _, ...rest }) => rest); // another length has other free times
                }}
                experienceTimes={experienceTimes}
                onTime={(slug, t) => setExperienceTimes(({ [slug]: _, ...rest }) => (t ? { ...rest, [slug]: t } : rest))}
                checkIn={search.checkIn}
                checkOut={search.checkOut}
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
