"use client";

import { useState } from "react";
import { reviewCategories, tripTypes } from "@/lib/types";
import { categoryLabels, validateReview, type ReviewSubmission } from "@/lib/reviews";
import { site } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";
import { ErrorMessage, Field, inputClass } from "@/components/booking/fields";
import LogoMark from "@/components/ui/LogoMark";
import Turnstile from "@/components/forms/Turnstile";
import StarInput from "./StarInput";
import { useSiteT } from "@/components/i18n/SiteLanguage";

type Kind = ReviewSubmission["kind"];

const kinds: { value: Kind; title: string; text: string }[] = [
  { value: "review", title: "Write a public review", text: "Share your experience with future guests. Published after a quick check." },
  { value: "feedback", title: "Send private feedback", text: "A message only for our team. Tell us what we can do better." },
];

// Public review / private feedback form.
export default function ReviewForm({
  initialKind,
  bookingReference,
  stays,
}: {
  initialKind: Kind;
  bookingReference: string;
  stays: { slug: string; name: string }[];
}) {
  const { t, messageT } = useSiteT();
  const [form, setForm] = useState<ReviewSubmission>({
    kind: initialKind,
    rating: 0,
    categories: {},
    title: "",
    text: "",
    name: "",
    email: "",
    origin: "",
    stayedOn: "",
    tripType: "",
    staySlug: "",
    bookingReference,
    consent: false,
    website: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Kind | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

  const isReview = form.kind === "review";
  const set = <K extends keyof ReviewSubmission>(key: K, value: ReviewSubmission[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError(null);
  };
  const onText = (key: keyof ReviewSubmission) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    set(key, e.target.value as never);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const invalid = validateReview(form);
    if (invalid) return setError(messageT(invalid));

    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, turnstileToken }),
      });
      const data = await res.json();
      setTurnstileToken(""); // a spam check token works once
      setTurnstileReset((n) => n + 1);
      if (!res.ok) throw new Error(data.error);
      trackEvent(isReview ? "review_submitted" : "feedback_submitted", { rating: form.rating });
      setSent(form.kind);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error && err.message ? messageT(err.message) : t("Couldn't send. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <ThankYou kind={sent} name={form.name} />;

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-3xl">
      <div className="grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label={t("What would you like to send?")}>
        {kinds.map((k) => (
          <label
            key={k.value}
            className={`cursor-pointer border p-6 transition-colors ${
              form.kind === k.value ? "border-leaf-deep bg-leaf/10" : "border-forest/15 hover:border-forest/40"
            }`}
          >
            <input type="radio" name="kind" value={k.value} checked={form.kind === k.value} onChange={() => set("kind", k.value)} className="sr-only" />
            <span className="block font-display text-2xl">{t(k.title)}</span>
            <span className="mt-2 block text-sm text-muted">{t(k.text)}</span>
          </label>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="font-display text-3xl">{t(isReview ? "How was your stay?" : "How was your stay overall?")}</h2>
        <div className="mt-4">
          <StarInput name="rating" label={t("Overall rating")} value={form.rating} onChange={(v) => set("rating", v)} size="text-5xl" />
        </div>

        {isReview && (
          <div className="mt-10 grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {reviewCategories.map((key) => (
              <div key={key} className="flex items-center justify-between gap-4 border-b border-forest/10 pb-3">
                <span className="text-sm">{t(categoryLabels[key])}</span>
                <StarInput
                  name={`category-${key}`}
                  label={t("{category} rating", { category: t(categoryLabels[key]) })}
                  value={form.categories[key] ?? 0}
                  onChange={(v) => set("categories", { ...form.categories, [key]: v })}
                  size="text-xl"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-14 grid gap-8">
        {isReview && (
          <Field label={t("Review title")}>
            <input value={form.title} onChange={onText("title")} maxLength={100} placeholder={t("Sum up your stay in a few words")} className={`${inputClass} placeholder:text-muted/60`} />
          </Field>
        )}
        <Field label={t(isReview ? "Your review" : "Your feedback")}>
          <textarea
            rows={6}
            value={form.text}
            onChange={onText("text")}
            maxLength={3000}
            placeholder={t(isReview ? "What did you enjoy? What would you tell a friend about Kurunduwatta?" : "Tell us what went well and what we could improve.")}
            className={`${inputClass} placeholder:text-muted/60`}
          />
          <span className="mt-1 block text-end text-xs text-muted">{form.text.length} / 3000</span>
        </Field>
      </section>

      <section className="mt-10 grid gap-8 sm:grid-cols-2">
        <Field label={t("Your name")}>
          <input value={form.name} onChange={onText("name")} autoComplete="name" className={inputClass} />
        </Field>
        <Field label={t("Email (never published)")}>
          <input type="email" value={form.email} onChange={onText("email")} autoComplete="email" className={inputClass} />
        </Field>
        {isReview && (
          <Field label={t("Where are you from?")}>
            <input value={form.origin} onChange={onText("origin")} autoComplete="country-name" className={inputClass} />
          </Field>
        )}
        <Field label={t("When did you stay?")}>
          <input type="month" value={form.stayedOn} onChange={onText("stayedOn")} className={inputClass} />
        </Field>
        {isReview && (
          <Field label={t("Trip type")}>
            <select value={form.tripType} onChange={onText("tripType")} className={inputClass}>
              <option value="">{t("Choose…")}</option>
              {tripTypes.map((trip) => (
                <option key={trip} value={trip}>{t(trip)}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label={t("Room or villa")}>
          <select value={form.staySlug} onChange={onText("staySlug")} className={inputClass}>
            <option value="">{t("Not sure")}</option>
            {stays.map((s) => (
              <option key={s.slug} value={s.slug}>{s.name}</option>
            ))}
          </select>
        </Field>
        <Field label={t("Booking reference (optional)")}>
          <input value={form.bookingReference} onChange={onText("bookingReference")} placeholder="KV-XXXXXX" className={`${inputClass} placeholder:text-muted/60`} />
        </Field>
      </section>

      {/* Honeypot - hidden from people, catches spam bots */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={onText("website")} />
        </label>
      </div>

      {isReview && (
        <label className="mt-10 flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#5f7d14]" />
          <span>
            {t("I stayed at {name} and agree that my review, first name and country may be published on this website.", { name: site.name })}
          </span>
        </label>
      )}

      <Turnstile onToken={setTurnstileToken} resetKey={turnstileReset} />
      <ErrorMessage message={error} />

      <div className="mt-10">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-amber px-10 py-4 text-[0.95rem] font-medium text-forest transition-colors hover:bg-amber-light disabled:opacity-40"
        >
          {t(busy ? "Sending…" : isReview ? "Submit review" : "Send feedback")}
        </button>
      </div>
    </form>
  );
}

function ThankYou({ kind, name }: { kind: Kind; name: string }) {
  const { t } = useSiteT();
  const first = name.trim().split(" ")[0];
  return (
    <div className="mx-auto max-w-2xl text-center">
      <LogoMark className="mx-auto h-8" />
      <h2 className="mt-8 font-display text-5xl">{first ? t("Thank you, {name}!", { name: first }) : t("Thank you!")}</h2>
      {kind === "review" ? (
        <>
          <p className="mt-6 text-lg text-muted">
            {t("Your review has been received and will appear on our website after a quick check by our team.")}
          </p>
          <div className="mt-12 border border-forest/15 bg-mist/50 p-8">
            <p className="font-display text-2xl">{t("Would you share it with other travellers too?")}</p>
            <p className="mt-2 text-sm text-muted">{t("Reviews on Google help other travellers discover Kurunduwatta.")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <a href={site.googleReview} target="_blank" rel="noreferrer" className="rounded-full bg-forest px-8 py-3 text-[0.95rem] font-medium text-cream hover:bg-moss">
                {t("Review on Google")}
              </a>
            </div>
          </div>
        </>
      ) : (
        <p className="mt-6 text-lg text-muted">
          {t("Your feedback goes straight to our manager, who reads every message personally. If you've asked us something, we'll reply by email.")}
        </p>
      )}
    </div>
  );
}
