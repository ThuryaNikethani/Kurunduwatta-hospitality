// Prices and offers changed in /admin/prices, the homepage and the restaurant menu (server only).
// Each section is saved as one row over the defaults in src/data/placeholder.ts;
// a section that was never changed (or was restored) uses the defaults.
import { cache } from "react";
import { getDb } from "./db";
import { experiences, extras, gallery, homepage, menu, stays } from "@/data/placeholder";
import { heroPositions, homeHeadingKeys, mealPlans, type Extra, type ExperienceOption, type HomeContent, type MealPlan, type MenuItem, type Offer, type PackageRule } from "./types";
import { activityHours, toMinutes, validTime } from "./activity-hours";

export type StayPrices = { rates: Record<MealPlan, number>; tiers?: Record<MealPlan, number>[] }; // tiers: one per occupancy tier, in order
// An extra or experience added in /admin/prices also carries the fields the website's own
// ones have in src/data/placeholder.ts (name, unit, photo...).
export type ExtraPrices = { price: number; description: string; name?: string; unit?: Extra["unit"]; freeOnFullBoard?: boolean };
export type ExperiencePrices = {
  price: string;
  priceFrom: number;
  description: string;
  includes: string[];
  title?: string;
  summary?: string;
  duration?: string;
  perUnit?: string;
  image?: string;
  // Booking times (sent together; missing in sections saved before they could be edited):
  slotMinutes?: number; // length of one booking; 0 = Reception arranges it (no time is booked)
  capacity?: number; // how many at the same time
  opens?: string; // "HH:MM"
  closes?: string;
  options?: ExperienceOption[]; // choices with their own price; priceFrom is then the lowest
};
export const MAX_ADDED = 20; // extras or experiences staff can add
// One section of the Dining page menu (e.g. "Breakfast: Sri Lankan"), edited in /admin/menu
export type MenuSection = { category: string; items: MenuItem[] };

export type SiteContent = {
  stays?: Record<string, StayPrices>;
  offers?: Offer[];
  extras?: Record<string, ExtraPrices>;
  experiences?: Record<string, ExperiencePrices>;
  homepage?: HomeContent;
  menu?: MenuSection[];
};
export type ContentSection = keyof SiteContent;
export const contentSections: ContentSection[] = ["stays", "offers", "extras", "experiences", "homepage", "menu"];

export class ContentError extends Error {}

// Read once per page render (loadSiteContent), or fresh each time (readSiteContent, e.g. just after
// a save). If the database can't be reached the defaults are shown.
export const loadSiteContent = cache(() => readSiteContent());

export async function readSiteContent(): Promise<SiteContent> {
  // The local database (PGlite) can't be shared by parallel build workers.
  if (process.env.NEXT_PHASE === "phase-production-build" && !process.env.DATABASE_URL) return {};
  try {
    const db = await getDb();
    const rows = await db.query<{ key: ContentSection; value: unknown }>("SELECT key, value FROM site_content");
    return Object.fromEntries(rows.filter((r) => contentSections.includes(r.key)).map((r) => [r.key, r.value]));
  } catch (error) {
    console.error("Loading saved prices failed", error);
    return {};
  }
}

export async function saveSiteContent(section: ContentSection, input: unknown, staffName: string) {
  const value = validators[section](input, await photoChoices());
  const db = await getDb();
  await db.query(
    `INSERT INTO site_content (key, value, updated_by, updated_at) VALUES ($1, $2::text::jsonb, $3, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()`,
    [section, JSON.stringify(value), staffName],
  );
}

// Who last changed each section, for the admin page.
export async function siteContentChanges() {
  const db = await getDb();
  const rows = await db.query<{ key: ContentSection; updatedBy: string; updatedAt: string }>(
    `SELECT key, updated_by AS "updatedBy", updated_at::text AS "updatedAt" FROM site_content`,
  );
  return Object.fromEntries(rows.map((r) => [r.key, { updatedBy: r.updatedBy, updatedAt: r.updatedAt }])) as Partial<
    Record<ContentSection, { updatedBy: string; updatedAt: string }>
  >;
}

// Back to the defaults in src/data/placeholder.ts.
export async function restoreSiteContent(section: ContentSection) {
  const db = await getDb();
  await db.query("DELETE FROM site_content WHERE key = $1", [section]);
}

// ---------- Checking what the admin page sends ----------

const MAX_PRICE = 100_000;

function price(value: unknown, what: string) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE) throw new ContentError(`Please enter a price from 0 to ${MAX_PRICE.toLocaleString("en-US")} for ${what}.`);
  return Math.round(n * 100) / 100;
}

function text(value: unknown, what: string, max: number, required = true) {
  const s = typeof value === "string" ? value.trim() : "";
  if (required && !s) throw new ContentError(`Please fill in ${what}.`);
  if (s.length > max) throw new ContentError(`Please keep ${what} under ${max} characters.`);
  return s;
}

function lines(value: unknown, what: string) {
  const list = (Array.isArray(value) ? value : []).map((l) => text(l, what, 200, false)).filter(Boolean);
  if (list.length > 15) throw new ContentError(`Please list up to 15 items for ${what}.`);
  return list;
}

function mealRates(value: unknown, what: string): Record<MealPlan, number> {
  const given = (value ?? {}) as Record<string, unknown>;
  return Object.fromEntries(mealPlans.map((m) => [m, price(given[m], `${what} (${m})`)])) as Record<MealPlan, number>;
}

// Keys of items staff added: "new:..." for new ones, an address for ones added before
function addedKeys(given: Record<string, unknown>, own: string[], what: string) {
  const keys = Object.keys(given).filter((k) => !own.includes(k) && (k.startsWith("new:") || /^[a-z0-9-]{1,60}$/.test(k)));
  if (keys.length > MAX_ADDED) throw new ContentError(`Please add up to ${MAX_ADDED} ${what}.`);
  return keys;
}

// The web address (slug / id) of an added item: kept if it has one, made from its name if new
function addressFor(key: string, name: string, used: Set<string>) {
  let address = key.startsWith("new:") ? slugify(name) : key;
  for (let n = 2; used.has(address); n++) address = `${slugify(name)}-${n}`;
  used.add(address);
  return address;
}

const slugify = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "offer";

function packageRule(value: unknown, title: string): PackageRule | undefined {
  const rule = (value ?? null) as Record<string, unknown> | null;
  if (!rule || !rule.type) return undefined;
  const label = text(rule.label, `the package name on the bill for "${title}"`, 80);
  if (rule.type === "nightly") {
    const maxGuests = rule.maxGuests === undefined || rule.maxGuests === null || rule.maxGuests === "" ? undefined : Number(rule.maxGuests);
    if (maxGuests !== undefined && (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 20)) {
      throw new ContentError(`Please enter a guest limit from 1 to 20 for "${title}", or leave it empty.`);
    }
    return { type: "nightly", label, price: price(rule.price, `"${title}"`), includesMeals: rule.includesMeals === true, ...(maxGuests ? { maxGuests } : {}) };
  }
  if (rule.type === "fixed") {
    const prices = (rule.prices ?? {}) as Record<string, unknown>;
    return { type: "fixed", label, prices: { 5: mealRates(prices[5], `"${title}" 5 nights`), 7: mealRates(prices[7], `"${title}" 7 nights`) } };
  }
  throw new ContentError(`Please choose how "${title}" is priced.`);
}

// Photos that come with the website (in /public/images). Staff can also pick their uploads.
export function siteImages() {
  const all = [
    homepage.hero.photo,
    ...homepage.highlights.map((h) => h.photo),
    ...gallery.map((g) => g.src),
    ...stays.flatMap((s) => [s.image.src, ...(s.photos ?? []).map((p) => p.src), ...(s.rooms ?? []).flatMap((r) => [r.image.src, ...(r.photos ?? []).map((p) => p.src)])]),
    ...experiences.flatMap((e) => [e.image.src, e.wideImage?.src]),
    ...menu.flatMap((c) => c.items.map((i) => i.image)),
  ];
  return [...new Set(all.filter((src): src is string => Boolean(src)))];
}

// Every photo staff can pick: their uploads (newest first), then the website's own.
export async function photoChoices() {
  const { listUploads } = await import("./photo-store");
  return [...(await listUploads()).map((p) => p.url), ...siteImages()];
}

// Photos the website shows right now, so an upload in use isn't deleted.
export async function photosInUse() {
  const saved = await loadSiteContent();
  const home = saved.homepage ?? homepage;
  return [
    home.hero.photo,
    ...home.highlights.map((h) => h.photo),
    ...home.galleryPhotos.map((g) => g.src),
    ...(saved.offers ?? []).map((o) => o.image ?? ""),
    ...Object.values(saved.experiences ?? {}).map((e) => e.image ?? ""),
    ...(saved.menu ?? []).flatMap((c) => c.items.map((i) => i.image ?? "")),
  ];
}

function photo(value: unknown, what: string, images: string[]) {
  if (typeof value !== "string" || !images.includes(value)) throw new ContentError(`Please choose a photo for ${what}.`);
  return value;
}

function list<T>(value: unknown, what: string, min: number, max: number, item: (raw: Record<string, unknown>, n: number) => T) {
  const items = Array.isArray(value) ? value : [];
  if (items.length < min || items.length > max) throw new ContentError(`Please have ${min} to ${max} items in ${what}.`);
  return items.map((raw, i) => item((raw ?? {}) as Record<string, unknown>, i + 1));
}

// An activity's choices with their own price, e.g. "15 min" USD 3 / "30 min" USD 5 (up to 8)
function experienceOptions(value: unknown, title: string): ExperienceOption[] {
  const list = Array.isArray(value) ? value : [];
  if (list.length > 8) throw new ContentError(`Please give ${title} up to 8 price options.`);
  return list.map((raw, i) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    const label = text(o.label, `the name of price option ${i + 1} for ${title}`, 40);
    const minutes = o.minutes === undefined || o.minutes === null || o.minutes === "" ? 0 : Number(o.minutes);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 600) throw new ContentError(`Please enter the minutes for "${label}" (${title}) as a whole number, or leave it empty.`);
    return { label, price: price(o.price, `"${label}" (${title})`), ...(minutes ? { minutes } : {}) };
  });
}

// When an activity can be booked: its length (0 = Reception arranges it), how many at once and its
// hours. Not sent (an older page) = the website's settings stay.
function bookingTimes(g: Record<string, unknown>, title: string, options: ExperienceOption[]): Partial<ExperiencePrices> {
  if (g.slotMinutes === undefined) return {};
  const slotMinutes = g.slotMinutes === "" || g.slotMinutes === null ? 0 : Number(g.slotMinutes);
  if (!Number.isInteger(slotMinutes) || slotMinutes < 0 || slotMinutes > 600) {
    throw new ContentError(`Please enter how long one booking of ${title} takes in whole minutes (0 if Reception arranges it).`);
  }
  if (!slotMinutes) return { slotMinutes: 0 };
  const capacity = Number(g.capacity);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 50) throw new ContentError(`Please enter how many can book ${title} at the same time (1 to 50).`);
  const opens = validTime(g.opens) ? g.opens : activityHours.outdoor.open;
  const closes = validTime(g.closes) ? g.closes : activityHours.outdoor.close;
  const longest = Math.max(slotMinutes, ...options.map((o) => o.minutes ?? slotMinutes));
  if (toMinutes(closes) - toMinutes(opens) < longest) throw new ContentError(`Please check the hours of ${title}: it closes before one booking (${longest} min) can finish.`);
  return { slotMinutes, capacity, opens, closes };
}

const validators: Record<ContentSection, (input: unknown, images: string[]) => unknown> = {
  // Only the prices change; the rooms and their Double / Triple / Family tiers stay as they are.
  stays(input) {
    const given = (input ?? {}) as Record<string, { rates?: unknown; tiers?: unknown[] }>;
    const out: Record<string, StayPrices> = {};
    for (const stay of stays) {
      const g = given[stay.slug];
      if (!g) throw new ContentError(`Prices for ${stay.name} are missing.`);
      if (stay.occupancyRates) {
        const tiers = stay.occupancyRates.map((t, i) => mealRates(g.tiers?.[i], `${stay.name} ${t.label}`));
        out[stay.slug] = { rates: tiers[0], tiers };
      } else {
        out[stay.slug] = { rates: mealRates(g.rates, stay.name) };
      }
    }
    return out;
  },

  // The whole list: offers can be edited, added and removed. Existing offers keep their
  // web address (slug) so links and past bookings still find them.
  offers(input, images) {
    const list = Array.isArray(input) ? input : [];
    if (list.length > 20) throw new ContentError("Please keep it to 20 offers or fewer.");
    if (list.filter((o) => (o as Record<string, unknown>)?.featured === true).length > 1) {
      throw new ContentError("Only one offer can be featured on the homepage at a time.");
    }
    const used = new Set<string>();
    return list.map((raw): Offer => {
      const o = (raw ?? {}) as Record<string, unknown>;
      const title = text(o.title, "the offer name", 100);
      let slug = typeof o.slug === "string" && /^[a-z0-9-]{1,60}$/.test(o.slug) ? o.slug : slugify(title);
      for (let n = 2; used.has(slug); n++) slug = `${slugify(title)}-${n}`;
      used.add(slug);
      const rule = packageRule(o.package, title);
      const featuredUntil = typeof o.featuredUntil === "string" ? o.featuredUntil.trim() : "";
      if (featuredUntil && (!/^\d{4}-\d{2}-\d{2}$/.test(featuredUntil) || Number.isNaN(Date.parse(featuredUntil)))) {
        throw new ContentError(`Please choose a valid "show until" date for "${title}", or leave it empty.`);
      }
      const image = o.image ? photo(o.image, `"${title}"`, images) : "";
      return {
        slug,
        title,
        summary: text(o.summary, `the description of "${title}"`, 400),
        saving: text(o.saving, `the price label of "${title}"`, 60),
        includes: lines(o.includes, `"${title}"`),
        validUntil: text(o.validUntil, `the note of "${title}"`, 100, false),
        ...(rule ? { package: rule } : {}),
        ...(o.featured === true ? { featured: true } : {}),
        ...(featuredUntil ? { featuredUntil } : {}),
        ...(image ? { image } : {}),
      };
    });
  },

  // The website's own extras (prices and notes), then any staff added. A new one is sent with a
  // key starting "new:" and gets its address (id) from its name; added ones keep theirs.
  extras(input) {
    const given = (input ?? {}) as Record<string, Record<string, unknown>>;
    const own: [string, ExtraPrices][] = extras.map((e) => [
      e.id,
      {
        price: price(given[e.id]?.price, e.name),
        description: text(given[e.id]?.description, `the note for ${e.name}`, 300, false),
        // staff can switch "free with Full Board" on or off; not sent = keep the website's setting
        ...(typeof given[e.id]?.freeOnFullBoard === "boolean" ? { freeOnFullBoard: given[e.id].freeOnFullBoard as boolean } : {}),
      },
    ]);
    const added = addedKeys(given, extras.map((e) => e.id), "extras");
    const used = new Set(extras.map((e) => e.id));
    return Object.fromEntries([
      ...own,
      ...added.map((key): [string, ExtraPrices] => {
        const g = given[key];
        const name = text(g.name, "the name of the new extra", 60);
        const unit = g.unit === "person-night" || g.unit === "person-meal" || g.unit === "stay" ? g.unit : null;
        if (!unit) throw new ContentError(`Please choose how "${name}" is charged.`);
        return [
          addressFor(key, name, used),
          {
            name,
            unit,
            price: price(g.price, name),
            description: text(g.description, `the note for ${name}`, 300, false),
            ...(g.freeOnFullBoard === true ? { freeOnFullBoard: true } : {}),
          },
        ];
      }),
    ]);
  },

  // The website's own experiences (prices and text), then any staff added (see extras above).
  experiences(input, images) {
    const given = (input ?? {}) as Record<string, Record<string, unknown>>;
    const own = experiences.map((e): [string, ExperiencePrices] => {
      const g = given[e.slug] ?? {};
      const options = experienceOptions(g.options, e.title);
      return [
        e.slug,
        {
          price: text(g.price, `the price label of ${e.title}`, 60),
          priceFrom: options.length ? Math.min(...options.map((o) => o.price)) : price(g.priceFrom, e.title),
          description: text(g.description, `the description of ${e.title}`, 1000),
          includes: lines(g.includes, e.title),
          ...(g.options !== undefined ? { options } : {}),
          ...bookingTimes(g, e.title, options),
        },
      ];
    });
    const added = addedKeys(given, experiences.map((e) => e.slug), "experiences");
    const used = new Set(experiences.map((e) => e.slug));
    return Object.fromEntries([
      ...own,
      ...added.map((key): [string, ExperiencePrices] => {
        const g = given[key];
        const title = text(g.title, "the name of the new experience", 100);
        const perUnit = text(g.perUnit, `"priced per" for ${title}`, 30, false).toLowerCase();
        const options = experienceOptions(g.options, title);
        return [
          addressFor(key, title, used),
          {
            title,
            summary: text(g.summary, `the short description of ${title}`, 300),
            duration: text(g.duration, `how long ${title} takes`, 60),
            image: photo(g.image, title, images),
            price: text(g.price, `the price label of ${title}`, 60),
            priceFrom: options.length ? Math.min(...options.map((o) => o.price)) : price(g.priceFrom, title),
            description: text(g.description, `the description of ${title}`, 1000),
            includes: lines(g.includes, title),
            ...(perUnit && perUnit !== "person" ? { perUnit } : {}),
            ...(options.length ? { options } : {}),
            ...bookingTimes(g, title, options),
          },
        ];
      }),
    ]);
  },

  homepage(input, images): HomeContent {
    const h = (input ?? {}) as Record<string, Record<string, unknown>>;
    const heading = (raw: unknown, what: string) => {
      const g = (raw ?? {}) as Record<string, unknown>;
      return { eyebrow: text(g.eyebrow, `the small title above ${what}`, 60, false), title: text(g.title, `the title of ${what}`, 120) };
    };
    const position = String(h.hero?.photoPosition ?? "");
    if (!heroPositions.some((p) => p.value === position)) throw new ContentError("Please choose which part of the top photo to show.");
    const headings = (h.headings ?? {}) as Record<string, unknown>;
    return {
      hero: { ...heading(h.hero, "the top of the page"), photo: photo(h.hero?.photo, "the top of the page", images), photoPosition: position },
      intro: heading(h.intro, "the welcome section"),
      stats: list(h.stats, "the welcome numbers", 2, 8, (s, n) => ({
        value: text(s.value, `number ${n} in the welcome section`, 12),
        label: text(s.label, `the words under number ${n}`, 60),
      })),
      facilitiesTitle: text(h.facilitiesTitle, "the title of the facilities strip", 60, false),
      facilities: list(h.facilities, "the facilities strip", 1, 12, (f, n) => ({
        title: text(f.title, `facility ${n}`, 40),
        text: text(f.text, `the line under facility ${n}`, 60, false),
      })),
      headings: Object.fromEntries(homeHeadingKeys.map((k) => [k, heading(headings[k], `the ${k} section`)])) as HomeContent["headings"],
      highlights: list(h.highlights, "Dining and Wellness", 2, 2, (t, n) => ({
        title: text(t.title, n === 1 ? "the Dining tile" : "the Wellness tile", 40),
        line: text(t.line, `the line on ${n === 1 ? "the Dining tile" : "the Wellness tile"}`, 80, false),
        photo: photo(t.photo, n === 1 ? "the Dining tile" : "the Wellness tile", images),
      })),
      galleryPhotos: list(h.galleryPhotos, "the gallery row", 3, 12, (g, n) => ({
        label: text(g.label, `the name of gallery photo ${n}`, 60),
        src: photo(g.src, `gallery photo ${n}`, images),
      })),
      travelTimes: list(h.travelTimes, "the travel times", 1, 8, (t, n) => ({
        from: text(t.from, `place ${n} in the travel times`, 60),
        time: text(t.time, `the distance for place ${n}`, 60),
      })),
      closing: { ...heading(h.closing, "the closing banner"), text: text(h.closing?.text, "the closing banner text", 200, false) },
    };
  },

  // The whole Dining page menu: sections and their dishes can be edited, added, removed and
  // reordered. A price written as "USD 12.00" in a description also goes on the guest order list.
  menu(input, images): MenuSection[] {
    return list(input, "the menu", 1, 40, (c, n) => {
      const category = text(c.category, `the name of menu section ${n}`, 60);
      return {
        category,
        items: list(c.items, `"${category}"`, 1, 40, (i, m) => {
          const name = text(i.name, `dish ${m} in "${category}"`, 100);
          const image = i.image ? photo(i.image, `"${name}"`, images) : "";
          return {
            name,
            description: text(i.description, `the description of "${name}"`, 600, false),
            ...(image ? { image } : {}),
          };
        }),
      };
    });
  },
};
