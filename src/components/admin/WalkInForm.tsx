"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { mealPlans, type Experience, type Extra, type MealPlan, type Stay } from "@/lib/types";
import { calculateQuote, experiencePriceLabel, extraPriceLabel, formatPrice, mealPlanLabels, ratesFor } from "@/lib/pricing";
import { ErrorMessage, Field, inputClass } from "@/components/booking/fields";
import { Option, Stepper } from "@/components/booking/StepExtras";
import { addDays, formatDate } from "@/components/booking/format";
import ActivityTimePicker, { type DayTimes } from "@/components/booking/ActivityTimePicker";
import { useAdminT } from "@/components/admin/AdminLanguage";
import { capacityOf, isTimed, stayDays, type ActivityTime } from "@/lib/activity-hours";
import { optionIndex, withOption, withOptions } from "@/lib/experience-options";

async function loadTimes(slug: string, day: string, units: number, minutes: number): Promise<DayTimes> {
  const res = await fetch(`/api/activity-times?${new URLSearchParams({ slug, day, units: String(units), minutes: String(minutes) })}`, { cache: "no-store" });
  if (!res.ok) throw new Error();
  return (await res.json()) as DayTimes;
}

type Room = { staySlug: string; available: boolean; reason: string | null };
type Paid = "full" | "advance" | "none";

const payments = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "bank-transfer", label: "Bank transfer" },
];
const paidOptions: { value: Paid; label: string }[] = [
  { value: "full", label: "Paid in full now" },
  { value: "advance", label: "50% paid now" },
  { value: "none", label: "Not paid yet (pays at check-out)" },
];

// Staff form for a guest who arrives without a booking: shows which rooms are free
// from tonight, takes the guest's details and payment, then opens the check-in form.
export default function WalkInForm({ stays, extras, experiences, today }: { stays: Stay[]; extras: Extra[]; experiences: Experience[]; today: string }) {
  const [nights, setNights] = useState(1);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [staySlug, setStaySlug] = useState("");
  const [mealPlan, setMealPlan] = useState<MealPlan>("BB");
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [experienceSlugs, setExperienceSlugs] = useState<string[]>([]);
  const [experienceUnits, setExperienceUnits] = useState<Record<string, number>>({});
  const [experienceTimes, setExperienceTimes] = useState<Record<string, ActivityTime>>({});
  const [experienceOptions, setExperienceOptions] = useState<Record<string, number>>({}); // price option per activity
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestCountry, setGuestCountry] = useState("");
  const [total, setTotal] = useState("");
  const [paid, setPaid] = useState<Paid>("full");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const [emailGuest, setEmailGuest] = useState(true);
  const [emailResult, setEmailResult] = useState<{ emailed: string | null; emailError: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const router = useRouter();
  const { t, messageT, locale, nameT } = useAdminT();

  const guests = adults + children;
  const validNights = Number.isInteger(nights) && nights >= 1 && nights <= 60;

  // Which rooms are free from tonight for this many nights and guests
  useEffect(() => {
    if (!validNights || guests < 1) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const res = await fetch(`/api/admin/manual-bookings?nights=${nights}&guests=${guests}`, { signal: controller.signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ? messageT(data.error) : "");
        setRooms(data.results);
        setStaySlug((current) => (data.results.some((r: Room) => r.staySlug === current && r.available) ? current : ""));
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error && err.message ? err.message : t("Couldn't check the rooms."));
      } finally {
        if (!controller.signal.aborted) setChecking(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [nights, guests, validNights, t, messageT]);

  const stay = stays.find((s) => s.slug === staySlug) ?? null;
  const toggle = (list: string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const quote =
    stay && validNights
      ? calculateQuote({
          stay,
          nights,
          guests,
          mealPlan,
          extras: extras.filter((e) => extraIds.includes(e.id)),
          experiences: withOptions(experiences.filter((e) => experienceSlugs.includes(e.slug)), experienceOptions),
          experienceUnits,
        })
      : null;
  const websitePrice = quote ? quote.total : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!stay) {
      setError(t("Please choose a free room."));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/manual-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "walk-in",
          staySlug,
          nights,
          adults,
          children,
          mealPlan,
          extraIds,
          experienceSlugs,
          experienceUnits,
          experienceOptions,
          // only for activities still ticked, and only days of this stay
          experienceTimes: Object.fromEntries(
            Object.entries(experienceTimes).filter(([slug, time]) => experienceSlugs.includes(slug) && time.day >= today && time.day <= addDays(today, nights)),
          ),
          guestName,
          guestPhone,
          guestEmail,
          guestCountry,
          paymentMethod,
          total: total.trim() === "" ? null : Number(total),
          paidInFull: paid === "full",
          advancePaid: paid === "advance",
          notes,
          emailGuest,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : "");
      setEmailResult({ emailed: data.emailed ?? null, emailError: data.emailError ?? null });
      setSaved(data.reference);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("Couldn't save. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  // Opens the check-in form with a QR code the guest scans to fill it on their own phone
  async function guestFillsOnPhone() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/check-ins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "guest-link", bookingReference: saved }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : "");
      router.push(`/admin/check-in/${data.id}`);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("Couldn't make the link. Please try again."));
      setBusy(false);
    }
  }

  if (saved) {
    return (
      <div className="border border-forest/10 bg-cream p-10 text-center">
        <p className="eyebrow">{t("Walk-in guest booked")}</p>
        <p className="mt-3 font-display text-4xl tracking-wider">{saved}</p>
        <p className="mt-3 text-muted">
          {stay?.name} · {formatDate(today, locale)} → {formatDate(addDays(today, nights), locale)}. {t("The room can no longer be booked on the website.")}
        </p>
        {emailResult?.emailed && <p className="mt-3 text-sm text-leaf-deep">✓ {t("Confirmation emailed to {email}", { email: emailResult.emailed })}</p>}
        {emailResult?.emailError && <p role="alert" className="mt-3 text-sm text-amber-deep">{messageT(emailResult.emailError)}</p>}
        <p className="mt-8 text-sm">{t("Now the guest's check-in form:")}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-3 text-xs uppercase tracking-[0.2em]">
          <button
            type="button"
            onClick={guestFillsOnPhone}
            disabled={busy}
            className="bg-amber px-6 py-3 uppercase tracking-[0.2em] text-forest hover:bg-amber-light disabled:opacity-40"
          >
            {busy ? "…" : t("Guest fills it on their phone (QR)")}
          </button>
          <Link href={`/admin/check-in/new?booking=${saved}`} className="border border-forest bg-forest px-6 py-3 text-cream hover:bg-moss">
            {t("Fill it here")}
          </Link>
          <Link href={`/admin/pos/${saved}`} className="border border-forest/20 px-5 py-3 hover:border-forest/50">{t("Ordering QR & bill")}</Link>
          <Link href="/admin/bookings" className="border border-forest/20 px-5 py-3 hover:border-forest/50">{t("View bookings")}</Link>
        </div>
        <ErrorMessage message={error} />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="border border-forest/10 bg-cream p-6 md:p-10">
      <p className="text-sm text-muted">
        {t("For a guest who arrives without a booking. Check-in is today,")} <strong className="text-forest">{formatDate(today, locale)}</strong>.
      </p>

      <div className="mt-8 grid gap-8 sm:grid-cols-3">
        <Field label={t("Nights")}>
          <input type="number" min={1} max={60} required value={nights} onChange={(e) => setNights(Number(e.target.value))} className={inputClass} />
          {validNights && <span className="mt-1 block text-xs text-muted">{t("Check-out {date}", { date: formatDate(addDays(today, nights), locale) })}</span>}
        </Field>
        <Field label={t("Adults")}>
          <input type="number" min={1} max={30} required value={adults} onChange={(e) => setAdults(Number(e.target.value))} className={inputClass} />
        </Field>
        <Field label={t("Children")}>
          <input type="number" min={0} max={20} value={children} onChange={(e) => setChildren(Number(e.target.value))} className={inputClass} />
        </Field>
      </div>

      <fieldset className="mt-10">
        <legend className="eyebrow">{t("Free rooms from tonight")} {checking && <span className="normal-case tracking-normal text-muted">· {t("checking…")}</span>}</legend>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {stays.map((s) => {
            const room = rooms?.find((r) => r.staySlug === s.slug);
            const free = Boolean(room?.available);
            return (
              <label
                key={s.slug}
                className={`flex items-start gap-3 border p-4 text-sm transition-colors ${
                  !free ? "cursor-not-allowed border-forest/10 opacity-50" : staySlug === s.slug ? "cursor-pointer border-leaf-deep bg-leaf/15" : "cursor-pointer border-forest/20 hover:border-forest/50"
                }`}
              >
                <input type="radio" name="stay" value={s.slug} disabled={!free} checked={staySlug === s.slug} onChange={() => setStaySlug(s.slug)} className="mt-1 accent-[#5f7d14]" />
                <span>
                  <span className="block font-medium">{s.name}</span>
                  <span className="text-xs text-muted">
                    {room
                      ? free
                        ? t("Free · {price} / night B&B", { price: formatPrice(ratesFor(s, guests).BB) })
                        : room.reason && messageT(room.reason)
                      : "…"}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <Field label={t("Guest name")}>
          <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} className={inputClass} />
        </Field>
        <Field label={t("Phone / WhatsApp")}>
          <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} className={inputClass} />
        </Field>
        <div>
          <Field label={t("Email (optional)")}>
            <input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className={inputClass} />
          </Field>
          {guestEmail.trim() && (
            <label className="mt-2 flex w-fit cursor-pointer items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={emailGuest} onChange={(e) => setEmailGuest(e.target.checked)} className="h-3.5 w-3.5 accent-[#5f7d14]" />
              {t("Email the guest a booking confirmation")}
            </label>
          )}
        </div>
        <Field label={t("Country (optional)")}>
          <input value={guestCountry} onChange={(e) => setGuestCountry(e.target.value)} className={inputClass} />
        </Field>
        <Field label={t("Meal plan")}>
          <select value={mealPlan} onChange={(e) => setMealPlan(e.target.value as MealPlan)} className={inputClass}>
            {mealPlans.map((p) => (
              <option key={p} value={p}>
                {t(mealPlanLabels[p])}
                {stay ? ` (${t("{price} / night", { price: formatPrice(ratesFor(stay, guests)[p]) })})` : ""}
              </option>
            ))}
          </select>
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="eyebrow">{t("Activities (optional)")}</legend>
          <p className="mt-1 text-xs text-muted">
            {t(
              guests === 1
                ? "The same activities guests can book on the website. Priced for {count} guest, or per kayak, boat ride or bike. Choose a time now, or later from the guest's QR code or Activity times."
                : "The same activities guests can book on the website. Priced for {count} guests, or per kayak, boat ride or bike. Choose a time now, or later from the guest's QR code or Activity times.",
              { count: guests },
            )}
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {experiences.map((experience) => {
              const checked = experienceSlugs.includes(experience.slug);
              const units = experienceUnits[experience.slug] ?? 1;
              const timed = isTimed(experience);
              const chosenTime = experienceTimes[experience.slug] ?? null;
              const option = optionIndex(experience, experienceOptions[experience.slug]);
              const minutes = withOption(experience, option).slotMinutes ?? 0;
              return (
                <Option
                  key={experience.slug}
                  checked={checked}
                  onChange={() => setExperienceSlugs((s) => toggle(s, experience.slug))}
                  title={experience.title}
                  description={experience.duration}
                  price={messageT(experiencePriceLabel(experience, mealPlan))}
                >
                  {experience.options && checked && (
                    <span className="mt-3 flex flex-wrap items-center gap-3 text-sm" onClick={(e) => e.preventDefault()}>
                      <span className="text-muted">{t("Choose")}</span>
                      <select
                        value={option}
                        onChange={(e) => {
                          setExperienceOptions((o) => ({ ...o, [experience.slug]: Number(e.target.value) }));
                          setExperienceTimes(({ [experience.slug]: _, ...rest }) => rest); // another length has other free times
                        }}
                        aria-label={t("Option for {activity}", { activity: nameT(experience.title) })}
                        className="border border-forest/20 bg-white px-2 py-1"
                      >
                        {experience.options.map((o, i) => (
                          <option key={i} value={i}>
                            {nameT(o.label)} · {formatPrice(o.price)}
                          </option>
                        ))}
                      </select>
                    </span>
                  )}
                  {experience.perUnit && checked && (
                    <span className="mt-3 flex items-center gap-3 text-sm" onClick={(e) => e.preventDefault()}>
                      <span className="text-muted">{t("How many {unit}s?", { unit: t(experience.perUnit) })}</span>
                      <Stepper
                        value={units}
                        max={timed ? capacityOf(experience) : undefined}
                        label={t("Number of {unit}s", { unit: t(experience.perUnit) })}
                        onChange={(n) => {
                          setExperienceUnits((u) => ({ ...u, [experience.slug]: n }));
                          setExperienceTimes(({ [experience.slug]: _, ...rest }) => rest); // free times depend on how many
                        }}
                      />
                    </span>
                  )}
                  {timed && checked && validNights && (
                    <span className="mt-4 block border-t border-forest/10 pt-4" onClick={(e) => e.preventDefault()}>
                      <ActivityTimePicker
                        // a new number of kayaks / bikes or nights needs a fresh list
                        key={`${experience.slug}-${units}-${nights}-${option}`}
                        label={t("Day and time for {activity}", { activity: experience.title })}
                        days={stayDays(today, addDays(today, nights))}
                        minutes={minutes}
                        value={chosenTime}
                        onChange={(t) =>
                          setExperienceTimes(({ [experience.slug]: _, ...rest }) => (t ? { ...rest, [experience.slug]: t } : rest))
                        }
                        loadTimes={(day) => loadTimes(experience.slug, day, experience.perUnit ? units : 1, minutes)}
                      />
                      <span className="mt-2 block text-xs text-muted">
                        {chosenTime ? t("Tap the time again to leave it for later.") : t("No time chosen: it can be set later.")}
                      </span>
                    </span>
                  )}
                </Option>
              );
            })}
          </div>
        </fieldset>
        <fieldset className="sm:col-span-2">
          <legend className="eyebrow">{t("Extras (optional)")}</legend>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {extras.map((extra) => (
              <Option
                key={extra.id}
                checked={extraIds.includes(extra.id)}
                onChange={() => setExtraIds((ids) => toggle(ids, extra.id))}
                title={extra.name}
                description={extra.description}
                price={messageT(extraPriceLabel(extra, mealPlan))}
              />
            ))}
          </div>
        </fieldset>
        <Field label={t("Total (USD)")}>
          <input
            type="number"
            min={0}
            step="0.01"
            value={total}
            onChange={(e) => setTotal(e.target.value)}
            placeholder={websitePrice !== null ? t("{price} (website price)", { price: websitePrice }) : ""}
            className={`${inputClass} placeholder:text-muted/60`}
          />
          <span className="mt-1 block text-xs text-muted">{t("Leave empty to use the website price incl. service charge.")}</span>
          {quote && quote.lines.length > 0 && (
            <span className="mt-1 block text-xs text-muted">
              {t("Includes")} {quote.lines.map((l) => `${l.label} (${formatPrice(l.amount)})`).join(", ")}
            </span>
          )}
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="eyebrow">{t("Payment")}</legend>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {paidOptions.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="paid" checked={paid === o.value} onChange={() => setPaid(o.value)} className="accent-[#5f7d14]" />
                {t(o.label)}
              </label>
            ))}
          </div>
        </fieldset>
        {paid !== "none" && (
          <Field label={t("Paid by")}>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputClass}>
              {payments.map((p) => (
                <option key={p.value} value={p.value}>{t(p.label)}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label={t("Notes (staff only)")} className="sm:col-span-2">
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
        </Field>
      </div>

      <ErrorMessage message={error} />

      <button
        type="submit"
        disabled={busy || !stay}
        className="mt-10 bg-amber px-10 py-4 text-sm uppercase tracking-[0.2em] text-forest transition-colors hover:bg-amber-light disabled:opacity-40"
      >
        {busy ? t("Saving…") : t("Book and check in")}
      </button>
    </form>
  );
}
