// Content for Kurunduwatta Villa & Cottages, used until the headless CMS is connected.
// Source: Kurunduwatta Villa & Cottages - Property Information Report.
// Still sample data (marked below): the spa treatment menu.
import type {
  Destination,
  Experience,
  Extra,
  Faq,
  GalleryPhoto,
  HomeContent,
  MenuItem,
  Offer,
  Review,
  Stay,
  Treatment,
} from "@/lib/types";

const image = (alt: string) => ({ src: "", alt });

const roomAmenities = [
  "Air conditioning / fans",
  "Television",
  "Wi-Fi",
  "Bathroom facilities",
  "Hot water",
  "Mini fridge",
  "Room cleaning",
];

// Garden cottage photos (Cottage 01 so far).
const cottage = (n: string, file: string, alt: string) => ({ src: `/images/stays/cottage-${n}-${file}.jpg`, alt });
const rates = (RO: number, BB: number, HB: number, FB: number) => ({ RO, BB, HB, FB });
// Cottages 01 & 02 share one rate card, Cottages 03 & 04 another. The price follows the party size.
const cottageRates0102 = [
  { guests: 2, label: "Double", rates: rates(175, 200, 225, 250) },
  { guests: 3, label: "Triple", rates: rates(185, 210, 235, 260) },
  { guests: 4, label: "Family", rates: rates(225, 250, 275, 300) },
];
const cottageRates0304 = [
  { guests: 2, label: "Double", rates: rates(150, 175, 200, 225) },
  { guests: 3, label: "Triple", rates: rates(160, 185, 210, 235) },
  { guests: 4, label: "Family", rates: rates(200, 225, 250, 275) },
];
const standaloneCottage = (n: string, tiers: typeof cottageRates0102): Stay => ({
  slug: `cottage-${n}`,
  name: `Cottage ${n}`,
  category: "cottage",
  summary: "A standalone A-frame garden cottage for up to four guests.",
  description: `Cottage ${n} is one of four standalone A-frame cottages at Kurunduwatta Cottages, set in the garden of the tea estate. The nightly rate follows the number of guests. {rates}`,
  guests: 4,
  size: "Cottage",
  bed: "Double, triple or family",
  view: "Tea garden",
  priceFrom: tiers[0].rates.BB,
  rates: tiers[0].rates,
  occupancyRates: tiers,
  amenities: roomAmenities,
  image: image(`Cottage ${n}`),
});


// priceFrom = Bed & Breakfast rate per night
// {rates} in a description is replaced with the current nightly rates (see src/lib/cms.ts).
export const stays: Stay[] = [
  {
    slug: "full-villa",
    name: "Full Villa",
    category: "villa",
    summary: "The whole of Kurunduwatta Villa: 4 rooms for up to 8 guests, surrounded by the tea garden.",
    description: `Book the entire Kurunduwatta Villa for your family or group: four rooms within a living tea estate, with a free visit to the Athukorala Tea Factory included for every guest. {rates} Extra person charges: RO USD 25 · BB USD 50 · HB USD 75 · FB USD 100 per extra person.`,
    guests: 8,
    size: "4 rooms",
    bed: "4 rooms",
    view: "Tea garden",
    priceFrom: 700,
    rates: { RO: 600, BB: 700, HB: 800, FB: 900 },
    amenities: roomAmenities,
    image: { src: "/images/stays/full-villa-exterior.jpg", alt: "Kurunduwatta Villa" },
    rooms: [
      {
        name: "The villa",
        image: { src: "/images/stays/full-villa-exterior.jpg", alt: "Kurunduwatta Villa" },
        photos: [
          { src: "/images/stays/full-villa-exterior-night.jpg", alt: "Kurunduwatta Villa at night" },
          { src: "/images/stays/full-villa-entrance.jpg", alt: "Entrance to Kurunduwatta Villa at dusk" },
        ],
      },
      {
        name: "Living & dining area",
        image: { src: "/images/stays/villa-living-dining.jpg", alt: "Open living and dining area" },
        photos: [
          { src: "/images/stays/villa-living-pool-view.jpg", alt: "Living room and dining area overlooking the pool" },
          { src: "/images/stays/villa-lounge.jpg", alt: "Lounge with garden windows" },
          { src: "/images/stays/villa-reading-corner.jpg", alt: "Armchairs by the garden window" },
          { src: "/images/stays/villa-sofas.jpg", alt: "Sofas in the living room" },
          { src: "/images/stays/villa-dining-table.jpg", alt: "Dining table set for breakfast" },
          { src: "/images/stays/villa-living-hall.jpg", alt: "Living hall with high ceilings" },
        ],
      },
      {
        name: "Upstairs living room",
        image: { src: "/images/stays/villa-upstairs-living.jpg", alt: "Upstairs living room with balcony doors" },
        photos: [{ src: "/images/stays/villa-upstairs-living-above.jpg", alt: "Upstairs living room seen from the stairs" }],
      },
    ],
  },
  {
    slug: "villa-double-suite",
    name: "Double Suite Room",
    category: "suite",
    summary: "Our most spacious room in Kurunduwatta Villa, for two guests.",
    description: `A suite in Kurunduwatta Villa, surrounded by the natural beauty of a working tea estate. {rates}`,
    guests: 2,
    size: "Suite",
    bed: "Double",
    view: "Tea garden",
    priceFrom: 275,
    rates: { RO: 250, BB: 275, HB: 300, FB: 325 },
    amenities: roomAmenities,
    image: { src: "/images/stays/suite-bedroom.jpg", alt: "Double Suite Room with a four-poster bed and sofa" },
    photos: [
      { src: "/images/stays/suite-bathtub.jpg", alt: "Suite bathroom with a bathtub and forest view" },
      { src: "/images/stays/suite-lounge.jpg", alt: "Suite lounge with TV and balcony doors" },
      { src: "/images/stays/suite-pool-view.jpg", alt: "View over the pool and the forest" },
      { src: "/images/stays/suite-wardrobes-kitchenette.jpg", alt: "Suite wardrobes and kitchenette" },
      { src: "/images/stays/suite-double-washbasins.jpg", alt: "Suite bathroom with two washbasins" },
      { src: "/images/stays/suite-garden-waterfall.jpg", alt: "Garden waterfall below the villa" },
    ],
  },
  {
    ...standaloneCottage("01", cottageRates0102),
    image: cottage("01", "exterior", "Cottage 01, an A-frame cottage by the lake"),
    photos: [
      cottage("01", "bedroom", "Cottage 01 bedroom with loft ladder"),
      cottage("01", "door-view", "Lake view from the Cottage 01 doors"),
      cottage("01", "stairs", "Stairs up to Cottage 01"),
      cottage("01", "interior", "Inside Cottage 01, looking out to the garden"),
      cottage("01", "lawn", "Cottage 01 across the lawn"),
      cottage("01", "lake", "The lake beside Cottage 01"),
    ],
  },
  {
    slug: "villa-double-room",
    name: "Double Room",
    category: "room",
    summary: "A comfortable double room in Kurunduwatta Villa.",
    description: `A double room in Kurunduwatta Villa, within the tea garden. {rates}`,
    guests: 2,
    size: "Room",
    bed: "Double",
    view: "Tea garden",
    priceFrom: 225,
    rates: { RO: 200, BB: 225, HB: 250, FB: 275 },
    amenities: roomAmenities,
    image: { src: "/images/stays/double-room-bed.jpg", alt: "Double Room with a four-poster bed" },
    // Two double rooms in the villa, booked as one room type: photos for each.
    rooms: [
      {
        name: "Room 01",
        image: { src: "/images/stays/double-room-01-bed.jpg", alt: "Room 01 with a four-poster bed" },
        photos: [
          { src: "/images/stays/double-room-01-bathroom.jpg", alt: "Room 01 bathroom with shower and bathtub" },
          { src: "/images/stays/double-room-01-kitchenette.jpg", alt: "Room 01 wardrobes and kitchenette" },
          { src: "/images/stays/garden-waterfall.jpg", alt: "Garden waterfall near the villa" },
        ],
      },
      {
        name: "Room 02",
        image: { src: "/images/stays/double-room-bed.jpg", alt: "Room 02 with a four-poster bed" },
        photos: [
          { src: "/images/stays/double-room-bathroom.jpg", alt: "Room 02 bathroom with shower and bathtub" },
          { src: "/images/stays/double-room-veranda.jpg", alt: "Veranda with dining tables and a mountain view" },
          { src: "/images/stays/double-room-kitchenette.jpg", alt: "Room 02 wardrobes and kitchenette" },
        ],
      },
    ],
  },
  {
    slug: "villa-single-room",
    name: "Single Room",
    category: "room",
    summary: "A room in Kurunduwatta Villa with two separate single beds.",
    description: `A room with two separate single beds in Kurunduwatta Villa, within the tea garden. {rates}`,
    guests: 2,
    size: "Room",
    bed: "Two single beds",
    view: "Tea garden",
    priceFrom: 200,
    rates: { RO: 175, BB: 200, HB: 225, FB: 250 },
    amenities: roomAmenities,
    image: { src: "/images/stays/single-room.jpg", alt: "Single Room with two separate single beds" },
    photos: [
      { src: "/images/stays/single-room-wardrobes.jpg", alt: "Single Room wardrobes and air conditioning" },
      { src: "/images/stays/single-room-garden-view.jpg", alt: "Garden view from the villa" },
    ],
  },
  {
    ...standaloneCottage("02", cottageRates0102),
    image: cottage("02", "front", "Cottage 02, an A-frame cottage with a balcony"),
    photos: [
      cottage("02", "bedroom", "Cottage 02 bedroom with loft ladder"),
      cottage("02", "balcony-view", "Tea garden view from the Cottage 02 balcony"),
      cottage("02", "entrance", "Cottage 02 bedroom seen through the glass doors"),
    ],
  },
  {
    ...standaloneCottage("03", cottageRates0304),
    image: cottage("03", "exterior", "Cottage 03, an A-frame cottage by the pond"),
    photos: [
      cottage("03", "bedroom", "Cottage 03 bedroom with loft ladder"),
      cottage("03", "glass-doors", "Glass doors of Cottage 03"),
      cottage("03", "pond", "The pond beside Cottage 03"),
      cottage("03", "stairs", "Stairs up to Cottage 03"),
      cottage("03", "interior", "Inside Cottage 03, looking out to the garden"),
      cottage("03", "palms", "Coconut palms around Cottage 03"),
    ],
  },
  {
    ...standaloneCottage("04", cottageRates0304),
    image: cottage("04", "exterior", "Cottage 04, an A-frame cottage with a wooden deck"),
    photos: [
      cottage("04", "bedroom", "Cottage 04 bedroom with loft ladder"),
      cottage("04", "doors", "Cottage 04 bedroom seen through the doors"),
      cottage("04", "front", "Glass doors under the Cottage 04 A-frame"),
      cottage("04", "canal", "Cottage 04 among coconut palms beside the water"),
      cottage("04", "tea-garden", "Cottage 04 beside the tea garden"),
      cottage("04", "back-balcony", "Rooftop balcony at the back of Cottage 04"),
    ],
  },
];

export const experiences: Experience[] = [
  {
    slug: "tea-factory-visit",
    title: "Athukorala Tea Factory Visit",
    summary: "See the complete journey of Ceylon Tea, free for all villa guests.",
    description:
      "Visit the Athukorala Tea Factory and experience the complete tea production process, from the tea-growing environment to the manufacturing of Ceylon Tea. Enjoy tea tasting and purchase your preferred tea products directly from the factory.",
    duration: "Complimentary",
    price: "Free for all villa guests",
    priceFrom: 0,
    includes: ["Tea Factory visit", "Tea production process", "Tea tasting", "Tea purchasing"],
    image: { src: "/images/gallery/tea-factory.jpg", alt: "Athukorala Tea Factory" },
  },
  {
    slug: "high-tea",
    title: "High Tea",
    summary: "Ceylon Tea and tea-time treats in the tea garden.",
    description: "Enjoy the Kurunduwatta High Tea menu with authentic Ceylon Tea, surrounded by the tea garden.",
    duration: "Tea time",
    price: "From $10 per person",
    priceFrom: 10,
    includes: ["High Tea menu", "Ceylon Tea"],
    image: { src: "/images/gallery/high-tea.jpg", alt: "High Tea stand with sandwiches, scones and cakes" },
  },
  {
    slug: "kayaking",
    title: "Kayaking",
    summary: "Paddle a single or double kayak for 30 minutes.",
    description: "Take a kayak out on the water. Single kayak USD 2.00 and double kayak USD 3.00 for 30 minutes. Activities are coordinated through Reception.",
    duration: "30 minutes",
    price: "From $2 per kayak",
    priceFrom: 2,
    perUnit: "kayak",
    includes: ["Single kayak, 30 min: USD 2.00", "Double kayak, 30 min: USD 3.00"],
    slotMinutes: 30,
    capacity: 2,
    // Choices with their own price (and length), picked when booking or on the bill
    options: [{ label: "Single kayak", price: 2 }, { label: "Double kayak", price: 3 }],
    image: { src: "/images/gallery/kayaking-lake.jpg", alt: "Kayaking on the lake at Kurunduwatta" },
  },
  {
    slug: "swan-boat",
    title: "Swan Boat",
    summary: "Pedal a swan boat for 15 or 30 minutes.",
    description: "Take a swan pedal boat out on the water. USD 3.00 for 15 minutes or USD 5.00 for 30 minutes. Activities are coordinated through Reception.",
    duration: "15 or 30 minutes",
    price: "From $3 per boat",
    priceFrom: 3,
    perUnit: "boat",
    includes: ["Swan boat, 15 min: USD 3.00", "Swan boat, 30 min: USD 5.00"],
    slotMinutes: 30,
    capacity: 2,
    // Choices with their own price (and length), picked when booking or on the bill
    options: [{ label: "15 min", price: 3, minutes: 15 }, { label: "30 min", price: 5, minutes: 30 }],
    image: { src: "/images/gallery/swan-boats.jpg", alt: "Swan pedal boats" },
  },
  {
    slug: "solar-party-boat",
    title: "Solar Party Boat",
    summary: "A solar-powered party boat ride for 15 or 30 minutes.",
    description: "Enjoy a ride on the solar party boat. USD 4.00 for 15 minutes or USD 7.00 for 30 minutes. Special offer: enjoy any 2 activities and get a free Solar Party Boat ride. Activities are coordinated through Reception.",
    duration: "15 or 30 minutes",
    price: "From $4 per ride",
    priceFrom: 4,
    perUnit: "ride",
    includes: [
      "Solar party boat, 15 min: USD 4.00",
      "Solar party boat, 30 min: USD 7.00",
      "Enjoy any 2 activities and get a free Solar Party Boat ride",
    ],
    slotMinutes: 30,
    capacity: 1,
    // Choices with their own price (and length), picked when booking or on the bill
    options: [{ label: "15 min", price: 4, minutes: 15 }, { label: "30 min", price: 7, minutes: 30 }],
    image: { src: "/images/gallery/solar-party-boat.jpg", alt: "The solar party boat on the lake", position: "object-[50%_62%]" },
  },
  {
    slug: "horse-riding",
    title: "Horse Riding",
    summary: "A half or full round on horseback.",
    description: "Enjoy a horse ride around the grounds. Half round USD 5.00, full round USD 10.00. Activities are coordinated through Reception.",
    duration: "Half or full round",
    price: "From $5 per person",
    priceFrom: 5,
    includes: ["Half round: USD 5.00", "Full round: USD 10.00"],
    slotMinutes: 30,
    capacity: 1,
    // Choices with their own price (and length), picked when booking or on the bill
    options: [{ label: "Half round", price: 5 }, { label: "Full round", price: 10 }],
    image: { src: "/images/gallery/horse-riding-grounds.jpg", alt: "Horse riding", position: "object-[50%_36%]" },
  },
  {
    slug: "atv-ride",
    title: "ATV Bike Ride",
    summary: "Ride an ATV bike for 15 or 30 minutes.",
    description: "Take an ATV bike for a ride. ATV Bike 01: USD 10.00 (15 min) or USD 18.00 (30 min). ATV Bikes 02, 03 & 04: USD 8.00 (15 min) or USD 14.00 (30 min). Activities are coordinated through Reception.",
    duration: "15 or 30 minutes",
    price: "From $8 per bike",
    priceFrom: 8,
    perUnit: "bike",
    includes: ["ATV Bike 01, 15 or 30 min: USD 10 / 18", "ATV Bikes 02, 03 & 04, 15 or 30 min: USD 8 / 14"],
    slotMinutes: 30,
    capacity: 4,
    // Choices with their own price (and length), picked when booking or on the bill
    options: [
      { label: "Bike 01, 15 min", price: 10, minutes: 15 },
      { label: "Bike 01, 30 min", price: 18, minutes: 30 },
      { label: "Bikes 02-04, 15 min", price: 8, minutes: 15 },
      { label: "Bikes 02-04, 30 min", price: 14, minutes: 30 },
    ],
    image: { src: "/images/gallery/atv-bike-01.jpg", alt: "ATV Bike 01", position: "object-[50%_35%]" },
    wideImage: { src: "/images/gallery/atv-bikes-lineup.jpg", alt: "The four ATV bikes at Kurunduwatta Villa" },
  },
  {
    slug: "rifle-shooting",
    title: "Rifle Shooting",
    summary: "A 30 minute rifle shooting session.",
    description: "Try your aim at rifle shooting. USD 8.00 for 30 minutes. Activities are coordinated through Reception.",
    duration: "30 minutes",
    price: "$8 per person",
    priceFrom: 8,
    includes: ["Rifle shooting, 30 min: USD 8.00"],
    slotMinutes: 30,
    capacity: 1,
    image: { src: "/images/gallery/rifle-shooting.jpg", alt: "Rifle shooting" },
  },
  {
    slug: "badminton",
    title: "Badminton",
    summary: "Play badminton for an hour.",
    description: "Book the badminton court for a game. USD 3.00 for 1 hour, or USD 5.00 for 1 hour at night. Night games are arranged through Reception. Activities are coordinated through Reception.",
    duration: "1 hour",
    price: "From $3 per person",
    priceFrom: 3,
    includes: ["Badminton, 1 hour: USD 3.00", "Badminton, 1 hour at night: USD 5.00"],
    slotMinutes: 60,
    capacity: 1,
    // Choices with their own price (and length), picked when booking or on the bill
    options: [{ label: "1 hour", price: 3 }, { label: "1 hour at night", price: 5 }],
    image: { src: "/images/gallery/badminton.jpg", alt: "Badminton shuttlecock on a racket" },
  },
  {
    slug: "tennis",
    title: "Tennis",
    summary: "Play tennis for an hour.",
    description: "Book the tennis court for a game. USD 6.00 for 1 hour, or USD 10.00 for 1 hour at night, free for Full Board guests. Night games are arranged through Reception. Activities are coordinated through Reception.",
    duration: "1 hour",
    price: "From $6 per person",
    priceFrom: 6,
    includes: ["Tennis, 1 hour: USD 6.00", "Tennis, 1 hour at night: USD 10.00", "Free for Full Board guests"],
    slotMinutes: 60,
    capacity: 1,
    freeOnFullBoard: true,
    // Choices with their own price (and length), picked when booking or on the bill
    options: [{ label: "1 hour", price: 6 }, { label: "1 hour at night", price: 10 }],
    image: { src: "/images/gallery/tennis-court-play.jpg", alt: "Tennis court at Kurunduwatta Villa" },
  },
  {
    slug: "pool-table",
    title: "Pool Table",
    summary: "A 30 minute game of pool.",
    description: "Play a game on the pool table. USD 5.00 for 30 minutes, free for Full Board guests. Activities are coordinated through Reception.",
    duration: "30 minutes",
    price: "$5 per person",
    priceFrom: 5,
    includes: ["Pool table, 30 min: USD 5.00", "Free for Full Board guests"],
    slotMinutes: 30,
    capacity: 1,
    indoor: true,
    freeOnFullBoard: true,
    image: { src: "/images/gallery/pool-table.jpg", alt: "Pool table at Kurunduwatta Villa", position: "object-[50%_60%]" },
  },
  {
    slug: "gym",
    title: "Gym",
    summary: "A 60 minute workout in the gym.",
    description: "Work out in the gym. USD 3.00 for 60 minutes, free for Full Board guests. Activities are coordinated through Reception.",
    duration: "60 minutes",
    price: "$3 per person",
    priceFrom: 3,
    includes: ["Gym, 60 min: USD 3.00", "Free for Full Board guests"],
    freeOnFullBoard: true,
    image: { src: "/images/gallery/gym.jpg", alt: "The gym at Kurunduwatta Villa" },
  },
];

// Packages are proposed rates subject to Management approval.
// `package` sets the booking price (see PackageRule in src/lib/types.ts).
export const offers: Offer[] = [
  {
    slug: "long-stay-tea-garden-retreat",
    title: "Long Stay: Tea Garden Retreat",
    summary: "Package rates for a 5 or 7 night stay in the tea garden.",
    saving: "5 nights from $900",
    includes: [
      "5 nights: RO $900 · BB $1,000 · HB $1,125 · FB $1,250",
      "7 nights: RO $1,250 · BB $1,450 · HB $1,575 · FB $1,750",
      "Complimentary Tea Factory visit & tea tasting",
    ],
    validUntil: "Advance reservation required",
    package: {
      type: "fixed",
      label: "Long Stay package",
      prices: {
        5: { RO: 900, BB: 1000, HB: 1125, FB: 1250 },
        7: { RO: 1250, BB: 1450, HB: 1575, FB: 1750 },
      },
    },
  },
  {
    slug: "honeymoon-romantic-escape",
    title: "Honeymoon: Romantic Tea Garden Escape",
    summary: "A romantic stay for couples. Private dining and recreational activities are charged separately.",
    saving: "$325 per couple / night",
    includes: ["Accommodation", "Romantic room decoration", "Welcome drinks", "Complimentary Tea Factory visit & tea tasting"],
    validUntil: "Advance reservation required",
    package: { type: "nightly", label: "Honeymoon package", price: 325, includesMeals: false, maxGuests: 2 },
  },
  {
    slug: "tea-garden-holiday",
    title: "Seasonal: Tea Garden Holiday",
    summary: "A seasonal stay with your selected meal plan. BBQ dinner and recreational activities are charged separately.",
    saving: "$275 per room / night",
    includes: ["Accommodation", "Selected meal plan", "Complimentary Tea Factory visit & tea tasting"],
    validUntil: "Advance reservation required",
    package: { type: "nightly", label: "Tea Garden Holiday package", price: 275, includesMeals: true },
  },
  {
    slug: "ceylon-tea-experience",
    title: "Ceylon Tea Experience",
    summary: "The complete tea journey, including making your own tea at the handmade tea factory.",
    saving: "$300 per room / night",
    includes: [
      "Accommodation",
      "Tea garden experience",
      "Athukorala Tea Factory visit & tea tasting",
      "Tea manufacturing experience",
      "Hands-on tea making at the handmade tea factory",
    ],
    validUntil: "Advance reservation required",
    package: { type: "nightly", label: "Ceylon Tea Experience package", price: 300, includesMeals: false },
  },
];

const ratings = (rooms: number, service: number, food: number, location: number, value: number) => ({
  rooms,
  service,
  food,
  location,
  value,
});

// Real guest reviews from Google Maps (as shown on the listing).
// Google doesn't rate food or value, so those use the guest's overall rating.
// stayedOn is the review year (Google shows "x years ago").
export const reviews: Review[] = [
  {
    id: "g-ayesha-athukorala",
    rating: 5,
    categories: ratings(5, 5, 5, 5, 5),
    title: "Had a great stay!",
    text: "Had a great stay! The place is still as it is. A great service and hospitality. A great view! The caretaker chef Ivor was so friendly, as well as the staff. I highly recommend this place for a stay with all the aspects.",
    author: "Ayesha Athukorala",
    origin: "Google review",
    stayedOn: "2020",
    tripType: "Family",
    staySlug: null,
    reply: null,
  },
  {
    id: "g-charmara-dissanayake",
    rating: 5,
    categories: ratings(5, 5, 5, 5, 5),
    title: "Great location. Fantastic food.",
    text: "Great location. Fantastic food. Super hospitality by Ivor the Caretaker. I recommend very high on all aspects.",
    author: "Charmara Dissanayake",
    origin: "Google review · Local Guide",
    stayedOn: "2019",
    tripType: null,
    staySlug: null,
    reply: null,
  },
  {
    id: "g-ofeli-r",
    rating: 5,
    categories: ratings(5, 5, 5, 5, 5),
    title: "A very nice, quiet place",
    text: "A very nice, quiet place, away from the noise, eco-friendly. Very friendly staff, delicious food, nearby tea plantations can offer a tour.",
    author: "ofeli r",
    origin: "Google review · translated from Russian",
    stayedOn: "2024",
    tripType: null,
    staySlug: null,
    reply: null,
  },
  {
    id: "g-rajitha-wijenayake",
    rating: 5,
    categories: ratings(5, 5, 5, 5, 5),
    title: "Ideal place for tourists",
    text: "Ideal place for tourists who are willing to stay out of busy towns. All facilities are available at a very attractive rates.",
    author: "Rajitha Wijenayake",
    origin: "Google review · Local Guide",
    stayedOn: "2020",
    tripType: null,
    staySlug: null,
    reply: null,
  },
  {
    id: "g-pubudu-athukorala",
    rating: 5,
    categories: ratings(5, 5, 5, 5, 5),
    title: "Very good beautiful place",
    text: "Very good beautiful place. Hotel highlights: luxury, great view, quiet, great value, high-tech.",
    author: "Pubudu Athukorala",
    origin: "Google review",
    stayedOn: "2023",
    tripType: "Business",
    staySlug: null,
    reply: null,
  },
];

// Overall rating on Google Maps (Google review summary).
// Star counts read from the summary bars: 12 × 5★, 1 × 4★, 2 × 3★ = 4.7 from 15 reviews.
export const googleRating = {
  average: 4.7,
  count: 15,
  distribution: [
    { stars: 5, count: 12 },
    { stars: 4, count: 1 },
    { stars: 3, count: 2 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ],
};

// The daily breakfast, lunch and dinner menus and the BBQ night first (from the villa's menu
// cards), then the à la carte menu. Items without "USD" are not sold separately, so they are
// not in the POS price list (src/lib/pos-catalog.ts).
export const menu: { category: string; items: MenuItem[] }[] = [
  {
    category: "Breakfast: Sri Lankan",
    items: [
      {
        name: "Served 7:00 to 9:30 a.m.",
        description: "All breakfasts are prepared using fresh, locally sourced ingredients. Please inform us of your dietary preferences or allergies.",
        image: "/images/menu/sri-lankan-breakfast.jpg",
      },
      { name: "Local specialities", description: "Please select any two: Milk Rice (Kiribath), String Hoppers (Indiappa), Hoppers (Appam), Pol Roti, Bread, Red Rice", image: "/images/menu/pol-roti.jpg" },
      { name: "Accompaniments", description: "Served with your choice of local specialities: Coconut Sambol, Lunu Miris, Dhal Curry or Potato Curry" },
      { name: "Choice of curries", description: "Please select any two: Black Pork Curry, Beef Curry, Prawn Curry, Malu Ambul Thiyal, Chicken Curry", image: "/images/menu/rice-curry.jpg" },
      { name: "Dessert", description: "Fresh Fruit Platter (seasonal tropical fruits), Curd & Honey (traditional buffalo curd served with local honey)", image: "/images/menu/curd-treacle.jpg" },
      { name: "Refreshments", description: "Ceylon Tea or Coffee: single-estate tea garden brew or freshly brewed coffee", image: "/images/menu/tea.jpg" },
    ],
  },
  {
    category: "Breakfast: Western",
    items: [
      {
        name: "Served 7:00 to 9:30 a.m.",
        description: "All breakfasts are prepared using fresh, locally sourced ingredients. Please inform us of your dietary preferences or allergies.",
        image: "/images/menu/international-breakfast.jpg",
      },
      { name: "From the bakery", description: "Toast Bread, Jam or Butter" },
      { name: "Eggs & grills", description: "Choice of Egg (Boiled Egg or Scrambled Egg), Fried Egg, Grilled Sausages or Ham", image: "/images/menu/sausages.jpg" },
      { name: "Fresh & light", description: "Vegetable Salad", image: "/images/menu/garden-salad.jpg" },
      { name: "Dessert", description: "Fresh Fruit Juice, Yogurt", image: "/images/menu/fruit-juice.jpg" },
      { name: "Refreshments", description: "Ceylon Tea or Coffee", image: "/images/menu/tea.jpg" },
    ],
  },
  {
    category: "Lunch: Sri Lankan",
    items: [
      {
        name: "Served 12:00 noon to 2:00 p.m.",
        description: "Prepared using fresh, locally sourced ingredients. Please inform us of your dietary preferences or allergies.",
        image: "/images/menu/sri-lankan-lunch.jpg",
      },
      { name: "Rice", description: "White Rice or Yellow Rice", image: "/images/menu/rice-curry-banana-leaf.jpg" },
      {
        name: "Accompaniments",
        description: "Served with your choice of rice: Dhal Curry, Two Types of Vegetable Curry, Eggplant Moju, Potato Tempered, Vegetable Salad, Cutlet, Papadam, Leafy Vegetables",
      },
      { name: "Choice of curries", description: "Please select any two: Black Pork Curry, Beef Curry, Prawn Curry, Malu Ambul Thiyal", image: "/images/menu/seafood-curry.jpg" },
      { name: "Dessert", description: "Curd and Kithul Honey, Fruit Platter, Watalappam, Ice Cream", image: "/images/menu/watalappan.jpg" },
    ],
  },
  {
    category: "Lunch: Western",
    items: [
      {
        name: "Served 12:00 noon to 2:00 p.m.",
        description: "Prepared using fresh, locally sourced ingredients. Please inform us of your dietary preferences or allergies.",
        image: "/images/menu/international-lunch.jpg",
      },
      { name: "Villa Style Fried Rice", description: "Main course, served with Chicken / Fish Satay / Pork Chop or Beef, Fresh Vegetable Salad & Sauce", image: "/images/menu/fried-rice.jpg" },
      { name: "Dessert", description: "Fruit Salad with Ice Cream, Caramel Pudding, Curd and Kithul Honey", image: "/images/menu/fruit-salad.jpg" },
    ],
  },
  {
    category: "Dinner: Sri Lankan",
    items: [
      {
        name: "Served 7:00 to 9:30 p.m.",
        description: "Freshly prepared using locally sourced ingredients. Please inform us of your dietary preferences or allergies.",
        image: "/images/menu/sri-lankan-dinner.jpg",
      },
      { name: "Starter", description: "Vegetable Soup", image: "/images/menu/tomato-soup.jpg" },
      { name: "Main course", description: "Sri Lankan Kottu (Egg / Chicken / Cheese / Vegetable), Coconut Roti with Garlic Sauce, Chicken Curry", image: "/images/menu/kottu.jpg" },
      { name: "Dessert", description: "Fresh Fruits, Ice Cream", image: "/images/menu/fruit-salad.jpg" },
      { name: "Refreshments", description: "Ceylon Tea or Coffee", image: "/images/menu/tea.jpg" },
    ],
  },
  {
    category: "Dinner: Western",
    items: [
      {
        name: "Served 7:00 to 9:30 p.m.",
        description: "Freshly prepared using locally sourced ingredients. Please inform us of your dietary preferences or allergies.",
        image: "/images/menu/international-dinner.jpg",
      },
      {
        name: "Main course",
        description: "Seafood Fried Rice, Choice of Vegetable or Chicken Pasta or Noodles, Grilled Chicken / Fish / Pork Chop or Beef, Deviled Cuttlefish Sri Lankan Style, Hot Batter Mushroom",
        image: "/images/menu/grilled-fish.jpg",
      },
      { name: "Guest choice", description: "Please select one: Nasi Goreng, Biriyani, Mongolian Rice", image: "/images/menu/chopsuey.jpg" },
      { name: "Dessert", description: "Vanilla / Chocolate / Fruit & Nut Ice Cream, Watalappam, Fruit Platter", image: "/images/menu/watalappan.jpg" },
      { name: "Refreshments", description: "Ceylon Tea or Coffee", image: "/images/menu/tea.jpg" },
      { name: "Additional", description: "BBQ Chicken / Pork or Beef, for groups of more than 10", image: "/images/menu/bbq-meat-poultry.jpg" },
    ],
  },
  {
    category: "BBQ Night",
    items: [
      { name: "BBQ Night Menu", description: "USD 40.00 per person + 10% service charge", image: "/images/gallery/bbq-grill-night.jpg" },
      {
        name: "From the grill",
        description: "Slow-Roasted BBQ Pork or Beef BBQ Sausage, Spicy Marinated Cuttlefish / Calamari Rings, BBQ Black Pepper Chicken",
        image: "/images/menu/surf-turf.jpg",
      },
      { name: "Live station", description: "French Fries, BBQ Prawns (3 pieces), BBQ Kebab (Mix)", image: "/images/menu/fries.jpg" },
      {
        name: "Sides",
        description: "Villa Style Vegetable Fried Rice, Grilled Garlic Butter Bread, Sautéed Butter Vegetables (Carrot, Beans, Sweetcorn), Charred Grilled Vegetable Salad (Peppers, Zucchini, Onion)",
        image: "/images/menu/fried-rice.jpg",
      },
      { name: "Sauces", description: "Homemade Smoky BBQ Sauce, Hot Butter Sauce, Garlic Mayo" },
      { name: "Dessert", description: "Traditional Sri Lankan Watalappan, Mini Fruit Tartlets, Fresh Fruit Platter", image: "/images/menu/watalappan.jpg" },
      {
        name: "Good to know",
        description:
          "A live grill and chef interaction are included. Vegetarian and seafood options are available on request in advance. Dishes depend on the season's fresh local seafood and produce. A minimum number of guests applies.",
      },
    ],
  },
  {
    category: "Sri Lankan Signature Dishes",
    items: [
      { name: "Traditional Sri Lankan Rice & Curry Set", description: "USD 12.00", image: "/images/menu/rice-curry-banana-leaf.jpg" },
      { name: "Sri Lankan Seafood Curry Pot", description: "USD 15.00", image: "/images/menu/seafood-curry.jpg" },
      { name: "Devilled Dish", description: "USD 11.00", image: "/images/menu/devilled.jpg" },
      { name: "Live Style Kothu Roti", description: "USD 9.00", image: "/images/menu/kottu.jpg" },
      { name: "Pol Roti Platter", description: "USD 7.00", image: "/images/menu/pol-roti-platter.jpg" },
    ],
  },
  {
    category: "Buffets (groups under 10)",
    items: [
      { name: "Breakfast Buffet", description: "3 options: USD 12.00 / 14.00 / 15.00 per person", image: "/images/gallery/buffet.jpg" },
      { name: "Lunch Buffet", description: "3 options: USD 10.00 / 15.00 / 18.00 per person", image: "/images/menu/lunch-buffet.jpg" },
      { name: "Dinner Buffet", description: "3 options: USD 18.00 / 20.00 / 22.00 per person", image: "/images/menu/dinner-buffet.jpg" },
      { name: "High Tea", description: "USD 10.00 per person", image: "/images/gallery/high-tea.jpg" },
    ],
  },
  {
    category: "Set Menus (groups of 10+)",
    items: [
      { name: "Sri Lankan Breakfast", description: "Traditional or Village / Farm Style: USD 10.00 per person", image: "/images/menu/sri-lankan-breakfast.jpg" },
      { name: "International Breakfast", description: "Continental USD 15.00 · Full English / Western USD 18.00 per person", image: "/images/menu/international-breakfast.jpg" },
      { name: "Sri Lankan Lunch", description: "Classic or Village / Farm Style: USD 15.00 per person", image: "/images/menu/sri-lankan-lunch.jpg" },
      { name: "International Lunch", description: "Continental / Western USD 15.00 · Pasta or Rice Bowl USD 18.00 per person", image: "/images/menu/international-lunch.jpg" },
      { name: "Sri Lankan Dinner", description: "Classic or Village / Farm Style: USD 12.00 per person", image: "/images/menu/sri-lankan-dinner.jpg" },
      { name: "International Dinner", description: "Western Grilled or Pasta Dinner: USD 15.00 per person", image: "/images/menu/international-dinner.jpg" },
    ],
  },
  {
    category: "Soups & Appetizers",
    items: [
      { name: "Cream of Wild Mushroom Soup", description: "USD 6.00", image: "/images/menu/mushroom-soup.jpg" },
      { name: "Roasted Tomato & Basil Soup", description: "USD 5.00", image: "/images/menu/tomato-basil-soup.jpg" },
      { name: "Sri Lankan Spicy Chicken & Corn Soup", description: "USD 7.00", image: "/images/menu/spicy-chicken-corn-soup.jpg" },
      { name: "Garlic Butter Chicken", description: "USD 9.00", image: "/images/menu/garlic-chicken.jpg" },
      { name: "Crispy Vegetable Spring Rolls", description: "USD 6.00", image: "/images/menu/spring-rolls.jpg" },
    ],
  },
  {
    category: "Salads",
    items: [
      { name: "Classic Caesar Salad", description: "USD 7.00", image: "/images/menu/caesar-salad.jpg" },
      { name: "Sri Lankan Green Mango & Avocado Salad", description: "USD 6.50", image: "/images/menu/mango-salad.jpg" },
      { name: "Villa Tea Garden Salad", description: "USD 5.50", image: "/images/menu/garden-salad.jpg" },
    ],
  },
  {
    category: "International Mains & Grill",
    items: [
      { name: "Grilled Fresh Catch of the Day", description: "USD 14.00", image: "/images/menu/grilled-fish.jpg" },
      { name: "Pan-Seared Chicken Breast", description: "USD 13.00", image: "/images/menu/chicken-breast.jpg" },
      { name: "Villa Gourmet Beef / Chicken Burger", description: "USD 10.00", image: "/images/menu/burger.jpg" },
      { name: "Grilled Pork Chops with BBQ Glaze", description: "USD 14.00", image: "/images/menu/grilled-pork-chops.jpg" },
    ],
  },
  {
    category: "Pasta & Rice",
    items: [
      { name: "Spaghetti Carbonara / Bolognese", description: "USD 11.00", image: "/images/menu/spaghetti.jpg" },
      { name: "Penne Arrabbiata", description: "USD 10.00", image: "/images/menu/penne-arrabbiata.jpg" },
      { name: "Villa Special Mixed Fried Rice / Noodles", description: "USD 11.00", image: "/images/menu/fried-rice.jpg" },
      { name: "Vegetable Chopsuey Rice", description: "USD 9.00", image: "/images/menu/chopsuey.jpg" },
    ],
  },
  {
    category: "Snacks & Tea-Time Bites",
    items: [
      { name: "Hot Butter Cuttlefish", description: "USD 12.00", image: "/images/menu/cuttlefish.jpg" },
      { name: "Spicy Devilled Sausages", description: "USD 8.00", image: "/images/menu/sausages.jpg" },
      { name: "Basket of French Fries", description: "USD 5.00", image: "/images/menu/fries.jpg" },
      { name: "Sri Lankan Fried Cassava Chips", description: "USD 5.00", image: "/images/menu/cassava-chips.jpg" },
    ],
  },
  {
    category: "Desserts",
    items: [
      { name: "Traditional Curd & Kithul Treacle", description: "USD 5.00", image: "/images/menu/curd-treacle.jpg" },
      { name: "Sri Lankan Watalappan", description: "USD 5.00", image: "/images/menu/watalappan.jpg" },
      { name: "Warm Chocolate Lava Cake", description: "USD 7.00", image: "/images/menu/lava-cake.jpg" },
      { name: "Tropical Fresh Fruit Salad with Ice Cream", description: "USD 5.00", image: "/images/menu/fruit-salad.jpg" },
    ],
  },
  {
    category: "Beverages",
    items: [
      { name: "Fresh Tropical Fruit Juices", description: "USD 4.00", image: "/images/menu/fruit-juice.jpg" },
      { name: "Fresh King Coconut", description: "USD 2.00", image: "/images/menu/king-coconut.jpg" },
      { name: "Ceylon Pure Tea / Spiced Chai / Green Tea", description: "USD 2.00", image: "/images/menu/tea.jpg" },
      { name: "Barista Coffee", description: "USD 4.00", image: "/images/menu/coffee.jpg" },
      { name: "Soft Drinks & Chilled Mineral Water", description: "USD 2.00", image: "/images/menu/soft-drinks.jpg" },
    ],
  },
];

// Shown on the Wellness page: spa treatments, then facility rates.
// Spa treatments and prices are SAMPLE - not in the property report. Confirm the real spa menu.
// Gym, billiards and tennis are complimentary for Full Board guests.
export const treatments: Treatment[] = [
  { name: "Abhyanga Massage", description: "Full-body Ayurvedic oil massage with warm herbal oils.", duration: "60 min", price: "$45" },
  { name: "Shirodhara", description: "A steady stream of warm oil over the forehead to calm the mind.", duration: "45 min", price: "$50" },
  { name: "Herbal Steam Bath", description: "Detoxifying steam infused with local medicinal herbs.", duration: "30 min", price: "$25" },
  { name: "Tea Leaf Body Scrub", description: "Exfoliating scrub of green tea, coconut and honey.", duration: "45 min", price: "$35" },
  { name: "Gym", description: "Complimentary for Full Board guests.", duration: "60 min", price: "$3" },
  { name: "Pool Table (Billiards)", description: "Complimentary for Full Board guests.", duration: "30 min", price: "$5" },
  { name: "Tennis", description: "Complimentary tennis court access for Full Board guests. USD 10 for 1 hour at night.", duration: "1 hour", price: "$6" },
  { name: "Badminton", description: "Book a court through Reception. USD 5 for 1 hour at night.", duration: "1 hour", price: "$3" },
];

// Road distance and driving time from the villa (Google Maps pin), from OpenStreetMap routing (OSRM),
// plus about 25% for real traffic. Times are by car and can be longer in heavy traffic.
export const destinations: Destination[] = [
  { name: "Madu River", description: "Mangrove boat safaris and river islands.", distance: "30 km · about 50 min" },
  { name: "Kanneliya Forest Reserve", description: "Waterfalls and rainforest trails.", distance: "33 km · about 1 hour" },
  { name: "Bentota & Ahungalla beaches", description: "Golden beaches on the south-west coast.", distance: "35 to 40 km · about 1 hour" },
  { name: "Galle Fort", description: "Historic Dutch fort, cafés and boutiques.", distance: "52 km · about 1 hr 10 min" },
  { name: "Sinharaja Rainforest", description: "UNESCO World Heritage rainforest with endemic wildlife (Kudawa entrance).", distance: "73 km · about 2 hours" },
]

// Same source as above; the airport and Colombo times use the Southern Expressway.
export const travelTimes = [
  { from: "Bandaranaike International Airport", time: "124 km · about 2 hr 30 min" },
  { from: "Colombo", time: "93 km · about 2 hours" },
  { from: "Galle", time: "52 km · about 1 hr 10 min" },
  { from: "Bentota", time: "39 km · about 1 hour" },
]

// Bookable extras. "stay" = charged once per booking.
export const extras: Extra[] = [
  {
    id: "cooking-service",
    name: "Cooking service for your own groceries",
    description: "Bring your own groceries and our chef cooks them. USD 5 per person per meal, covering the chef, gas, water and electricity. Order each meal from your QR code; it goes on your room bill.",
    price: 5,
    unit: "person-meal",
  },
];

export const faqs: Faq[] = [
  { question: "What are the check-in and check-out times?", answer: "Check-in is from 2:00 PM and check-out is at 12:00 PM (noon). Early check-in and late check-out are subject to availability, should be requested in advance, and additional charges may apply." },
  { question: "Which meal plans are available?", answer: "Room Only (RO), Bed & Breakfast (BB), Half Board (HB) and Full Board (FB). Prices shown on the website are Bed & Breakfast rates. You choose your meal plan when you book, and the price updates to match." },
  { question: "How do I confirm my booking?", answer: "A 50% advance payment of the total booking amount is required to confirm the reservation. The remaining balance is settled on arrival." },
  { question: "Can I cancel my booking?", answer: "Once a booking is confirmed, it cannot be cancelled. Any advance payment or deposit is subject to the property's booking terms." },
  { question: "Which payment methods do you accept?", answer: "Bank transfer, cash and card. Specific online payment options can be confirmed with Reception." },
  { question: "Is the Tea Factory visit really free?", answer: "Yes. All villa guests can visit the Athukorala Tea Factory free of charge, including tea tasting and the opportunity to purchase tea." },
  { question: "Are children welcome?", answer: "Children of all ages are welcome and may stay with their parents or guardians. No special facilities are provided for children, and additional person charges for the room or meal plan apply." },
  { question: "Are pets allowed?", answer: "Sorry, pets are not allowed on the property." },
  { question: "Can I smoke or bring alcohol?", answer: "Smoking is permitted in designated outdoor areas only. Please don't smoke inside guest rooms. Guests may bring their own alcohol, subject to property rules. After 11:00 PM no services are provided for parties or alcohol-related activities." },
];

// Gallery photos - add `src` to each when the real photos are uploaded.
export const gallery: GalleryPhoto[] = [
  { label: "The tea garden", category: "Tea", tall: true, src: "/images/gallery/tea-pluckers.jpg" },
  { label: "Kurunduwatta Villa", category: "Stay", src: "/images/stays/full-villa-exterior.jpg" },
  { label: "Swimming pool", category: "Wellness", src: "/images/gallery/swimming-pool.jpg" },
  { label: "Athukorala Tea Factory", category: "Tea", tall: true, src: "/images/gallery/tea-factory.jpg" },
  { label: "Garden cottages", category: "Stay", src: "/images/gallery/garden-cottage.jpg" },
  { label: "Ayurveda spa", category: "Wellness", src: "/images/gallery/ayurveda-oil.jpg" },
  { label: "Sri Lankan rice & curry", category: "Dining", tall: true, src: "/images/menu/rice-curry.jpg" },
  { label: "Kayaking & boat rides", category: "Activities", src: "/images/gallery/kayaking-lake.jpg" },
  { label: "Live BBQ night", category: "Dining", src: "/images/gallery/bbq-grill-night.jpg" },
  { label: "Sri Lankan seafood curry pot", category: "Dining", src: "/images/menu/seafood-curry.jpg" },
  { label: "Kothu roti", category: "Dining", src: "/images/menu/kottu.jpg" },
  { label: "Hot butter cuttlefish", category: "Dining", src: "/images/menu/cuttlefish.jpg" },
  { label: "Tea tasting", category: "Tea", src: "/images/gallery/tea-tasting.jpg" },
  { label: "Double Suite Room", category: "Stay", tall: true, src: "/images/stays/suite-bedroom.jpg" },
  { label: "Horse riding", category: "Activities", src: "/images/gallery/horse-riding-grounds.jpg" },
  { label: "High Tea", category: "Dining", src: "/images/gallery/high-tea.jpg" },
  { label: "Gym & tennis court", category: "Wellness", src: "/images/gallery/gym-cardio.jpg" },
  { label: "ATV ride", category: "Activities", tall: true, src: "/images/gallery/atv-bike-01.jpg" },
];

export const facilities = [
  { title: "Swimming Pool", text: "For all guests" },
  { title: "Spa & Ayurveda", text: "Traditional treatments" },
  { title: "Tea Factory Visit", text: "Free, with tea tasting" },
  { title: "Restaurant", text: "Sri Lankan & international" },
  { title: "Gym & Billiards", text: "Free for Full Board guests" },
  { title: "Tennis & Badminton", text: "Courts by the hour" },
];

export const stats = [
  { value: "4", label: "rooms in Kurunduwatta Villa" },
  { value: "4", label: "garden cottages" },
  { value: "Free", label: "Tea Factory visit for guests" },
  { value: "8", label: "guests in the full villa" },
];

// Homepage text and photos. Words between *asterisks* are shown in italic colour.
const galleryPhoto = (label: string) => ({ label, src: gallery.find((photo) => photo.label === label)?.src ?? "" });
export const homepage: HomeContent = {
  hero: {
    eyebrow: "Tea Garden Hotel · Pitigala, Sri Lanka",
    title: "Wake up in the heart of a *tea garden*",
    photo: "/images/gallery/villa-dusk-palms.jpg",
    photoPosition: "object-[78%_50%]",
  },
  intro: {
    eyebrow: "Welcome to Kurunduwatta",
    title: "Not simply a place to stay, but a place to experience the journey of *Ceylon Tea*.",
  },
  stats,
  facilitiesTitle: "At the villa",
  facilities,
  headings: {
    stays: { eyebrow: "Stay", title: "Villa rooms & cottages" },
    experiences: { eyebrow: "Experiences", title: "Things to do" },
    gallery: { eyebrow: "Gallery", title: "Moments at Kurunduwatta" },
    offers: { eyebrow: "Offers", title: "Special offers" },
    reviews: { eyebrow: "Guest stories", title: "Kind words from our guests" },
    location: { eyebrow: "Location", title: "Find us in Pitigala" },
  },
  highlights: [
    { title: "Dining", line: "Sri Lankan & international cuisine", photo: "/images/gallery/dining-highlight.jpg" },
    { title: "Wellness", line: "Spa, Ayurveda & fitness", photo: "/images/gallery/spa-treatment-room.jpg" },
  ],
  galleryPhotos: ["The tea garden", "Kurunduwatta Villa", "Athukorala Tea Factory", "Swimming pool", "Garden cottages", "Live BBQ night"].map(galleryPhoto),
  travelTimes,
  closing: {
    eyebrow: "Reserve",
    title: "Your tea garden escape awaits",
    text: "Every stay includes a free visit to the Athukorala Tea Factory with tea tasting.",
  },
};
