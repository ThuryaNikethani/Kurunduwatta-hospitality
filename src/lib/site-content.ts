// The website's content (src/lib/cms.ts) in the visitor's language, for the public pages (server only).
//
// The default wording in src/data/placeholder.ts is in the dictionaries. Text that staff changed
// in the admin pages is translated automatically when that is switched on (src/lib/auto-translate.ts),
// and otherwise stays in English as they typed it. Reviews are shown as the
// guest wrote them, except the Google reviews the website starts with. Only text is changed here: slugs, ids, categories and prices stay the same.
import * as cms from "./cms";
import { stays as defaultStays } from "@/data/placeholder";
import { getSiteI18n } from "./i18n/site-server";
import type { Experience, Extra, HomeContent, Media, Offer, Review, Stay } from "./types";

type Tr = (text: string) => string;

async function translator(): Promise<Tr> {
  const { messageT } = await getSiteI18n();
  // Empty text stays empty; anything not in the dictionary stays in English
  return (text) => (text ? messageT(text) : text);
}

const media = <M extends Media | undefined>(m: M, tr: Tr): M => (m ? { ...m, alt: tr(m.alt) } : m);

async function stay(s: Stay, tr: Tr): Promise<Stay> {
  const { t } = await getSiteI18n();
  // The description is translated before the rates are written into it, so they are in the same language
  const template = defaultStays.find((d) => d.slug === s.slug)?.description;
  return {
    ...s,
    name: tr(s.name),
    summary: tr(s.summary),
    description: template ? tr(template).replace("{rates}", cms.rateText(s, t)) : tr(s.description),
    size: tr(s.size),
    bed: tr(s.bed),
    view: tr(s.view),
    amenities: s.amenities.map(tr),
    occupancyRates: s.occupancyRates?.map((r) => ({ ...r, label: tr(r.label) })),
    image: media(s.image, tr),
    photos: s.photos?.map((p) => media(p, tr)),
    rooms: s.rooms?.map((r) => ({ ...r, name: tr(r.name), image: media(r.image, tr), photos: r.photos?.map((p) => media(p, tr)) })),
  };
}

export async function getStays() {
  const tr = await translator();
  return Promise.all((await cms.getStays()).map((s) => stay(s, tr)));
}

export async function getStay(slug: string) {
  return (await getStays()).find((s) => s.slug === slug) ?? null;
}

// perUnit ("kayak") stays in English: it is a unit, shown through t(`per ${unit}`)
const experience = (e: Experience, tr: Tr): Experience => ({
  ...e,
  title: tr(e.title),
  summary: tr(e.summary),
  description: tr(e.description),
  duration: tr(e.duration),
  price: tr(e.price),
  includes: e.includes.map(tr),
  options: e.options?.map((o) => ({ ...o, label: tr(o.label) })),
  image: media(e.image, tr),
  wideImage: media(e.wideImage, tr),
});

export async function getExperiences() {
  const tr = await translator();
  return (await cms.getExperiences()).map((e) => experience(e, tr));
}

export async function getExperience(slug: string) {
  return (await getExperiences()).find((e) => e.slug === slug) ?? null;
}

const offer = (o: Offer, tr: Tr): Offer => ({
  ...o,
  title: tr(o.title),
  summary: tr(o.summary),
  saving: tr(o.saving),
  includes: o.includes.map(tr),
  validUntil: tr(o.validUntil),
  package: o.package && { ...o.package, label: tr(o.package.label) },
});

export async function getOffers() {
  const tr = await translator();
  return (await cms.getOffers()).map((o) => offer(o, tr));
}

export async function getFeaturedOffer() {
  const [tr, featured] = await Promise.all([translator(), cms.getFeaturedOffer()]);
  return featured && offer(featured, tr);
}

export async function getExtras(): Promise<Extra[]> {
  const tr = await translator();
  return (await cms.getExtras()).map((e) => ({ ...e, name: tr(e.name), description: tr(e.description) }));
}

export async function getMenu() {
  const tr = await translator();
  return (await cms.getMenu()).map((c) => ({ ...c, category: tr(c.category), items: c.items.map((i) => ({ ...i, name: tr(i.name), description: tr(i.description) })) }));
}

export async function getTreatments() {
  const tr = await translator();
  return (await cms.getTreatments()).map((x) => ({ ...x, name: tr(x.name), description: tr(x.description), duration: tr(x.duration), price: tr(x.price) }));
}

export async function getDestinations() {
  const tr = await translator();
  return (await cms.getDestinations()).map((d) => ({ ...d, name: tr(d.name), description: tr(d.description), distance: tr(d.distance) }));
}

const travel = (list: HomeContent["travelTimes"], tr: Tr) => list.map((x) => ({ ...x, from: tr(x.from), time: tr(x.time) }));
const facility = (list: HomeContent["facilities"], tr: Tr) => list.map((f) => ({ ...f, title: tr(f.title), text: tr(f.text) }));
const stat = (list: HomeContent["stats"], tr: Tr) => list.map((s) => ({ ...s, value: tr(s.value), label: tr(s.label) }));

export async function getTravelTimes() {
  const tr = await translator();
  return travel(await cms.getTravelTimes(), tr);
}

export async function getFaqs() {
  const tr = await translator();
  return (await cms.getFaqs()).map((f) => ({ ...f, question: tr(f.question), answer: tr(f.answer) }));
}

// The category stays in English (the gallery filters by it); its label is shown with t()
export async function getGallery() {
  const tr = await translator();
  return (await cms.getGallery()).map((g) => ({ ...g, label: tr(g.label) }));
}

export async function getFacilities() {
  const tr = await translator();
  return facility(await cms.getFacilities(), tr);
}

export async function getStats() {
  const tr = await translator();
  return stat(await cms.getStats(), tr);
}

export async function getHomepage(): Promise<HomeContent> {
  const tr = await translator();
  const h = await cms.getHomepage();
  return {
    ...h,
    hero: { ...h.hero, eyebrow: tr(h.hero.eyebrow), title: tr(h.hero.title) },
    intro: { eyebrow: tr(h.intro.eyebrow), title: tr(h.intro.title) },
    stats: stat(h.stats, tr),
    facilitiesTitle: tr(h.facilitiesTitle),
    facilities: facility(h.facilities, tr),
    headings: Object.fromEntries(
      Object.entries(h.headings).map(([key, x]) => [key, { eyebrow: tr(x.eyebrow), title: tr(x.title) }]),
    ) as HomeContent["headings"],
    highlights: h.highlights.map((x) => ({ ...x, title: tr(x.title), line: tr(x.line) })),
    galleryPhotos: h.galleryPhotos.map((x) => ({ ...x, label: tr(x.label) })),
    travelTimes: travel(h.travelTimes, tr),
    closing: { eyebrow: tr(h.closing.eyebrow), title: tr(h.closing.title), text: tr(h.closing.text) },
  };
}

// The Google reviews in src/data/placeholder.ts are in the dictionaries; a review a guest wrote on
// the website has no translation and stays as they wrote it. The origin is translated part by
// part: "Google review · Local Guide".
export async function getReviews(): Promise<Review[]> {
  const [list, tr] = await Promise.all([cms.getReviews(), translator()]);
  return list.map((r) => ({ ...r, title: tr(r.title), text: tr(r.text), origin: r.origin.split(" · ").map(tr).join(" · ") }));
}

// The Google rating is shown as it is
export const getGoogleRating = cms.getGoogleRating;
