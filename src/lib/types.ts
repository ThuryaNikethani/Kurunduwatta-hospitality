// Content models - these mirror the schemas the headless CMS will expose.

export type Media = {
  src: string;
  alt: string;
};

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
  priceFrom: number;
  amenities: string[];
  image: Media;
};

export type Experience = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  duration: string;
  price: string;
  priceFrom: number; // per person, used for booking totals
  includes: string[];
  image: Media;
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
