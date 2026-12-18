"use client";

import { useState } from "react";
import { mealPlans, type Extra, type MealPlan, type Offer } from "@/lib/types";
import { mealPlanLabels } from "@/lib/pricing";
import type { ContentSection } from "@/lib/content-store";
import { useAdminT } from "@/components/admin/AdminLanguage";

// The labels follow the staff language; the website text staff type here stays in English.
const unitLabels: Record<Extra["unit"], string> = { stay: "per booking", "person-night": "per person / night", "person-meal": "per person / meal" };
import { PhotoPicker, Section, button, field, useSection, type Changes } from "./ContentSection";

type Rates = Record<MealPlan, number>;
type StayRow = { slug: string; name: string; rates: Rates; tiers?: { label: string; rates: Rates }[] };
type ExtraRow = { id: string; name: string; unit: Extra["unit"]; price: number; description: string; freeOnFullBoard: boolean; added: boolean };
type ExperienceRow = {
  slug: string;
  title: string;
  perUnit?: string;
  price: string;
  priceFrom: number;
  description: string;
  includes: string[];
  summary: string;
  duration: string;
  image: string;
  added: boolean; // added by staff (can be removed); the others are the website's own
  options: { label: string; price: number; minutes?: number }[];
  slotMinutes: number; // 0 = not booked for a time: Reception arranges it
  capacity: number;
  opens: string;
  closes: string;
};

type Props = { stays: StayRow[]; offers: Offer[]; extras: ExtraRow[]; experiences: ExperienceRow[]; changes: Changes; images: string[] };

const money = "w-24 border-b border-forest/25 bg-transparent py-1 text-right outline-none focus:border-leaf-deep";

// Number fields are kept as typed text and checked on the server.
type RateText = Record<MealPlan, string>;
const toText = (rates: Rates): RateText => Object.fromEntries(mealPlans.map((m) => [m, String(rates[m])])) as RateText;

export default function PricesEditor({ stays, offers, extras, experiences, changes, images }: Props) {
  return (
    <div className="space-y-12">
      <StayPrices stays={stays} change={changes.stays} />
      <OfferEditor offers={offers} change={changes.offers} images={images} />
      <ExtraPrices extras={extras} change={changes.extras} />
      <ExperiencePrices experiences={experiences} change={changes.experiences} images={images} />
    </div>
  );
}

function RateInputs({ value, onChange, label }: { value: RateText; onChange: (v: RateText) => void; label: string }) {
  const { t } = useAdminT();
  return (
    <div className="flex flex-wrap gap-4">
      {mealPlans.map((m) => (
        <label key={m} className="text-xs text-muted">
          <span className="block" title={t(mealPlanLabels[m])}>{m}</span>
          <input
            type="number"
            min={0}
            step="0.01"
            required
            aria-label={`${label} ${t(mealPlanLabels[m])}`}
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
  const { t } = useAdminT();
  const [form, setForm] = useState(() =>
    Object.fromEntries(stays.map((s) => [s.slug, { rates: toText(s.rates), tiers: s.tiers?.map((tier) => toText(tier.rates)) }])),
  );

  return (
    <Section
      title={t("Room rates")}
      intro={t(
        "Nightly rate per room for each meal plan: RO Room Only, BB Bed & Breakfast (the “from” price on the website), HB Half Board, FB Full Board. Cottages are priced by the number of guests. The rates written in each room's description update too.",
      )}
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
                        setForm({ ...form, [stay.slug]: { ...form[stay.slug], tiers: form[stay.slug].tiers!.map((x, j) => (j === i ? v : x)) } })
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
  featured: boolean;
  featuredUntil: string;
  image: string;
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
    featured: o.featured ?? false,
    featuredUntil: o.featuredUntil ?? "",
    image: o.image ?? "",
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
    featured: f.featured,
    featuredUntil: f.featuredUntil,
    image: f.image,
  };
}

function OfferEditor({ offers, change, images }: { offers: Offer[]; change?: Changes[ContentSection]; images: string[] }) {
  const state = useSection("offers");
  const { t } = useAdminT();
  const [list, setList] = useState(() => offers.map(toForm));

  const update = (key: number, patch: Partial<OfferForm>) => setList(list.map((o) => (o.key === key ? { ...o, ...patch } : o)));
  // Only one offer is announced at a time: featuring one switches the others off.
  const feature = (key: number, featured: boolean) =>
    setList(list.map((o) => (o.key === key ? { ...o, featured } : featured ? { ...o, featured: false } : o)));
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
    if (window.confirm(t("Remove \"{name}\"? It disappears from the website when you save.", { name: o.title || t("this offer") }))) setList(list.filter((x) => x.key !== o.key));
  };

  return (
    <Section
      title={t("Offers & packages")}
      intro={t(
        "Shown on the Offers page and the homepage, in this order. “Booking price” sets what the booking form charges when a guest books the offer; without one, the normal room rates apply. Tick “Feature on homepage” to announce one offer in a strip at the top of every page and a popup on the homepage.",
      )}
      change={change}
      state={state}
      onSave={() => state.save(list.map(fromForm))}
    >
      <div className="space-y-6">
        {list.map((o, i) => (
          <fieldset key={o.key} className="border border-forest/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-2xl">
                {o.title || t("New offer")}
                {o.featured && <span className="ml-3 rounded-full bg-amber px-2 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-[0.15em]">{t("Featured")}</span>}
              </h3>
              <div className="flex gap-2">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className={`${button} border-forest/20`} aria-label={t("Move up")}>↑</button>
                <button type="button" disabled={i === list.length - 1} onClick={() => move(i, 1)} className={`${button} border-forest/20`} aria-label={t("Move down")}>↓</button>
                <button type="button" onClick={() => remove(o)} className={`${button} border-amber-deep/40 text-amber-deep hover:border-amber-deep`}>{t("Remove")}</button>
              </div>
            </div>
            <div className="mt-2 grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="eyebrow">{t("Offer name")}</span>
                <input value={o.title} onChange={(e) => update(o.key, { title: e.target.value })} className={field} required maxLength={100} />
              </label>
              <label className="block">
                <span className="eyebrow">{t("Price label (e.g. $325 per couple / night)")}</span>
                <input value={o.saving} onChange={(e) => update(o.key, { saving: e.target.value })} className={field} required maxLength={60} />
              </label>
              <label className="block md:col-span-2">
                <span className="eyebrow">{t("Description")}</span>
                <textarea value={o.summary} onChange={(e) => update(o.key, { summary: e.target.value })} className={field} rows={2} required maxLength={400} />
              </label>
              <label className="block">
                <span className="eyebrow">{t("What's included (one per line)")}</span>
                <textarea value={o.includes} onChange={(e) => update(o.key, { includes: e.target.value })} className={field} rows={5} />
              </label>
              <label className="block">
                <span className="eyebrow">{t("Note (e.g. Advance reservation required)")}</span>
                <input value={o.validUntil} onChange={(e) => update(o.key, { validUntil: e.target.value })} className={field} maxLength={100} />
              </label>
            </div>

            <div className="mt-6 space-y-4 border-t border-forest/10 pt-4">
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={o.featured} onChange={(e) => feature(o.key, e.target.checked)} />
                {t("Feature on homepage (strip at the top of every page + homepage popup)")}
              </label>
              {o.featured && (
                <div className="grid gap-5 md:grid-cols-2">
                  <label className="block">
                    <span className="eyebrow">{t("Show until (empty = until you untick it)")}</span>
                    <input type="date" value={o.featuredUntil} onChange={(e) => update(o.key, { featuredUntil: e.target.value })} className={field} />
                  </label>
                  <PhotoPicker label={t("Photo in the popup (optional)")} value={o.image} images={images} optional onChange={(image) => update(o.key, { image })} />
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-forest/10 pt-4">
              <label className="block max-w-md">
                <span className="eyebrow">{t("Booking price")}</span>
                <select value={o.pricing} onChange={(e) => update(o.key, { pricing: e.target.value as Pricing, label: o.label || `${o.title} package` })} className={field}>
                  <option value="none">{t("None - normal room rates")}</option>
                  <option value="nightly">{t("A price per room per night")}</option>
                  <option value="fixed">{t("A set price for 5 or 7 nights")}</option>
                </select>
              </label>
              {o.pricing !== "none" && (
                <div className="mt-4 space-y-4">
                  <label className="block max-w-md">
                    <span className="eyebrow">{t("Name on the bill")}</span>
                    <input value={o.label} onChange={(e) => update(o.key, { label: e.target.value })} className={field} required maxLength={80} />
                  </label>
                  {o.pricing === "nightly" ? (
                    <div className="flex flex-wrap items-end gap-6 text-sm">
                      <label>
                        <span className="eyebrow block">{t("USD per night")}</span>
                        <input type="number" min={0} step="0.01" required value={o.price} onChange={(e) => update(o.key, { price: e.target.value })} className={money} />
                      </label>
                      <label>
                        <span className="eyebrow block">{t("Max guests (empty = no limit)")}</span>
                        <input type="number" min={1} max={20} step={1} value={o.maxGuests} onChange={(e) => update(o.key, { maxGuests: e.target.value })} className={money} />
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" checked={o.includesMeals} onChange={(e) => update(o.key, { includesMeals: e.target.checked })} />
                        {t("Price includes the chosen meal plan")}
                      </label>
                      {!o.includesMeals && <p className="w-full text-xs text-muted">{t("The meal plan the guest picks is added on top (its difference from Room Only).")}</p>}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {([5, 7] as const).map((n) => (
                        <div key={n}>
                          <p className="text-sm">{t("{count} nights (total)", { count: n })}</p>
                          <RateInputs label={`${o.title} ${t("{count} nights", { count: n })}`} value={o.fixed[n]} onChange={(v) => update(o.key, { fixed: { ...o.fixed, [n]: v } })} />
                        </div>
                      ))}
                      <p className="text-xs text-muted">{t("Longer stays pay the normal nightly rate for the extra nights. If the normal rates come out cheaper, those apply.")}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </fieldset>
        ))}
        <button type="button" onClick={add} className={`${button} border-forest/30 hover:border-forest`}>
          + {t("Add an offer")}
        </button>
      </div>
    </Section>
  );
}

// ---------- Extras ----------

// Each row keeps a key: the extra's id, or "new:<n>" for one added on this page (the server
// gives it an id from its name). Only extras staff added can be removed.
type ExtraForm = { key: string; name: string; unit: Extra["unit"]; price: string; description: string; freeOnFullBoard: boolean; added: boolean };
let newRow = 0;
const newRowKey = () => `new:${Date.now()}-${++newRow}`;

function ExtraPrices({ extras, change }: { extras: ExtraRow[]; change?: Changes[ContentSection] }) {
  const state = useSection("extras");
  const { t } = useAdminT();
  const [list, setList] = useState<ExtraForm[]>(() =>
    extras.map((e) => ({ key: e.id, name: e.name, unit: e.unit, price: String(e.price), description: e.description, freeOnFullBoard: e.freeOnFullBoard, added: e.added })),
  );
  const update = (key: string, patch: Partial<ExtraForm>) => setList(list.map((e) => (e.key === key ? { ...e, ...patch } : e)));
  const add = () => setList([...list, { key: newRowKey(), name: "", unit: "stay", price: "", description: "", freeOnFullBoard: false, added: true }]);
  const remove = (e: ExtraForm) => {
    if (window.confirm(t("Remove \"{name}\"? It disappears from the booking form when you save.", { name: e.name || t("this extra") }))) setList(list.filter((x) => x.key !== e.key));
  };

  return (
    <Section
      title={t("Extras")}
      intro={t("Added in step 3 of the booking form. Items marked “free with Full Board” stay free for Full Board guests.")}
      change={change}
      state={state}
      onSave={() =>
        state.save(
          Object.fromEntries(
            list.map((e) => [e.key, e.added ? { name: e.name, unit: e.unit, price: e.price, description: e.description, freeOnFullBoard: e.freeOnFullBoard } : { price: e.price, description: e.description, freeOnFullBoard: e.freeOnFullBoard }]),
          ),
        )
      }
    >
      <div className="divide-y divide-forest/10">
        {list.map((e) =>
          e.added ? (
            <fieldset key={e.key} className="space-y-4 py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-2xl">{e.name || t("New extra")}</h3>
                <button type="button" onClick={() => remove(e)} className={`${button} border-amber-deep/40 text-amber-deep hover:border-amber-deep`}>
                  {t("Remove")}
                </button>
              </div>
              <div className="grid items-end gap-5 md:grid-cols-[1fr_12rem_9rem]">
                <label className="block">
                  <span className="eyebrow">{t("Name")}</span>
                  <input value={e.name} onChange={(ev) => update(e.key, { name: ev.target.value })} className={field} required maxLength={60} />
                </label>
                <label className="block">
                  <span className="eyebrow">{t("Charged")}</span>
                  <select value={e.unit} onChange={(ev) => update(e.key, { unit: ev.target.value as ExtraForm["unit"] })} className={field}>
                    <option value="stay">{t("Per booking")}</option>
                    <option value="person-night">{t("Per person / night")}</option>
                    <option value="person-meal">{t("Per person / meal (ordered during the stay)")}</option>
                  </select>
                </label>
                <label className="block">
                  <span className="eyebrow">{t("Price, USD")}</span>
                  <input type="number" min={0} step="0.01" required value={e.price} onChange={(ev) => update(e.key, { price: ev.target.value })} className={field} />
                </label>
                <label className="block md:col-span-3">
                  <span className="eyebrow">{t("Note shown to guests")}</span>
                  <input value={e.description} onChange={(ev) => update(e.key, { description: ev.target.value })} className={field} maxLength={300} />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={e.freeOnFullBoard} onChange={(ev) => update(e.key, { freeOnFullBoard: ev.target.checked })} />
                {t("Free with Full Board")}
              </label>
            </fieldset>
          ) : (
            <div key={e.key} className="grid items-end gap-4 py-4 md:grid-cols-[14rem_9rem_1fr]">
              <p className="font-medium">{e.name}</p>
              <label className="text-xs text-muted">
                <span className="block">USD {t(unitLabels[e.unit])}</span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={e.price}
                  onChange={(ev) => update(e.key, { price: ev.target.value })}
                  className={`${money} text-sm text-forest`}
                />
              </label>
              <label className="block text-xs text-muted">
                {t("Note shown to guests")}
                <input
                  value={e.description}
                  onChange={(ev) => update(e.key, { description: ev.target.value })}
                  className={`${field} text-sm text-forest`}
                  maxLength={300}
                />
              </label>
              <label className="flex items-center gap-2 text-sm md:col-span-3">
                <input type="checkbox" checked={e.freeOnFullBoard} onChange={(ev) => update(e.key, { freeOnFullBoard: ev.target.checked })} />
                {t("Free with Full Board")}
              </label>
            </div>
          ),
        )}
      </div>
      <button type="button" onClick={add} className={`${button} mt-4 border-forest/30 hover:border-forest`}>
        + {t("Add an extra")}
      </button>
    </Section>
  );
}

// ---------- Experiences ----------

type ExperienceForm = {
  key: string;
  title: string;
  perUnit: string;
  price: string;
  priceFrom: string;
  description: string;
  includes: string;
  summary: string;
  duration: string;
  image: string;
  added: boolean;
  options: { label: string; price: string; minutes: string }[];
  slotMinutes: string;
  capacity: string;
  opens: string;
  closes: string;
};

function ExperiencePrices({ experiences, change, images }: { experiences: ExperienceRow[]; change?: Changes[ContentSection]; images: string[] }) {
  const state = useSection("experiences");
  const { t } = useAdminT();
  const [list, setList] = useState<ExperienceForm[]>(() =>
    experiences.map((e) => ({
      key: e.slug,
      title: e.title,
      perUnit: e.perUnit ?? "",
      price: e.price,
      priceFrom: String(e.priceFrom),
      description: e.description,
      includes: e.includes.join("\n"),
      summary: e.summary,
      duration: e.duration,
      image: e.image,
      added: e.added,
      options: e.options.map((o) => ({ label: o.label, price: String(o.price), minutes: o.minutes ? String(o.minutes) : "" })),
      slotMinutes: e.slotMinutes ? String(e.slotMinutes) : "",
      capacity: String(e.capacity),
      opens: e.opens,
      closes: e.closes,
    })),
  );
  const set = (key: string, patch: Partial<ExperienceForm>) => setList(list.map((e) => (e.key === key ? { ...e, ...patch } : e)));
  const add = () =>
    setList([
      ...list,
      {
        key: newRowKey(),
        title: "",
        perUnit: "",
        price: "",
        priceFrom: "",
        description: "",
        includes: "",
        summary: "",
        duration: "",
        image: "",
        added: true,
        options: [],
        slotMinutes: "",
        capacity: "1",
        opens: "08:00",
        closes: "17:00",
      },
    ]);
  const remove = (e: ExperienceForm) => {
    if (window.confirm(t("Remove \"{name}\"? Its page disappears from the website when you save.", { name: e.title || t("this experience") }))) setList(list.filter((x) => x.key !== e.key));
  };
  const setOption = (e: ExperienceForm, i: number, patch: Partial<ExperienceForm["options"][number]>) =>
    set(e.key, { options: e.options.map((o, j) => (j === i ? { ...o, ...patch } : o)) });
  const toSave = (e: ExperienceForm) => {
    const prices = {
      price: e.price,
      // with price options the lowest option price is the "from" price
      priceFrom: e.options.length ? "0" : e.priceFrom,
      description: e.description,
      includes: e.includes.split("\n"),
      options: e.options,
      slotMinutes: e.slotMinutes,
      capacity: e.capacity,
      opens: e.opens,
      closes: e.closes,
    };
    return e.added ? { ...prices, title: e.title, summary: e.summary, duration: e.duration, perUnit: e.perUnit, image: e.image } : prices;
  };

  return (
    <Section
      title={t("Experiences")}
      intro={t(
        "The booking price is what the booking form charges per person (or per kayak / boat ride / bike). The price label, description and list are what guests read. A new experience gets its own page on the website and can be added in the booking form.",
      )}
      change={change}
      state={state}
      onSave={() => state.save(Object.fromEntries(list.map((e) => [e.key, toSave(e)])))}
    >
      <div className="space-y-6">
        {list.map((e) => (
          <fieldset key={e.key} className="border border-forest/10 p-5">
            {e.added ? (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-2xl">{e.title || t("New experience")}</h3>
                <button type="button" onClick={() => remove(e)} className={`${button} border-amber-deep/40 text-amber-deep hover:border-amber-deep`}>
                  {t("Remove")}
                </button>
              </div>
            ) : (
              <legend className="px-1 font-medium">{e.title}</legend>
            )}
            <div className="grid gap-5 md:grid-cols-2">
              {e.added && (
                <>
                  <label className="block">
                    <span className="eyebrow">{t("Name")}</span>
                    <input value={e.title} onChange={(ev) => set(e.key, { title: ev.target.value })} className={field} required maxLength={100} />
                  </label>
                  <label className="block">
                    <span className="eyebrow">{t("How long (e.g. 2 hours)")}</span>
                    <input value={e.duration} onChange={(ev) => set(e.key, { duration: ev.target.value })} className={field} required maxLength={60} />
                  </label>
                  <label className="block md:col-span-2">
                    <span className="eyebrow">{t("Short description (on the cards)")}</span>
                    <input value={e.summary} onChange={(ev) => set(e.key, { summary: ev.target.value })} className={field} required maxLength={300} />
                  </label>
                  <label className="block">
                    <span className="eyebrow">{t("Priced per (empty = person, e.g. kayak)")}</span>
                    <input value={e.perUnit} onChange={(ev) => set(e.key, { perUnit: ev.target.value })} className={field} maxLength={30} />
                  </label>
                  <PhotoPicker label={t("Photo")} value={e.image} images={images} onChange={(image) => set(e.key, { image })} />
                </>
              )}
              <label className="block">
                <span className="eyebrow">{t("Price label")}</span>
                <input value={e.price} onChange={(ev) => set(e.key, { price: ev.target.value })} className={field} required maxLength={60} />
              </label>
              {e.options.length ? (
                <p className="self-end text-sm text-muted">{t("Charged by the price options below.")}</p>
              ) : (
                <label className="block">
                  <span className="eyebrow">{t("Booking price, USD per {unit}", { unit: e.perUnit.trim() || t("person") })}</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={e.priceFrom}
                    onChange={(ev) => set(e.key, { priceFrom: ev.target.value })}
                    className={field}
                  />
                </label>
              )}
              <div className="md:col-span-2">
                <span className="eyebrow">{t("Price options (e.g. 15 min / 30 min, single / double kayak)")}</span>
                <p className="mt-1 text-sm text-muted">
                  {t("Guests choose one when booking or on the QR page, and Reception on the till. Leave the minutes empty if it takes the usual time.")}
                </p>
                <div className="mt-2 space-y-2">
                  {e.options.map((o, i) => (
                    <div key={i} className="flex flex-wrap items-end gap-2">
                      <label className="block min-w-40 flex-1">
                        <span className="text-xs text-muted">{t("Option name")}</span>
                        <input value={o.label} onChange={(ev) => setOption(e, i, { label: ev.target.value })} className={field} required maxLength={40} />
                      </label>
                      <label className="block w-28">
                        <span className="text-xs text-muted">{t("Price, USD")}</span>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          required
                          value={o.price}
                          onChange={(ev) => setOption(e, i, { price: ev.target.value })}
                          className={field}
                        />
                      </label>
                      <label className="block w-28">
                        <span className="text-xs text-muted">{t("Minutes")}</span>
                        <input
                          type="number"
                          min={0}
                          max={600}
                          step={1}
                          value={o.minutes}
                          onChange={(ev) => setOption(e, i, { minutes: ev.target.value })}
                          className={field}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => set(e.key, { options: e.options.filter((_, j) => j !== i) })}
                        className={`${button} border-amber-deep/40 text-amber-deep hover:border-amber-deep`}
                      >
                        {t("Remove")}
                      </button>
                    </div>
                  ))}
                  {e.options.length < 8 && (
                    <button
                      type="button"
                      onClick={() => set(e.key, { options: [...e.options, { label: "", price: "", minutes: "" }] })}
                      className={`${button} border-forest/30 hover:border-forest`}
                    >
                      + {t("Add a price option")}
                    </button>
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-4 md:col-span-2">
                <label className="block">
                  <span className="eyebrow">{t("Booked for a time: minutes")}</span>
                  <input
                    type="number"
                    min={0}
                    max={600}
                    step={1}
                    value={e.slotMinutes}
                    onChange={(ev) => set(e.key, { slotMinutes: ev.target.value })}
                    className={field}
                    placeholder={t("Empty = Reception arranges it")}
                  />
                </label>
                {Number(e.slotMinutes) > 0 && (
                  <>
                    <label className="block">
                      <span className="eyebrow">{t("How many at the same time")}</span>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        step={1}
                        required
                        value={e.capacity}
                        onChange={(ev) => set(e.key, { capacity: ev.target.value })}
                        className={field}
                      />
                    </label>
                    <label className="block">
                      <span className="eyebrow">{t("Opens")}</span>
                      <input type="time" step={1800} required value={e.opens} onChange={(ev) => set(e.key, { opens: ev.target.value })} className={field} />
                    </label>
                    <label className="block">
                      <span className="eyebrow">{t("Closes")}</span>
                      <input type="time" step={1800} required value={e.closes} onChange={(ev) => set(e.key, { closes: ev.target.value })} className={field} />
                    </label>
                  </>
                )}
              </div>
              <label className="block md:col-span-2">
                <span className="eyebrow">{t("Description")}</span>
                <textarea value={e.description} onChange={(ev) => set(e.key, { description: ev.target.value })} className={field} rows={3} required maxLength={1000} />
              </label>
              <label className="block md:col-span-2">
                <span className="eyebrow">{t("What's included (one per line)")}</span>
                <textarea value={e.includes} onChange={(ev) => set(e.key, { includes: ev.target.value })} className={field} rows={3} />
              </label>
            </div>
          </fieldset>
        ))}
        <button type="button" onClick={add} className={`${button} border-forest/30 hover:border-forest`}>
          + {t("Add an experience")}
        </button>
      </div>
    </Section>
  );
}
