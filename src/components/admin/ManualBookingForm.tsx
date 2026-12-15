"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { mealPlans, type MealPlan, type Stay } from "@/lib/types";
import { calculateQuote, countNights, formatPrice, mealPlanLabels, ratesFor } from "@/lib/pricing";
import { ErrorMessage, Field, inputClass } from "@/components/booking/fields";
import { useAdminT } from "@/components/admin/AdminLanguage";

type Mode = "booking" | "block";

const sources = [
  { value: "phone", label: "Phone call" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "walk-in", label: "Walk-in / Reception" },
  { value: "email", label: "Email" },
  { value: "travel-agent", label: "Travel agent" },
  { value: "other", label: "Other" },
];

const payments = [
  { value: "bank-transfer", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
];

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// Staff form: record a booking taken by phone / WhatsApp / at Reception, or block dates.
// Either way the dates stop being bookable on the website.
export default function ManualBookingForm({ stays, today, initialMode }: { stays: Stay[]; today: string; initialMode: Mode }) {
  const router = useRouter();
  const { t, messageT } = useAdminT();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [staySlug, setStaySlug] = useState(stays[0]?.slug ?? "");
  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(addDays(today, 1));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [mealPlan, setMealPlan] = useState<MealPlan>("BB");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestCountry, setGuestCountry] = useState("");
  const [source, setSource] = useState("phone");
  const [paymentMethod, setPaymentMethod] = useState("bank-transfer");
  const [total, setTotal] = useState("");
  const [confirmed, setConfirmed] = useState(true);
  const [advancePaid, setAdvancePaid] = useState(false);
  const [notes, setNotes] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ reference: string; mode: Mode } | null>(null);

  const stay = stays.find((s) => s.slug === staySlug) ?? null;
  const nights = countNights(checkIn, checkOut);
  const websitePrice =
    stay && nights > 0 ? calculateQuote({ stay, nights, guests: adults + children, mealPlan, extras: [], experiences: [] }).total : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body =
      mode === "block"
        ? { type: "block", staySlug, checkIn, checkOut, reason }
        : {
            type: "booking",
            staySlug,
            checkIn,
            checkOut,
            adults,
            children,
            mealPlan,
            guestName,
            guestPhone,
            guestEmail,
            guestCountry,
            source,
            paymentMethod,
            total: total.trim() === "" ? null : Number(total),
            confirmed,
            advancePaid,
            notes,
          };
    try {
      const res = await fetch("/api/admin/manual-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : "");
      setSaved({ reference: data.reference, mode });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("Couldn't save. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  if (saved) {
    return (
      <div className="border border-forest/10 bg-cream p-10 text-center">
        <p className="eyebrow">{saved.mode === "block" ? t("Dates blocked") : t("Booking saved")}</p>
        <p className="mt-3 font-display text-4xl tracking-wider">{saved.reference}</p>
        <p className="mt-3 text-muted">{t("These nights can no longer be booked on the website.")}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3 text-xs uppercase tracking-[0.2em]">
          <Link href="/admin/bookings" className="border border-forest bg-forest px-5 py-3 text-cream">{t("View bookings")}</Link>
          <Link href="/admin/calendar" className="border border-forest/20 px-5 py-3 hover:border-forest/50">{t("Occupancy calendar")}</Link>
          <button type="button" onClick={() => setSaved(null)} className="border border-forest/20 px-5 py-3 uppercase hover:border-forest/50">
            {t("Add another")}
          </button>
        </div>
      </div>
    );
  }

  const tab = (value: Mode, label: string) => (
    <button
      type="button"
      onClick={() => {
        setMode(value);
        setError(null);
      }}
      className={`border px-5 py-3 text-xs uppercase tracking-[0.2em] ${mode === value ? "border-forest bg-forest text-cream" : "border-forest/20 text-muted hover:border-forest/50"}`}
    >
      {label}
    </button>
  );

  return (
    <form onSubmit={submit} className="border border-forest/10 bg-cream p-6 md:p-10">
      <div className="flex flex-wrap gap-2">
        {tab("booking", t("Booking by phone / WhatsApp / walk-in"))}
        {tab("block", t("Block dates"))}
      </div>
      <p className="mt-4 text-sm text-muted">
        {mode === "booking"
          ? t("Record a booking taken outside the website, so the website can't sell the same room.")
          : t("Close a room or the whole villa for some nights, e.g. maintenance or private use.")}
      </p>

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <Field label={mode === "block" ? t("Room or villa to block") : t("Room or villa")} className="sm:col-span-2">
          <select value={staySlug} onChange={(e) => setStaySlug(e.target.value)} className={inputClass}>
            {stays.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name} ({t("up to {count}", { count: s.guests })})
              </option>
            ))}
          </select>
        </Field>
        <Field label={mode === "block" ? t("From (first night)") : t("Check-in")}>
          <input
            type="date"
            required
            value={checkIn}
            onChange={(e) => {
              setCheckIn(e.target.value);
              if (e.target.value >= checkOut) setCheckOut(addDays(e.target.value, 1));
            }}
            className={inputClass}
          />
        </Field>
        <Field label={mode === "block" ? t("Until (morning it opens again)") : t("Check-out")}>
          <input type="date" required min={addDays(checkIn, 1)} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={inputClass} />
        </Field>

        {mode === "block" ? (
          <Field label={t("Reason (staff only)")} className="sm:col-span-2">
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("e.g. Painting, owner's family visit")} className={`${inputClass} placeholder:text-muted/60`} />
          </Field>
        ) : (
          <>
            <Field label={t("Adults")}>
              <input type="number" min={1} max={stay?.guests ?? 8} required value={adults} onChange={(e) => setAdults(Number(e.target.value))} className={inputClass} />
            </Field>
            <Field label={t("Children")}>
              <input type="number" min={0} max={8} value={children} onChange={(e) => setChildren(Number(e.target.value))} className={inputClass} />
            </Field>
            <Field label={t("Guest name")}>
              <input required value={guestName} onChange={(e) => setGuestName(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t("Phone / WhatsApp")}>
              <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t("Email (optional)")}>
              <input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t("Country (optional)")}>
              <input value={guestCountry} onChange={(e) => setGuestCountry(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t("Booked by")}>
              <select value={source} onChange={(e) => setSource(e.target.value)} className={inputClass}>
                {sources.map((s) => (
                  <option key={s.value} value={s.value}>{t(s.label)}</option>
                ))}
              </select>
            </Field>
            <Field label={t("Meal plan")}>
              <select value={mealPlan} onChange={(e) => setMealPlan(e.target.value as MealPlan)} className={inputClass}>
                {mealPlans.map((p) => (
                  <option key={p} value={p}>
                    {t(mealPlanLabels[p])}
                    {stay?.rates ? ` (${t("{price} / night", { price: formatPrice(ratesFor(stay, adults + children)[p]) })})` : ""}
                  </option>
                ))}
              </select>
            </Field>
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
            </Field>
            <Field label={t("Advance payment method")}>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputClass}>
                {payments.map((p) => (
                  <option key={p.value} value={p.value}>{t(p.label)}</option>
                ))}
              </select>
            </Field>
            <Field label={t("Notes (staff only)")} className="sm:col-span-2">
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
            </Field>
            <div className="flex flex-col gap-3 text-sm sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-3">
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="h-4 w-4 accent-[#5f7d14]" />
                {t("Confirmed (otherwise held for 48 hours as a request)")}
              </label>
              <label className="flex cursor-pointer items-center gap-3">
                <input type="checkbox" checked={advancePaid} onChange={(e) => setAdvancePaid(e.target.checked)} className="h-4 w-4 accent-[#5f7d14]" />
                {t("50% advance already received")}
              </label>
            </div>
          </>
        )}
      </div>

      <ErrorMessage message={error} />

      <button
        type="submit"
        disabled={busy}
        className="mt-10 bg-amber px-10 py-4 text-sm uppercase tracking-[0.2em] text-forest transition-colors hover:bg-amber-light disabled:opacity-40"
      >
        {busy
          ? t("Saving…")
          : mode === "block"
            ? nights > 0
              ? t(nights === 1 ? "Block {count} night" : "Block {count} nights", { count: nights })
              : t("Block dates")
            : t("Save booking")}
      </button>
    </form>
  );
}
