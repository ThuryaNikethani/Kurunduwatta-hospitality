"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { mealPlans, type MealPlan, type Offer } from "@/lib/types";
import { mealPlanLabels } from "@/lib/pricing";
import type { ContentSection } from "@/lib/content-store";

type Rates = Record<MealPlan, number>;
type StayRow = { slug: string; name: string; rates: Rates; tiers?: { label: string; rates: Rates }[] };
type ExtraRow = { id: string; name: string; unit: "stay" | "person-night"; price: number; description: string };
type ExperienceRow = { slug: string; title: string; perUnit?: string; price: string; priceFrom: number; description: string; includes: string[] };
type Changes = Partial<Record<ContentSection, { updatedBy: string; updatedAt: string }>>;

type Props = { stays: StayRow[]; offers: Offer[]; extras: ExtraRow[]; experiences: ExperienceRow[]; changes: Changes };

const field = "mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep";
const money = "w-24 border-b border-forest/25 bg-transparent py-1 text-right outline-none focus:border-leaf-deep";
const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo" });

// Number fields are kept as typed text and checked on the server.
type RateText = Record<MealPlan, string>;
const toText = (rates: Rates): RateText => Object.fromEntries(mealPlans.map((m) => [m, String(rates[m])])) as RateText;

export default function PricesEditor({ stays, offers, extras, experiences, changes }: Props) {
  return (
    <div className="space-y-12">
      <StayPrices stays={stays} change={changes.stays} />
      <OfferEditor offers={offers} change={changes.offers} />
      <ExtraPrices extras={extras} change={changes.extras} />
      <ExperiencePrices experiences={experiences} change={changes.experiences} />
    </div>
  );
}

// Save / restore for one section, with its messages.
function useSection(section: ContentSection) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function send(body: Record<string, unknown>, done: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, ...body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't save. Please try again.");
      setNotice(done);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    }
    setBusy(false);
  }

  return {
    busy,
    error,
    notice,
    save: (value: unknown) => send({ value }, "Saved. The website shows the new prices now."),
    restore: () => {
      if (window.confirm("Put this section back to the original prices? Your changes here will be lost.")) {
        send({ restore: true }, "Original prices restored.");
      }
    },
  };
}

function Section({
  title,
  intro,
  change,
  state,
  onSave,
  children,
}: {
  title: string;
  intro: string;
  change?: { updatedBy: string; updatedAt: string };
  state: ReturnType<typeof useSection>;
  onSave: () => void;
  children: React.ReactNode;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
      className="border border-forest/10 bg-cream p-6"
    >
      <h2 className="font-display text-3xl">{title}</h2>
      <p className="mt-1 text-sm text-muted">{intro}</p>
      <p className="mt-1 text-xs text-muted">
        {change ? `Last changed by ${change.updatedBy} on ${when(change.updatedAt)}.` : "Using the original prices."}
      </p>
      <div className="mt-6">{children}</div>
      {state.error && <p role="alert" className="mt-4 text-xs text-amber-deep">{state.error}</p>}
      {state.notice && <p className="mt-4 text-xs text-leaf-deep">✓ {state.notice}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" disabled={state.busy} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
          {state.busy ? "Saving…" : "Save changes"}
        </button>
        {change && (
          <button type="button" disabled={state.busy} onClick={state.restore} className={`${button} border-forest/20 text-muted hover:border-forest/50`}>
            Restore original
          </button>
        )}
      </div>
    </form>
  );
}

function RateInputs({ value, onChange, label }: { value: RateText; onChange: (v: RateText) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-4">
      {mealPlans.map((m) => (
        <label key={m} className="text-xs text-muted">
          <span className="block" title={mealPlanLabels[m]}>{m}</span>
          <input
            type="number"
            min={0}
            step="0.01"
            required
            aria-label={`${label} ${mealPlanLabels[m]}`}
            value={value[m]}
            onChange={(e) => onChange({ ...value, [m]: e.target.value })}
            className={`${money} text-sm text-forest`}
          />
        </label>
      ))}
    </div>
  );
}

// ---------- Room rates ----------

function StayPrices({ stays, change }: { stays: StayRow[]; change?: Changes[ContentSection] }) {
  const state = useSection("stays");
  const [form, setForm] = useState(() =>
    Object.fromEntries(stays.map((s) => [s.slug, { rates: toText(s.rates), tiers: s.tiers?.map((t) => toText(t.rates)) }])),
  );

  return (
    <Section
      title="Room rates"
      intro="Nightly rate per room for each meal plan: RO Room Only, BB Bed & Breakfast (the “from” price on the website), HB Half Board, FB Full Board. Cottages are priced by the number of guests. The rates written in each room's description update too."
      change={change}
      state={state}
      onSave={() => state.save(form)}
    >
      <div className="divide-y divide-forest/10">
        {stays.map((stay) => (
          <div key={stay.slug} className="grid gap-3 py-4 md:grid-cols-[14rem_1fr]">
            <p className="font-medium">{stay.name}</p>
            {stay.tiers ? (
              <div className="space-y-3">
                {stay.tiers.map((tier, i) => (
                  <div key={tier.label}>
                    <p className="text-sm">{tier.label}</p>
                    <RateInputs
                      label={`${stay.name} ${tier.label}`}
                      value={form[stay.slug].tiers![i]}
                      onChange={(v) =>
                        setForm({ ...form, [stay.slug]: { ...form[stay.slug], tiers: form[stay.slug].tiers!.map((t, j) => (j === i ? v : t)) } })
                      }
                    />
                  </div>
                ))}
              </div>
            ) : (
              <RateInputs label={stay.name} value={form[stay.slug].rates} onChange={(v) => setForm({ ...form, [stay.slug]: { ...form[stay.slug], rates: v } })} />
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

// ---------- Offers & packages ----------

type Pricing = "none" | "nightly" | "fixed";
type OfferForm = {
  key: number;
  slug?: string;
  title: string;
  saving: string;
  summary: string;
  includes: string;
  validUntil: string;
  pricing: Pricing;
  label: string;
  price: string;
  includesMeals: boolean;
  maxGuests: string;
  fixed: Record<5 | 7, RateText>;
};

const emptyRates: RateText = { RO: "", BB: "", HB: "", FB: "" };
let nextKey = 1;

function toForm(o: Offer): OfferForm {
  const rule = o.package;
  return {
    key: nextKey++,
    slug: o.slug,
    title: o.title,
    saving: o.saving,
    summary: o.summary,
    includes: o.includes.join("\n"),
    validUntil: o.validUntil,
    pricing: rule?.type ?? "none",
    label: rule?.label ?? "",
    price: rule?.type === "nightly" ? String(rule.price) : "",
    includesMeals: rule?.type === "nightly" ? rule.includesMeals : false,
    maxGuests: rule?.type === "nightly" && rule.maxGuests ? String(rule.maxGuests) : "",
    fixed: rule?.type === "fixed" ? { 5: toText(rule.prices[5]), 7: toText(rule.prices[7]) } : { 5: emptyRates, 7: emptyRates },
  };
}

function fromForm(f: OfferForm) {
  const pkg =
    f.pricing === "nightly"
      ? { type: "nightly", label: f.label, price: f.price, includesMeals: f.includesMeals, maxGuests: f.maxGuests || undefined }
      : f.pricing === "fixed"
        ? { type: "fixed", label: f.label, prices: f.fixed }
        : undefined;
  return {
    slug: f.slug,
    title: f.title,
    saving: f.saving,
    summary: f.summary,
    includes: f.includes.split("\n"),
    validUntil: f.validUntil,
    package: pkg,
  };
}

function OfferEditor({ offers, change }: { offers: Offer[]; change?: Changes[ContentSection] }) {
  const state = useSection("offers");
  const [list, setList] = useState(() => offers.map(toForm));

  const update = (key: number, patch: Partial<OfferForm>) => setList(list.map((o) => (o.key === key ? { ...o, ...patch } : o)));
  const move = (i: number, by: number) => {
    const next = [...list];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setList(next);
  };
  const add = () =>
    setList([
      ...list,
      { ...toForm({ slug: "", title: "", summary: "", saving: "", includes: [], validUntil: "Advance reservation required" }), slug: undefined },
    ]);
  const remove = (o: OfferForm) => {
    if (window.confirm(`Remove "${o.title || "this offer"}"? It disappears from the website when you save.`)) setList(list.filter((x) => x.key !== o.key));
  };

  return (
    <Section
      title="Offers & packages"
      intro="Shown on the Offers page and the homepage, in this order. “Booking price” sets what the booking form charges when a guest books the offer; without one, the normal room rates apply."
      change={change}
      state={state}
      onSave={() => state.save(list.map(fromForm))}
    >
      <div className="space-y-6">
        {list.map((o, i) => (
          <fieldset key={o.key} className="border border-forest/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-2xl">{o.title || "New offer"}</h3>
              <div className="flex gap-2">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className={`${button} border-forest/20`} aria-label="Move up">↑</button>
                <button type="button" disabled={i === list.length - 1} onClick={() => move(i, 1)} className={`${button} border-forest/20`} aria-label="Move down">↓</button>
                <button type="button" onClick={() => remove(o)} className={`${button} border-amber-deep/40 text-amber-deep hover:border-amber-deep`}>Remove</button>
              </div>
            </div>
            <div className="mt-2 grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="eyebrow">Offer name</span>
                <input value={o.title} onChange={(e) => update(o.key, { title: e.target.value })} className={field} required maxLength={100} />
              </label>
              <label className="block">
                <span className="eyebrow">Price label (e.g. $325 per couple / night)</span>
                <input value={o.saving} onChange={(e) => update(o.key, { saving: e.target.value })} className={field} required maxLength={60} />
              </label>
              <label className="block md:col-span-2">
                <span className="eyebrow">Description</span>
                <textarea value={o.summary} onChange={(e) => update(o.key, { summary: e.target.value })} className={field} rows={2} required maxLength={400} />
              </label>
              <label className="block">
                <span className="eyebrow">What&apos;s included (one per line)</span>
                <textarea value={o.includes} onChange={(e) => update(o.key, { includes: e.target.value })} className={field} rows={5} />
              </label>
              <label className="block">
                <span className="eyebrow">Note (e.g. Advance reservation required)</span>
                <input value={o.validUntil} onChange={(e) => update(o.key, { validUntil: e.target.value })} className={field} maxLength={100} />
              </label>
            </div>

            <div className="mt-6 border-t border-forest/10 pt-4">
              <label className="block max-w-md">
                <span className="eyebrow">Booking price</span>
                <select value={o.pricing} onChange={(e) => update(o.key, { pricing: e.target.value as Pricing, label: o.label || `${o.title} package` })} className={field}>
                  <option value="none">None - normal room rates</option>
                  <option value="nightly">A price per room per night</option>
                  <option value="fixed">A set price for 5 or 7 nights</option>
                </select>
              </label>
              {o.pricing !== "none" && (
                <div className="mt-4 space-y-4">
                  <label className="block max-w-md">
                    <span className="eyebrow">Name on the bill</span>
                    <input value={o.label} onChange={(e) => update(o.key, { label: e.target.value })} className={field} required maxLength={80} />
                  </label>
                  {o.pricing === "nightly" ? (
                    <div className="flex flex-wrap items-end gap-6 text-sm">
                      <label>
                        <span className="eyebrow block">USD per night</span>
                        <input type="number" min={0} step="0.01" required value={o.price} onChange={(e) => update(o.key, { price: e.target.value })} className={money} />
                      </label>
                      <label>
                        <span className="eyebrow block">Max guests (empty = no limit)</span>
                        <input type="number" min={1} max={20} step={1} value={o.maxGuests} onChange={(e) => update(o.key, { maxGuests: e.target.value })} className={money} />
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={o.includesMeals} onChange={(e) => update(o.key, { includesMeals: e.target.checked })} />
                        Price includes the chosen meal plan
                      </label>
                      {!o.includesMeals && <p className="w-full text-xs text-muted">The meal plan the guest picks is added on top (its difference from Room Only).</p>}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {([5, 7] as const).map((n) => (
                        <div key={n}>
                          <p className="text-sm">{n} nights (total)</p>
                          <RateInputs label={`${o.title} ${n} nights`} value={o.fixed[n]} onChange={(v) => update(o.key, { fixed: { ...o.fixed, [n]: v } })} />
                        </div>
                      ))}
                      <p className="text-xs text-muted">Longer stays pay the normal nightly rate for the extra nights. If the normal rates come out cheaper, those apply.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </fieldset>
        ))}
        <button type="button" onClick={add} className={`${button} border-forest/30 hover:border-forest`}>
          + Add an offer
        </button>
      </div>
    </Section>
  );
}

// ---------- Extras ----------

function ExtraPrices({ extras, change }: { extras: ExtraRow[]; change?: Changes[ContentSection] }) {
  const state = useSection("extras");
  const [form, setForm] = useState(() => Object.fromEntries(extras.map((e) => [e.id, { price: String(e.price), description: e.description }])));

  return (
    <Section
      title="Extras"
      intro="Added in step 3 of the booking form. Items marked “free with Full Board” stay free for Full Board guests."
      change={change}
      state={state}
      onSave={() => state.save(form)}
    >
      <div className="divide-y divide-forest/10">
        {extras.map((e) => (
          <div key={e.id} className="grid items-end gap-4 py-4 md:grid-cols-[14rem_9rem_1fr]">
            <p className="font-medium">{e.name}</p>
            <label className="text-xs text-muted">
              <span className="block">USD {e.unit === "person-night" ? "per person / night" : "per booking"}</span>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={form[e.id].price}
                onChange={(ev) => setForm({ ...form, [e.id]: { ...form[e.id], price: ev.target.value } })}
                className={`${money} text-sm text-forest`}
              />
            </label>
            <label className="block text-xs text-muted">
              Note shown to guests
              <input
                value={form[e.id].description}
                onChange={(ev) => setForm({ ...form, [e.id]: { ...form[e.id], description: ev.target.value } })}
                className={`${field} text-sm text-forest`}
                maxLength={300}
              />
            </label>
          </div>
        ))}
      </div>
    </Section>
  );
}

// ---------- Experiences ----------

function ExperiencePrices({ experiences, change }: { experiences: ExperienceRow[]; change?: Changes[ContentSection] }) {
  const state = useSection("experiences");
  const [form, setForm] = useState(() =>
    Object.fromEntries(
      experiences.map((e) => [e.slug, { price: e.price, priceFrom: String(e.priceFrom), description: e.description, includes: e.includes.join("\n") }]),
    ),
  );
  const set = (slug: string, patch: Partial<(typeof form)[string]>) => setForm({ ...form, [slug]: { ...form[slug], ...patch } });

  return (
    <Section
      title="Experiences"
      intro="The booking price is what the booking form charges per person (or per kayak / boat ride / bike). The price label, description and list are what guests read."
      change={change}
      state={state}
      onSave={() => state.save(Object.fromEntries(Object.entries(form).map(([slug, f]) => [slug, { ...f, includes: f.includes.split("\n") }])))}
    >
      <div className="space-y-6">
        {experiences.map((e) => (
          <fieldset key={e.slug} className="border border-forest/10 p-5">
            <legend className="px-1 font-medium">{e.title}</legend>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="eyebrow">Price label</span>
                <input value={form[e.slug].price} onChange={(ev) => set(e.slug, { price: ev.target.value })} className={field} required maxLength={60} />
              </label>
              <label className="block">
                <span className="eyebrow">Booking price, USD per {e.perUnit ?? "person"}</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form[e.slug].priceFrom}
                  onChange={(ev) => set(e.slug, { priceFrom: ev.target.value })}
                  className={field}
                />
              </label>
              <label className="block md:col-span-2">
                <span className="eyebrow">Description</span>
                <textarea value={form[e.slug].description} onChange={(ev) => set(e.slug, { description: ev.target.value })} className={field} rows={3} required maxLength={1000} />
              </label>
              <label className="block md:col-span-2">
                <span className="eyebrow">What&apos;s included (one per line)</span>
                <textarea value={form[e.slug].includes} onChange={(ev) => set(e.slug, { includes: ev.target.value })} className={field} rows={3} />
              </label>
            </div>
          </fieldset>
        ))}
      </div>
    </Section>
  );
}
