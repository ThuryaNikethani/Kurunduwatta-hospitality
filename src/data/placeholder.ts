// Placeholder content used until the headless CMS is connected.
import type { Experience, Offer, Stay, Testimonial } from "@/lib/types";

const placeholderImage = (alt: string) => ({ src: "", alt });

export const stays: Stay[] = [
  {
    slug: "garden-villa",
    name: "Garden Villa",
    category: "villa",
    summary: "Private villa surrounded by tropical gardens.",
    guests: 4,
    size: "— m²",
    priceFrom: 0,
    amenities: ["Private pool", "Garden terrace", "Air conditioning"],
    image: placeholderImage("Garden Villa"),
  },
  {
    slug: "river-suite",
    name: "River Suite",
    category: "suite",
    summary: "Spacious suite with views towards the river.",
    guests: 2,
    size: "— m²",
    priceFrom: 0,
    amenities: ["Balcony", "Rain shower", "King bed"],
    image: placeholderImage("River Suite"),
  },
  {
    slug: "deluxe-room",
    name: "Deluxe Room",
    category: "room",
    summary: "Elegant room for couples and solo travellers.",
    guests: 2,
    size: "— m²",
    priceFrom: 0,
    amenities: ["Garden view", "Workspace", "Wi-Fi"],
    image: placeholderImage("Deluxe Room"),
  },
];

export const experiences: Experience[] = [
  {
    slug: "tea-estate-walk",
    title: "Tea Estate Walk",
    summary: "Discover the tea country around Pitigala.",
    duration: "Half day",
    image: placeholderImage("Tea estate"),
  },
  {
    slug: "rainforest-trek",
    title: "Rainforest Trek",
    summary: "Guided trek through nearby rainforest reserves.",
    duration: "Full day",
    image: placeholderImage("Rainforest"),
  },
  {
    slug: "village-cooking",
    title: "Village Cooking Class",
    summary: "Learn traditional Sri Lankan recipes.",
    duration: "3 hours",
    image: placeholderImage("Cooking class"),
  },
];

export const offers: Offer[] = [
  {
    slug: "stay-longer",
    title: "Stay Longer",
    summary: "Special rate for stays of 4 nights or more.",
    validUntil: "TBC",
  },
  {
    slug: "honeymoon",
    title: "Honeymoon Escape",
    summary: "Romantic package for newlyweds.",
    validUntil: "TBC",
  },
];

export const testimonials: Testimonial[] = [
  {
    quote: "Guest testimonial goes here.",
    author: "Guest name",
    origin: "Country",
  },
];
