# Kurunduwatta Villa — Tea Garden Hotel, Pitigala

Website for Kurunduwatta Villa, a luxury tea garden villa & hotel in Pitigala, Sri Lanka.

> **Status:** site outline with **example content**. All pages are filled with sample text, prices and details (in `src/data/placeholder.ts`) to show the design — replace them with real content, photos and integrations.

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in keys when available
npm run dev                  # http://localhost:3000
```

## Sitemap

| Route | Page | Planned content |
| --- | --- | --- |
| `/` | Home | Hero (3D / video) + booking search, intro, stays, experiences, dining & wellness, gallery, offers, testimonials, location, booking CTA |
| `/stay` | Villas & Rooms | All villas, suites and rooms, filters |
| `/stay/[slug]` | Stay detail | Gallery / 360° tour, description, amenities, details, book button |
| `/experiences` | Experiences | Activities and nearby destinations |
| `/experiences/[slug]` | Experience detail | Description, itinerary, enquiry |
| `/dining` | Dining | Restaurant, Sri Lankan cuisine, private dining, menus |
| `/wellness` | Wellness | Spa & Ayurveda, yoga, pool & gardens |
| `/offers` | Offers | Packages and seasonal rates |
| `/gallery` | Gallery | Filterable photo/video gallery with lightbox |
| `/location` | Location | Map, travel times, nearby destinations |
| `/about` | Our Story | Heritage, philosophy, team |
| `/contact` | Contact | Contact details, enquiry form |
| `/booking` | Booking | Search → choose stay → extras → details → confirmation |
| `/privacy`, `/terms` | Legal | Policies |
| `/api/availability` | API | Room availability from booking engine |

## Technology map

| Technology | Used for | Where |
| --- | --- | --- |
| Next.js (App Router) + React | Pages, routing, SEO metadata, sitemap | `src/app` |
| TypeScript | Application logic and content types | everywhere, `src/lib/types.ts` |
| GSAP + ScrollTrigger | Scroll reveals, pinned horizontal gallery | `components/motion/Reveal.tsx`, `components/sections/GalleryStrip.tsx` |
| Three.js (React Three Fiber) | 3D hero visual | `components/three/HeroScene.tsx` |
| Framer Motion | Page transitions, menu, hero text | `components/motion/PageTransition.tsx`, `app/template.tsx` |
| Lenis | Smooth scrolling (synced with GSAP) | `components/providers/SmoothScroll.tsx` |
| Tailwind CSS (+ SCSS available) | Styling, brand tokens, responsive layout | `src/app/globals.css` |
| Headless CMS | Rooms, experiences, offers, testimonials | `src/lib/cms.ts` (placeholder data in `src/data`) |
| Cloudinary | Optimized images & video | `src/lib/cloudinary.ts` |
| Mapbox | Location map | `components/sections/LocationMap.tsx` |
| Booking API | Availability & reservations | `src/lib/booking.ts`, `app/api/availability` |
| Google Analytics 4 | Visits, booking events, conversions | `components/providers/Analytics.tsx`, `src/lib/analytics.ts` |

## Project structure

```
src/
  app/            routes (one folder per page)
  components/
    layout/       header, footer
    providers/    smooth scroll, analytics
    motion/       GSAP & Framer Motion wrappers
    three/        Three.js scenes
    sections/     page sections and cards
    ui/           buttons, headings, containers, placeholders
  data/           placeholder content (until CMS is connected)
  lib/            CMS, Cloudinary, booking, analytics, site config
```

## Next steps

- [x] Logo and colour theme
- [ ] Final fonts and brand guidelines
- [ ] Real copy for every page
- [ ] Photography & video → Cloudinary
- [ ] Choose and connect headless CMS
- [ ] Choose and connect booking engine
- [ ] Exact map location and Mapbox token
- [ ] Contact form delivery (email / CRM)
- [ ] Analytics ID and conversion events

## Brand & theme

Colours come from the logo (`public/images/logo.png`) and are defined as tokens in `src/app/globals.css`:

| Token | Colour | Use |
| --- | --- | --- |
| `leaf` | `#B5D343` | Logo lime — accents, highlights |
| `amber` | `#FFA91A` | Logo amber — buttons, eyebrows on dark |
| `forest` | `#13281B` | Deep tea green — dark sections, text |
| `moss` | `#22432D` | Mid green — gradients, hovers |
| `cream` | `#F7F6EE` | Page background |
| `mist` | `#E7EBD8` | Soft green panels |

`leaf-deep` and `amber-deep` are darker versions of the logo colours for readable text on light backgrounds.
