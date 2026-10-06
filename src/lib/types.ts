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
  guests: number;
  size: string;
  priceFrom: number;
  amenities: string[];
  image: Media;
};

export type Experience = {
  slug: string;
  title: string;
  summary: string;
  duration: string;
  image: Media;
};

export type Offer = {
  slug: string;
  title: string;
  summary: string;
  validUntil: string;
};

export type Testimonial = {
  quote: string;
  author: string;
  origin: string;
};
