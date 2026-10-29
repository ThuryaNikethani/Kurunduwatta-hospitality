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
  image: Media; // card and gallery photo
  // Detail page photos instead of `image`: the first runs full width (a wide photo), the rest sit in a row below
  photos?: Media[];
};

export type Offer = {
  slug: string;
  title: string;
  summary: string;
  saving: string;
  includes: string[];
  validUntil: string;
};

export const reviewCategories = ["rooms", "service", "food", "location", "value"] as const;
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
  unit: "stay" | "person-night";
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
