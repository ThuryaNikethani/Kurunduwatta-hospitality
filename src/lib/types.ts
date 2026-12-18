// Content models - these mirror the schemas the headless CMS will expose.

export type Media = {
  src: string;
  alt: string;
  position?: string; // which part of the photo to keep when it is cropped, e.g. "object-top"
};

export const mealPlans = ["RO", "BB", "HB", "FB"] as const;
export type MealPlan = (typeof mealPlans)[number];

export type Stay = {
  slug: string;
  name: string;
  category: "villa" | "suite" | "room" | "cottage";
  summary: string;
  description: string;
  guests: number;
  size: string;
  bed: string;
  view: string;
  priceFrom: number; // Bed & Breakfast rate, shown as the "from" price
  rates: Record<MealPlan, number>; // nightly rate for each meal plan (for occupancy-priced stays: the lowest tier)
  // Price by party size, e.g. a cottage at the Double rate for 2, Triple for 3, Family for 4.
  occupancyRates?: { guests: number; label: string; rates: Record<MealPlan, number> }[];
  amenities: string[];
  image: Media; // main photo (cards and the top of the room page)
  photos?: Media[]; // more photos for the room page
  rooms?: { name: string; image: Media; photos?: Media[] }[]; // separate photo sections, e.g. one per room or area
};

// One way to book an activity, with its own price (and length), e.g. "30 min" USD 5.00.
// minutes: how long it takes, for activities booked for a time (empty = the activity's length).
export type ExperienceOption = { label: string; price: number; minutes?: number };

export type Experience = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  duration: string;
  price: string;
  priceFrom: number; // per person (or per unit, see below), used for booking totals
  perUnit?: string; // priced per kayak / boat / bike instead of per person, e.g. "kayak"
  includes: string[];
  image: Media;
  wideImage?: Media; // a panorama shown instead of `image` at the top of the detail page
  // Booked for a day and time (see src/lib/activity-hours.ts). Without slotMinutes, Reception arranges it.
  slotMinutes?: number; // how long one booking takes
  capacity?: number; // how many at the same time (kayaks, bikes, courts...), default 1
  indoor?: boolean; // indoor activities can be booked until late; outdoor ones until 5 pm
  opens?: string; // "HH:MM": first and last booking hours, set in /admin/prices (default: by indoor)
  closes?: string;
  options?: ExperienceOption[]; // choices with their own price (priceFrom is the lowest)
  freeOnFullBoard?: boolean; // complimentary for Full Board guests
};

// How an offer changes the booking price.
//  - "fixed": a set price for 5 or 7 nights by meal plan. Applied as a saving, so a
//    guest never pays more than the normal room rate.
//  - "nightly": a package price per room per night. When the package covers
//    accommodation only, the chosen meal plan is added as a supplement.
export type PackageRule =
  | { type: "fixed"; label: string; prices: Record<5 | 7, Record<MealPlan, number>> }
  | { type: "nightly"; label: string; price: number; includesMeals: boolean; maxGuests?: number };

export type Offer = {
  slug: string;
  title: string;
  summary: string;
  saving: string;
  includes: string[];
  validUntil: string;
  package?: PackageRule; // without one, the offer is shown but standard rates apply
  featured?: boolean; // announced in the strip at the top of the site and a homepage popup
  featuredUntil?: string; // YYYY-MM-DD, last day it is announced (empty = until switched off)
  image?: string; // photo for the popup
};

// Homepage text and photos (editable in /admin/homepage).
// In a title, words between *asterisks* are shown in italic colour.
export type HomeHeading = { eyebrow: string; title: string };
export const homeHeadingKeys = ["stays", "experiences", "gallery", "offers", "reviews", "location"] as const;
// Which part of the hero photo stays in view when the screen crops it.
export const heroPositions = [
  { value: "object-[78%_50%]", label: "Right of centre" },
  { value: "object-center", label: "Centre" },
  { value: "object-left", label: "Left" },
  { value: "object-right", label: "Right" },
  { value: "object-top", label: "Top" },
  { value: "object-bottom", label: "Bottom" },
] as const;
export type HomeContent = {
  hero: { eyebrow: string; title: string; photo: string; photoPosition: string };
  intro: { eyebrow: string; title: string };
  stats: { value: string; label: string }[]; // also on the Our Story page
  facilitiesTitle: string;
  facilities: { title: string; text: string }[];
  headings: Record<(typeof homeHeadingKeys)[number], HomeHeading>;
  highlights: { title: string; line: string; photo: string }[]; // Dining, then Wellness
  galleryPhotos: { label: string; src: string }[];
  travelTimes: { from: string; time: string }[]; // also on the Location page
  closing: { eyebrow: string; title: string; text: string };
};

export const reviewCategories =["rooms", "service", "food", "location", "value"] as const;
export type ReviewCategory = (typeof reviewCategories)[number];

export const tripTypes = ["Couple", "Family", "Friends", "Solo", "Business"] as const;
export type TripType = (typeof tripTypes)[number];

export type Review = {
  id: string;
  rating: number; // 1-5 overall
  categories: Record<ReviewCategory, number>;
  title: string;
  text: string;
  author: string;
  origin: string;
  stayedOn: string; // YYYY-MM, or YYYY when only the year is known
  tripType: TripType | null;
  staySlug: string | null;
  reply: string | null; // response from the villa
};

export type MenuItem = {
  name: string;
  description: string;
  image?: string; // optional dish photo, shown beside the item on the menu
};

export type Treatment = {
  name: string;
  description: string;
  duration: string;
  price: string;
};

export type Destination = {
  name: string;
  description: string;
  distance: string;
};

export type Extra = {
  id: string;
  name: string;
  description: string;
  price: number;
  // "person-meal": not charged with the booking; ordered during the stay (e.g. the cooking service)
  unit: "stay" | "person-night" | "person-meal";
  freeOnFullBoard?: boolean; // complimentary for Full Board guests
};

export const galleryCategories = ["Stay", "Dining", "Wellness", "Tea", "Activities"] as const;
export type GalleryCategory = (typeof galleryCategories)[number];

export type GalleryPhoto = {
  label: string;
  category: GalleryCategory;
  src?: string; // Cloudinary / public image URL - empty until real photos are added
  tall?: boolean;
};

export type Faq = {
  question: string;
  answer: string;
};
