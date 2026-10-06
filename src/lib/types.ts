// Content models - these mirror the schemas the headless CMS will expose.

export type Media = {
  src: string;
  alt: string;
};

export type Stay = {
  slug: string;
  name: string;
  category: "villa" | "suite" | "room";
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

export type Testimonial = {
  quote: string;
  author: string;
  origin: string;
  rating: number;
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

export type Faq = {
  question: string;
  answer: string;
};
