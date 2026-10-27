# Kurunduwatta Villa — Tea Garden Hotel, Pitigala

Website for Kurunduwatta Villa & Cottages, a Tea Garden Hotel in Pitigala, Sri Lanka, operated by Athukorala Group (Pvt) Ltd.

> **Status:** real property details from the Kurunduwatta Villa & Cottages information report (rooms, rates, dining, activities, packages, policies, contacts) are in `src/data/placeholder.ts` and `src/lib/site.ts`. Still sample: spa treatment menu, travel times, nearby destinations and photos.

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
| `/booking` | Booking | Working 5-step flow: dates → choose stay → extras → details → confirmation |
| `/reviews` | Guest Reviews | Rating summary, category scores, filterable reviews with villa replies |
| `/reviews/write` | Write a review | Public review (moderated) or private feedback to the team |
| `/privacy`, `/terms` | Legal | Policies |
| `/api/availability` | API | Room availability for dates & party size |
| `/api/bookings` | API | Creates a booking request, returns a reference |
| `/api/reviews` | API | Emails reviews & feedback to the team (validated, spam honeypot) |
| `/api/contact` | API | Emails contact enquiries to the team + copy to guest |
| `/admin` | Staff admin | Bookings dashboard and occupancy calendar (password protected) |
| `/api/availability/calendar` | API | Booked nights for a room, for the availability calendar |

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
| Google Maps (embed) | Interactive location map + directions | `components/sections/LocationMap.tsx` |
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
- [x] Real property details, rates, menus, activities and policies
- [x] Real Google reviews (5)
- [ ] Real travel times and nearby destinations
- [ ] Photography & video → Cloudinary
- [ ] Choose and connect headless CMS
- [x] Booking flow (example data)
- [ ] Choose and connect booking engine & payment gateway
- [x] Exact map location (Google Maps)
- [x] Reviews & feedback pages (example data)
- [ ] Review moderation in CMS + feedback emails
- [x] Email delivery for bookings, enquiries and feedback (needs Resend key or SMTP details)
- [ ] Analytics ID and conversion events

## Booking flow

`/booking` is a working 5-step booking flow running on example data:

| Step | What happens | Code |
| --- | --- | --- |
| 1. Dates & guests | Dates, adults, children, validated (no past dates, max 30 nights) | `components/booking/StepDates.tsx` |
| 2. Choose your stay | Calls `GET /api/availability`; rooms that don't fit the party are disabled | `components/booking/StepStay.tsx` |
| 3. Make it special | Meal plan (RO / BB / HB / FB), extras and experiences (kayaks, boat rides and ATV bikes are priced per unit) | `components/booking/StepExtras.tsx` |
| 4. Your details | Guest details, arrival time, requests, payment choice, terms | `components/booking/StepDetails.tsx` |
| 5. Confirmation | Calls `POST /api/bookings`, shows booking reference and next steps | `components/booking/StepConfirmation.tsx` |

- A live price summary (room, meal plan, package, extras, 10% service charge, total) sits beside every step — `components/booking/BookingSummary.tsx`.
- Prices are calculated in one place, `src/lib/pricing.ts`, and recalculated on the server when booking:
  - **Meal plans:** each room's RO / BB / HB / FB nightly rate from the property report. Gym, tennis and pool table are free with Full Board.
  - **Packages** (via `?offer=`): Long Stay 5 / 7 nights (applied as a saving, never more than the normal rate), Honeymoon $325, Tea Garden Holiday $275 and Ceylon Tea Experience $300 per room per night. Packages without meals add the meal plan as a supplement. They don't apply to the Full Villa; the summary explains when a package can't be used.
- Links can pre-fill the flow: `/booking?checkIn=2026-12-01&checkOut=2026-12-05&guests=2&stay=villa-double-suite&offer=honeymoon-romantic-escape`
- Analytics events: `booking_step`, `booking_complete`.


## Reviews & feedback

- `/reviews` shows the overall Google rating (4.7 from 15 reviews), star breakdown and featured reviews, with trip-type filter and sorting. It also outputs schema.org rating data for Google.
- `/reviews/write` lets guests either **write a public review** or **send private feedback** to the team. Links can pre-fill it, e.g. a post-stay email: `/reviews/write?type=feedback&ref=KV-WJ7GD8`.
- After a public review, guests are invited to also review on Google (`site.googleReview`).
- Reviews and feedback are **saved in the database** (`src/lib/review-store.ts`) and emailed to the team. Reviews appear on the site only after approval in **Admin → Reviews**, where staff can also add a public reply. Only the guest's first name is shown.

## Emails (bookings, enquiries, feedback)

| Form | Sent to | Guest gets a copy |
| --- | --- | --- |
| Booking request (`/api/bookings`) | `BOOKING_EMAIL_TO` (booking@kurunduwattavilla.com) | Yes |
| Contact enquiry (`/api/contact`) | `ENQUIRY_EMAIL_TO` (booking@kurunduwattavilla.com) | Yes |
| Private feedback & new reviews (`/api/reviews`) | `FEEDBACK_EMAIL_TO` (info@kurunduwattavilla.com) | No |

Emails to the villa have **reply-to** set to the guest, so the team can just press Reply. If the villa email can't be sent, the guest is told to call / WhatsApp instead.

**Setup** — copy `.env.example` to `.env.local` and fill in **one** option (code: `src/lib/email.ts`):

1. **Resend** (free up to 3,000 emails/month): create an account at resend.com, verify the domain `kurunduwattavilla.com` (add the DNS records it shows), then set `RESEND_API_KEY`.
2. **Own mailbox (SMTP)**: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` from the email provider (e.g. Google Workspace needs an App Password).

`EMAIL_FROM` must be an address on the verified domain / the SMTP account. With nothing set, emails are printed to the server log instead of sent.

## Bookings database, availability & staff admin

Every booking is saved in a database and real availability is checked before a booking is accepted.

- **Room inventory** (`src/lib/inventory.ts`): the villa has 4 rooms (1 Single, 2 Double, 1 Double Suite). The Full Villa uses all 4, so it conflicts with every villa room booking, and two Double Rooms can be booked separately on the same night. The 4 garden cottages (01 to 04) are standalone units, each booked on its own; a cottage is priced by party size (Double for 2, Triple for 3, Family for 4), with Cottages 01 & 02 and 03 & 04 sharing a rate card.
- **Which bookings block dates:** confirmed bookings, bookings with a paid advance, and new requests for **48 hours** (while the team reviews them). Cancelled bookings never block.
- **No double bookings:** the availability check and the save run in one locked database transaction (`src/lib/reservations.ts`).
- **Guests:** booking step 2 shows "Booked for your dates"; each room page has an **availability calendar** (`/api/availability/calendar`) with "Book these dates".
- **Staff admin** (`/admin`, password `ADMIN_PASSWORD`): list of bookings (upcoming / past / all) with Confirm, Mark advance paid, Cancel and Reopen, plus an **occupancy calendar** per night. Card payments are marked paid automatically.
- **Phone / WhatsApp / walk-in bookings** (`/admin/new`): staff must add bookings taken outside the website, so the website can't sell the same room. The price is filled in from the website rates unless a total is typed.
- **Block dates** (`/admin/new?mode=block`): close a room or the whole villa (maintenance, private use). Blocks show hatched in the occupancy calendar and can be removed again.
- **Guest emails on Confirm / Cancel:** confirming a booking emails the guest a confirmation (dates, check-in time, meal plan, amounts, address and map, plus a pay link if the advance is unpaid); cancelling emails a cancellation. Untick "Email the guest" to skip it.
- **Card payment link:** a button on each unpaid booking creates a 48-hour payment link to copy or send on WhatsApp.

**Database:** in local development a built-in PostgreSQL (PGlite) stores data in `./.data/pglite` (git-ignored). For production set `DATABASE_URL` to a hosted PostgreSQL (e.g. Neon or Supabase); the tables are created automatically.

## Payments (50% advance by card)

When a guest chooses **Card payment** in the booking, the confirmation shows **"Pay your 50% advance now"**:

1. `POST /api/payments/checkout` turns the signed booking offer into a gateway checkout (redirect or form POST).
2. The guest pays on the gateway's page. Until the company's gateway is connected, the built-in **test gateway** (`/payment/test-gateway`) stands in for it, with Pay / Simulate failure / Cancel buttons and no real money.
3. The guest returns to `/payment/result`: **Advance received**, **Payment didn't go through** (with "Try again") or **Payment cancelled**.
4. On success, the team gets **"Advance received for KV-XXXX"** and the guest gets a **receipt** by email, with the PDF receipt attached.
5. The success page has **Download receipt (PDF)** (`/api/payments/receipt`), with logo, booking, advance paid, balance due and transaction ID. Test payments are stamped **TEST PAYMENT**.

Every booking email to the guest includes a **"Pay your advance"** button (`/payment/pay`), so guests can also pay later, within 48 hours. Paid or cancelled bookings can't be paid twice.

Amounts, references and results are signed with `PAYMENT_SIGNING_SECRET`, so they can't be changed in the browser.

**To connect the real gateway:** add an adapter in `src/lib/payments/providers.ts` (`createCheckout` + `verifyNotification`, following the gateway's integration guide), set `PAYMENT_PROVIDER` and the merchant keys in `.env.local`. The gateway's server notification URL is `/api/payments/notify/{provider}`. The test gateway switches off automatically.

## Spam protection, analytics & SEO

- **Spam protection:** the booking, contact and review forms use **Cloudflare Turnstile** (free) once `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` are set. Hidden "honeypot" fields also catch simple bots.
- **Analytics:** Google Analytics 4 (`NEXT_PUBLIC_GA_ID`) loads **only after the visitor accepts** the cookie notice. "Cookie settings" in the footer reopens it. Events: `booking_step`, `booking_complete`, `payment_start`, `enquiry_sent`, `review_submitted`, `whatsapp_click`.
- **SEO:** hotel details for Google (address, map pin, check-in times, price range, rating) on every page (`src/lib/seo.ts`), a share image for Facebook / WhatsApp (`src/app/opengraph-image.tsx`), sitemap and robots.

## Deploying

1. Push to GitHub, then import the repo in **Vercel** (or Netlify).
2. Add the environment variables from `.env.example` in the hosting settings: at least `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, `ADMIN_PASSWORD`, `PAYMENT_SIGNING_SECRET`, the email settings, and optionally Turnstile and Google Analytics.
3. Add the domain `kurunduwattavilla.com` in the hosting dashboard and update the DNS records at DreamHost as shown.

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
