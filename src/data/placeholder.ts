// Example content used until the headless CMS is connected.
// Everything here is sample text to show the layout - replace with real details.
import type {
  Destination,
  Experience,
  Extra,
  Faq,
  MenuItem,
  Offer,
  Review,
  Stay,
  Treatment,
} from "@/lib/types";

const image = (alt: string) => ({ src: "", alt });

export const stays: Stay[] = [
  {
    slug: "tea-garden-villa",
    name: "Tea Garden Villa",
    category: "villa",
    summary: "A private two-bedroom villa opening onto rows of tea, with its own plunge pool.",
    description:
      "Set apart at the edge of the tea garden, this villa is our most private retreat. Two bedrooms open onto a wide timber veranda and a plunge pool that looks straight across the tea bushes to the misty hills beyond. Mornings begin with fresh estate tea brought to your door; evenings end with dinner served by lantern light on the terrace.",
    guests: 4,
    size: "120 m²",
    bed: "2 King beds",
    view: "Tea garden & hills",
    priceFrom: 280,
    amenities: ["Private plunge pool", "Veranda with daybeds", "Outdoor rain shower", "Air conditioning", "Minibar & tea station", "Free Wi-Fi", "In-villa dining", "Daily housekeeping"],
    image: image("Tea Garden Villa"),
  },
  {
    slug: "tea-makers-suite",
    name: "Tea Maker's Suite",
    category: "suite",
    summary: "A spacious suite with a balcony right above the tea rows.",
    description:
      "Named in honour of the tea makers who have worked this estate for generations, this suite pairs warm timber, handloom fabrics and a deep soaking tub. A private balcony looks straight over the tea rows — perfect for an afternoon cup of fresh Ceylon tea.",
    guests: 2,
    size: "65 m²",
    bed: "1 King bed",
    view: "Tea rows",
    priceFrom: 190,
    amenities: ["Private balcony", "Soaking tub", "Rain shower", "Air conditioning", "Tea & coffee station", "Free Wi-Fi", "Bathrobes & slippers"],
    image: image("Tea Maker's Suite"),
  },
  {
    slug: "hillside-suite",
    name: "Hillside Suite",
    category: "suite",
    summary: "Sweeping valley views from a corner suite on the hillside.",
    description:
      "Perched on the slope above the estate, the Hillside Suite wraps around a corner with floor-to-ceiling windows on two sides. Watch the mist lift off the valley in the morning and the sun set over the hills in the evening.",
    guests: 3,
    size: "58 m²",
    bed: "1 King bed + day bed",
    view: "Valley & hills",
    priceFrom: 170,
    amenities: ["Panoramic windows", "Sitting area", "Rain shower", "Air conditioning", "Tea & coffee station", "Free Wi-Fi"],
    image: image("Hillside Suite"),
  },
  {
    slug: "planters-room",
    name: "Planter's Room",
    category: "room",
    summary: "Classic colonial-style room inspired by the old tea planters' bungalows.",
    description:
      "Polished floors, four-poster bed and a writing desk by the window — the Planter's Room is a nod to the bungalows of Ceylon's early tea planters, with every modern comfort added.",
    guests: 2,
    size: "38 m²",
    bed: "1 Queen four-poster",
    view: "Garden",
    priceFrom: 120,
    amenities: ["Four-poster bed", "Writing desk", "Rain shower", "Air conditioning", "Free Wi-Fi"],
    image: image("Planter's Room"),
  },
  {
    slug: "family-bungalow",
    name: "Family Bungalow",
    category: "villa",
    summary: "Two connected rooms and a shared lounge — ideal for families.",
    description:
      "A self-contained bungalow with two bedrooms, a lounge and a garden lawn where children can play safely. Cots, extra beds and a children's menu are available on request.",
    guests: 5,
    size: "95 m²",
    bed: "1 King + 2 Twin beds",
    view: "Garden lawn",
    priceFrom: 230,
    amenities: ["Two bedrooms", "Family lounge", "Private lawn", "Air conditioning", "Kids' amenities", "Free Wi-Fi"],
    image: image("Family Bungalow"),
  },
];

export const experiences: Experience[] = [
  {
    slug: "tea-plantation-walk",
    title: "Tea Plantation Walk & Tasting",
    summary: "Walk the estate with our tea maker and taste Ceylon tea fresh from the leaf.",
    description:
      "Join our tea maker at sunrise as the pluckers begin their day. Learn how the two leaves and a bud are picked, then follow the leaf to a nearby factory to see withering, rolling and drying. Finish with a guided tasting of low-grown Ceylon teas on the veranda.",
    duration: "3 hours",
    price: "From $25 per person",
    priceFrom: 25,
    includes: ["Guided estate walk", "Tea factory visit", "Tasting of 5 teas", "Breakfast basket"],
    image: image("Tea plantation walk"),
  },
  {
    slug: "tea-blending-workshop",
    title: "Tea Blending Workshop",
    summary: "Blend your own Ceylon tea with our tea maker.",
    description:
      "Learn how different Ceylon teas are graded and tasted, then create your own blend with estate tea, dried flowers and spices. Your blend is packed in a tin to take home.",
    duration: "2 hours",
    price: "From $15 per person",
    priceFrom: 15,
    includes: ["Tea grading & tasting", "Personal blend", "Take-home tea tin"],
    image: image("Tea blending"),
  },
  {
    slug: "sinharaja-rainforest-trek",
    title: "Sinharaja Rainforest Trek",
    summary: "A guided day in Sri Lanka's UNESCO-listed rainforest.",
    description:
      "Trek with an experienced naturalist through Sinharaja, home to endemic birds, giant squirrels and waterfalls. A picnic lunch is served by a forest stream.",
    duration: "Full day",
    price: "From $65 per person",
    priceFrom: 65,
    includes: ["Naturalist guide", "Return transport", "Park entry", "Picnic lunch"],
    image: image("Sinharaja rainforest"),
  },
  {
    slug: "madu-river-safari",
    title: "Madu River Boat Safari",
    summary: "Glide through mangroves and visit the river's small islands.",
    description:
      "Explore the mangrove channels of the Madu River by boat, spotting monitor lizards, kingfishers and water monitors, with a stop at one of the river's small islands.",
    duration: "Half day",
    price: "From $40 per person",
    priceFrom: 40,
    includes: ["Boat ride", "Return transport", "Island visit"],
    image: image("Madu River"),
  },
  {
    slug: "village-cooking-class",
    title: "Village Cooking Class",
    summary: "Cook rice and curry the Sri Lankan way, over a wood fire.",
    description:
      "Pick vegetables from the garden, grind spices on a stone and cook five curries in clay pots with our village cooks. Then sit down to enjoy the meal you made.",
    duration: "3 hours",
    price: "From $30 per person",
    priceFrom: 30,
    includes: ["Garden picking", "Hands-on cooking", "Lunch", "Recipe cards"],
    image: image("Cooking class"),
  },
  {
    slug: "galle-fort-day-trip",
    title: "Galle Fort Day Trip",
    summary: "Explore the UNESCO-listed Dutch fort and its ramparts.",
    description:
      "Wander cobbled streets, boutiques and cafés inside Galle Fort, walk the ramparts at sunset and stop at a beach on the way back.",
    duration: "Full day",
    price: "From $55 per person",
    priceFrom: 55,
    includes: ["Private car & driver", "Guided fort walk", "Beach stop"],
    image: image("Galle Fort"),
  },
];

export const offers: Offer[] = [
  {
    slug: "stay-longer",
    title: "Stay Longer, Save More",
    summary: "Stay 4 nights or more and save on your room rate.",
    saving: "Save 20%",
    includes: ["20% off the best available rate", "Daily breakfast", "One tea plantation walk"],
    validUntil: "31 March 2027",
  },
  {
    slug: "honeymoon-escape",
    title: "Honeymoon Escape",
    summary: "A romantic stay in the tea garden for newlyweds.",
    saving: "From $650",
    includes: ["3 nights in the Tea Garden Villa", "Candlelit dinner", "Couple's spa treatment", "Floral bed decoration"],
    validUntil: "31 December 2026",
  },
  {
    slug: "tea-and-wellness",
    title: "Tea & Wellness Retreat",
    summary: "Slow down with daily yoga, Ayurveda and estate teas.",
    saving: "From $480",
    includes: ["3 nights full board", "Daily yoga", "Two Ayurveda treatments", "Tea tasting"],
    validUntil: "30 June 2027",
  },
];

const ratings = (rooms: number, service: number, food: number, location: number, value: number) => ({
  rooms,
  service,
  food,
  location,
  value,
});

export const reviews: Review[] = [
  {
    id: "r1",
    rating: 5,
    categories: ratings(5, 5, 5, 5, 5),
    title: "Waking up in the tea garden was magical",
    text: "Waking up to the tea garden and the sound of birds was magical. The staff felt like family by the end of our stay, and the plunge pool looking over the tea rows is something we will never forget.",
    author: "Sarah & James",
    origin: "United Kingdom",
    stayedOn: "2026-08",
    tripType: "Couple",
    staySlug: "tea-garden-villa",
    reply: "Thank you Sarah & James! It was a joy to host you — the whole team sends their best.",
  },
  {
    id: "r2",
    rating: 5,
    categories: ratings(5, 5, 5, 4, 5),
    title: "Best rice and curry in Sri Lanka",
    text: "The best rice and curry we had in Sri Lanka, and the cooking class was the highlight of our trip. We learned so much from the village cooks.",
    author: "Lena M.",
    origin: "Germany",
    stayedOn: "2026-07",
    tripType: "Friends",
    staySlug: "hillside-suite",
    reply: null,
  },
  {
    id: "r3",
    rating: 5,
    categories: ratings(5, 5, 4, 5, 5),
    title: "A perfect break between the beach and the hills",
    text: "Peaceful, green and beautifully looked after. A perfect break between the beach and the hills, and only an hour from Bentota.",
    author: "Ruwan P.",
    origin: "Colombo, Sri Lanka",
    stayedOn: "2026-06",
    tripType: "Family",
    staySlug: "family-bungalow",
    reply: null,
  },
  {
    id: "r4",
    rating: 4,
    categories: ratings(4, 5, 5, 3, 4),
    title: "Wonderful stay, a little remote",
    text: "Lovely suite and incredibly warm service. The road up is narrow and it takes time to get here, so arrange a transfer with the villa — worth it once you arrive.",
    author: "Marco T.",
    origin: "Italy",
    stayedOn: "2026-05",
    tripType: "Couple",
    staySlug: "tea-makers-suite",
    reply: "Grazie Marco! You're right — we now send every guest a map and offer transfers from anywhere on the island.",
  },
  {
    id: "r5",
    rating: 5,
    categories: ratings(5, 5, 5, 5, 5),
    title: "The tea walk at sunrise is a must",
    text: "Our tea maker showed us how the leaves are plucked and processed, then we tasted five teas on the veranda. Simple, authentic and beautiful.",
    author: "Aiko S.",
    origin: "Japan",
    stayedOn: "2026-04",
    tripType: "Solo",
    staySlug: "planters-room",
    reply: null,
  },
  {
    id: "r6",
    rating: 5,
    categories: ratings(5, 4, 5, 5, 5),
    title: "Our kids loved it",
    text: "The Family Bungalow gave us lots of space and the children played on the lawn every evening. The staff even made a special menu for our little one.",
    author: "The Fernando family",
    origin: "Australia",
    stayedOn: "2026-03",
    tripType: "Family",
    staySlug: "family-bungalow",
    reply: null,
  },
];

export const menu: { category: string; items: MenuItem[] }[] = [
  {
    category: "Breakfast",
    items: [
      { name: "Sri Lankan breakfast", description: "Hoppers, string hoppers, pol sambol and dhal curry." },
      { name: "Garden fruit platter", description: "Papaya, pineapple, rambutan and passion fruit from the estate." },
      { name: "Kiribath", description: "Milk rice with lunu miris and jaggery." },
    ],
  },
  {
    category: "Lunch & Dinner",
    items: [
      { name: "Rice & curry", description: "Red rice with seven curries cooked in clay pots." },
      { name: "Southern fish ambul thiyal", description: "Sour fish curry with goraka, a Galle District classic." },
      { name: "Lamprais", description: "Rice, meat curry and sambols baked in a banana leaf." },
    ],
  },
  {
    category: "Desserts & Tea",
    items: [
      { name: "Watalappan", description: "Jaggery and coconut custard with cardamom." },
      { name: "Curd & treacle", description: "Buffalo curd with kithul treacle." },
      { name: "Estate tea selection", description: "Low-grown black teas, green tea and herbal infusions." },
    ],
  },
];

export const treatments: Treatment[] = [
  { name: "Abhyanga Massage", description: "Full-body Ayurvedic oil massage with warm herbal oils.", duration: "60 min", price: "$45" },
  { name: "Shirodhara", description: "A steady stream of warm oil over the forehead to calm the mind.", duration: "45 min", price: "$50" },
  { name: "Herbal Steam Bath", description: "Detoxifying steam infused with local medicinal herbs.", duration: "30 min", price: "$25" },
  { name: "Tea Leaf Body Scrub", description: "Exfoliating scrub of green tea, coconut and honey.", duration: "45 min", price: "$35" },
];

export const destinations: Destination[] = [
  { name: "Sinharaja Rainforest", description: "UNESCO World Heritage rainforest with endemic wildlife.", distance: "approx. 1 hr 30 min" },
  { name: "Madu River", description: "Mangrove boat safaris and river islands.", distance: "approx. 1 hr" },
  { name: "Bentota & Ahungalla beaches", description: "Golden beaches on the south-west coast.", distance: "approx. 1 hr" },
  { name: "Galle Fort", description: "Historic Dutch fort, cafés and boutiques.", distance: "approx. 1 hr 15 min" },
  { name: "Kanneliya Forest Reserve", description: "Waterfalls and rainforest trails.", distance: "approx. 1 hr 15 min" },
];

export const travelTimes = [
  { from: "Bandaranaike International Airport", time: "approx. 3 hours" },
  { from: "Colombo", time: "approx. 2 hr 30 min" },
  { from: "Galle", time: "approx. 1 hr 15 min" },
  { from: "Bentota", time: "approx. 1 hour" },
];

export const extras: Extra[] = [
  { id: "airport-transfer", name: "Airport transfer", description: "Private air-conditioned car from Bandaranaike International Airport (one way).", price: 90, unit: "stay" },
  { id: "half-board", name: "Half board", description: "Add a three-course dinner every evening to your bed & breakfast stay.", price: 30, unit: "person-night" },
  { id: "celebration", name: "Celebration setup", description: "Flowers, cake and a bottle of sparkling wine in your room on arrival.", price: 60, unit: "stay" },
  { id: "early-check-in", name: "Early check-in", description: "Your room ready from 10:00 AM, subject to confirmation.", price: 40, unit: "stay" },
];

export const faqs: Faq[] = [
  { question: "What are the check-in and check-out times?", answer: "Check-in is from 2:00 PM and check-out is until 11:00 AM. Early check-in and late check-out are available on request." },
  { question: "Do you offer airport transfers?", answer: "Yes. We can arrange a private air-conditioned car from the airport or anywhere in Sri Lanka." },
  { question: "Is breakfast included?", answer: "Breakfast is included with all direct bookings." },
  { question: "Are children welcome?", answer: "Absolutely. Our Family Bungalow is designed for families, and cots and extra beds are available." },
  { question: "Is there Wi-Fi?", answer: "Free Wi-Fi is available in all rooms and public areas." },
];

export const facilities = [
  { title: "Infinity Pool", text: "Overlooking the tea garden" },
  { title: "Ayurveda Spa", text: "Traditional treatments" },
  { title: "Garden Restaurant", text: "Sri Lankan & international" },
  { title: "Tea Tastings", text: "Estate teas every afternoon" },
  { title: "Airport Transfers", text: "Private car on request" },
  { title: "Free Wi-Fi", text: "Throughout the property" },
];

export const stats = [
  { value: "5", label: "acres of tea garden" },
  { value: "12", label: "rooms, suites & villas" },
  { value: "1 hr", label: "to the south coast beaches" },
  { value: "4.9", label: "average guest rating" },
];
