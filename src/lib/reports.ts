// Reports for the villa team (server only): revenue & occupancy, today's arrivals and
// departures, where bookings come from, and the kitchen's meal counts.
//
// Which bookings count: everything that holds its dates - confirmed, paid, or a new
// request still inside its hold. Cancelled bookings and expired holds are left out.
// Blocked dates (maintenance, private use) are not bookings; they only reduce the
// rooms that could be sold.
import { getStays } from "./cms";
import { checkInNotesForBookings } from "./checkin-store";
import { nightsBetween, resources, stayResources } from "./inventory";
import { mealPlanLabels } from "./pricing";
import { bookingsBetween, type BookingRow } from "./reservations";
import { mealPlans, type MealPlan } from "./types";

export const TOTAL_ROOMS = resources.reduce((n, r) => n + r.units, 0); // 8: 4 villa rooms + 4 cottages

export const sourceLabels: Record<string, string> = {
  website: "Website",
  phone: "Phone",
  whatsapp: "WhatsApp",
  "walk-in": "Walk-in",
  email: "Email",
  "travel-agent": "Travel agent",
  other: "Other",
};
export const sourceOrder = Object.keys(sourceLabels);

export type CsvTable = { headers: string[]; rows: (string | number)[][] };

// ---------- helpers ----------

export const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const monthStart = (month: string) => `${month}-01`;
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
// locale: another language, e.g. "si-LK" for the Sinhala admin screens
export const monthLabel = (month: string, short = false, locale = "en-GB") =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString(locale, { month: short ? "short" : "long", year: "numeric", timeZone: "UTC" });
// "Dec" (or the month in another language)
export const monthShort = (month: string, locale = "en-GB") =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString(locale, { month: "short", timeZone: "UTC" });
export const isMonth = (v: unknown): v is string => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
export const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

const nightsOf = (b: Pick<BookingRow, "checkIn" | "checkOut">) => nightsBetween(b.checkIn, b.checkOut).length;
const unitsOf = (staySlug: string) => (stayResources[staySlug] ?? []).length || 1;
const paidCents = (b: BookingRow) => (b.paymentStatus === "paid" ? Math.min(b.advanceCents, b.totalCents) : 0);
const counts = (b: BookingRow) => b.kind === "booking" && b.status !== "cancelled" && !b.holdExpired;

async function loadPeriod(from: string, to: string) {
  const [rows, stays] = await Promise.all([bookingsBetween(from, to), getStays()]);
  const stayName = (slug: string) => stays.find((s) => s.slug === slug)?.name ?? slug;
  return {
    bookings: rows.filter(counts),
    blocks: rows.filter((b) => b.kind === "block" && b.status !== "cancelled"),
    stays,
    stayName,
  };
}

// Nights of a booking that fall inside [from, to)
const nightsInside = (b: Pick<BookingRow, "checkIn" | "checkOut">, from: string, to: string) =>
  nightsBetween(b.checkIn > from ? b.checkIn : from, b.checkOut < to ? b.checkOut : to).length;

// ---------- 1. Revenue & occupancy (one month) ----------

export type RevenueReport = Awaited<ReturnType<typeof revenueReport>>;

// Revenue is counted on the nights stayed: a booking over the end of the month adds
// the share of its total for the nights inside the month (the same for what's paid).
export async function revenueReport(month: string) {
  const from = monthStart(month);
  const to = monthStart(addMonths(month, 1));
  const trendFrom = monthStart(addMonths(month, -11));
  const { bookings: all, blocks, stays, stayName } = await loadPeriod(trendFrom, to);
  const bookings = all.filter((b) => b.checkIn < to && b.checkOut > from);
  const days = nightsBetween(from, to);

  let revenue = 0;
  let paid = 0;
  let bookingNights = 0;
  const byStay = new Map<string, { revenue: number; nights: number }>();
  const lines = bookings.map((b) => {
    const inside = nightsInside(b, from, to);
    const share = inside / nightsOf(b);
    const rev = b.totalCents * share;
    const pd = paidCents(b) * share;
    revenue += rev;
    paid += pd;
    bookingNights += inside;
    const s = byStay.get(b.staySlug) ?? { revenue: 0, nights: 0 };
    s.revenue += rev;
    s.nights += inside;
    byStay.set(b.staySlug, s);
    return { b, inside, rev, pd };
  });

  // Rooms in use each night (the Full Villa uses its 4 rooms)
  const perNight = days.map((night) => ({
    night,
    used: bookings.filter((b) => b.checkIn <= night && night < b.checkOut).reduce((n, b) => n + unitsOf(b.staySlug), 0),
    closed: blocks.filter((b) => b.checkIn <= night && night < b.checkOut).reduce((n, b) => n + unitsOf(b.staySlug), 0),
  }));
  const roomNightsSold = perNight.reduce((n, d) => n + d.used, 0);
  const roomNightsClosed = perNight.reduce((n, d) => n + Math.min(d.closed, TOTAL_ROOMS - d.used), 0);
  const roomNightsOpen = TOTAL_ROOMS * days.length - roomNightsClosed;
  const arrivals = bookings.filter((b) => b.checkIn >= from && b.checkIn < to);

  // Last 12 months, same counting
  const trend = Array.from({ length: 12 }, (_, i) => {
    const m = addMonths(month, i - 11);
    const mf = monthStart(m);
    const mt = monthStart(addMonths(m, 1));
    const cents = all.filter((b) => b.checkIn < mt && b.checkOut > mf).reduce((n, b) => n + (b.totalCents * nightsInside(b, mf, mt)) / nightsOf(b), 0);
    return { month: m, revenue: Math.round(cents) };
  });

  const stayRows = stays
    .map((s) => ({ slug: s.slug, name: s.name, revenue: Math.round(byStay.get(s.slug)?.revenue ?? 0), nights: byStay.get(s.slug)?.nights ?? 0 }))
    .sort((a, b) => b.revenue - a.revenue);

  const csv: CsvTable = {
    headers: ["Reference", "Guest", "Room / villa", "Source", "Check-in", "Check-out", "Nights in month", "Meal plan", "Booking total (USD)", "Revenue in month (USD)", "Paid in month (USD)", "Payment"],
    rows: lines.map(({ b, inside, rev, pd }) => [
      b.reference, b.guestName, stayName(b.staySlug), sourceLabels[b.source] ?? b.source, b.checkIn, b.checkOut, inside,
      mealPlanLabels[b.mealPlan] ?? b.mealPlan, (b.totalCents / 100).toFixed(2), (rev / 100).toFixed(2), (pd / 100).toFixed(2), paymentState(b),
    ]),
  };

  return {
    month,
    from,
    to,
    revenue: Math.round(revenue),
    paid: Math.round(paid),
    due: Math.round(revenue - paid),
    bookingsCount: bookings.length,
    arrivalsCount: arrivals.length,
    bookingNights,
    averagePerNight: bookingNights ? Math.round(revenue / bookingNights) : 0,
    averageStay: arrivals.length ? arrivals.reduce((n, b) => n + nightsOf(b), 0) / arrivals.length : 0,
    roomNightsSold,
    roomNightsOpen,
    roomNightsClosed,
    occupancy: roomNightsOpen ? roomNightsSold / roomNightsOpen : 0,
    perNight,
    trend,
    stayRows,
    lines: lines.map(({ b, inside, rev, pd }) => ({ booking: b, stayName: stayName(b.staySlug), inside, revenue: Math.round(rev), paid: Math.round(pd) })),
    csv,
  };
}

export const paymentState = (b: BookingRow) =>
  b.paymentStatus !== "paid" ? "Not paid" : b.advanceCents >= b.totalCents ? "Paid in full" : "Advance paid";

// ---------- 2. Today: arrivals, departures, staying ----------

export type DailyReport = Awaited<ReturnType<typeof dailyReport>>;

export async function dailyReport(date: string) {
  const { bookings, blocks, stayName } = await loadPeriod(addDays(date, -1), addDays(date, 8));
  const forms = await checkInNotesForBookings(bookings.map((b) => b.reference));
  const arrivals = bookings.filter((b) => b.checkIn === date);
  const departures = bookings.filter((b) => b.checkOut === date);
  const staying = bookings.filter((b) => b.checkIn <= date && date < b.checkOut);
  const roomsTonight = staying.reduce((n, b) => n + unitsOf(b.staySlug), 0);
  const closedTonight = blocks.filter((b) => b.checkIn <= date && date < b.checkOut).reduce((n, b) => n + unitsOf(b.staySlug), 0);
  const nextWeek = Array.from({ length: 7 }, (_, i) => {
    const night = addDays(date, i);
    return { night, used: bookings.filter((b) => b.checkIn <= night && night < b.checkOut).reduce((n, b) => n + unitsOf(b.staySlug), 0) };
  });
  const row = (b: BookingRow) => ({
    booking: b,
    stayName: stayName(b.staySlug),
    nights: nightsOf(b),
    guests: b.adults + b.children,
    due: Math.max(0, b.totalCents - paidCents(b)),
    checkInFormId: forms.get(b.reference)?.id ?? null,
  });
  const csvRows = (label: string, list: BookingRow[]) =>
    list.map((b) => {
      const r = row(b);
      return [label, b.reference, b.guestName, b.guestPhone, r.stayName, b.checkIn, b.checkOut, r.nights, b.adults, b.children, mealPlanLabels[b.mealPlan] ?? b.mealPlan, sourceLabels[b.source] ?? b.source, (r.due / 100).toFixed(2)];
    });

  return {
    date,
    arrivals: arrivals.map(row),
    departures: departures.map(row),
    staying: staying.map(row),
    guestsTonight: staying.reduce((n, b) => n + b.adults + b.children, 0),
    roomsTonight,
    closedTonight,
    dueAtDeparture: departures.reduce((n, b) => n + Math.max(0, b.totalCents - paidCents(b)), 0),
    nextWeek,
    csv: {
      headers: ["List", "Reference", "Guest", "Phone", "Room / villa", "Check-in", "Check-out", "Nights", "Adults", "Children", "Meal plan", "Source", "Still to pay (USD)"],
      rows: [...csvRows("Arriving", arrivals), ...csvRows("Leaving", departures), ...csvRows("Staying tonight", staying)],
    } satisfies CsvTable,
  };
}

// ---------- 3. Where bookings come from ----------

export type SourcesReport = Awaited<ReturnType<typeof sourcesReport>>;

// Bookings that check in between from and to (inclusive), grouped by where they came from.
export async function sourcesReport(from: string, to: string) {
  const { bookings: all, stayName } = await loadPeriod(from, addDays(to, 1));
  const bookings = all.filter((b) => b.checkIn >= from && b.checkIn <= to);
  const groups = sourceOrder
    .map((source) => {
      const list = bookings.filter((b) => (sourceLabels[b.source] ? b.source : "other") === source);
      const revenue = list.reduce((n, b) => n + b.totalCents, 0);
      return {
        source,
        label: sourceLabels[source],
        bookings: list.length,
        nights: list.reduce((n, b) => n + nightsOf(b), 0),
        guests: list.reduce((n, b) => n + b.adults + b.children, 0),
        revenue,
        average: list.length ? Math.round(revenue / list.length) : 0,
      };
    });
  const totalBookings = bookings.length;
  const totalRevenue = bookings.reduce((n, b) => n + b.totalCents, 0);
  const walkIns = bookings.filter((b) => b.source === "walk-in");
  const walkInPayment = {
    full: walkIns.filter((b) => paymentState(b) === "Paid in full").length,
    part: walkIns.filter((b) => paymentState(b) === "Advance paid").length,
    none: walkIns.filter((b) => paymentState(b) === "Not paid").length,
  };
  // Bookings per month, per source (for the monthly table)
  const months: string[] = [];
  for (let m = from.slice(0, 7); m <= to.slice(0, 7) && months.length < 24; m = addMonths(m, 1)) months.push(m);
  const perMonth = months.map((m) => ({
    month: m,
    counts: Object.fromEntries(sourceOrder.map((s) => [s, bookings.filter((b) => b.checkIn.startsWith(m) && (sourceLabels[b.source] ? b.source : "other") === s).length])),
  }));

  return {
    from,
    to,
    groups,
    totalBookings,
    totalRevenue,
    walkIns: walkIns.length,
    walkInPayment,
    perMonth,
    csv: {
      headers: ["Reference", "Guest", "Source", "Room / villa", "Check-in", "Check-out", "Nights", "Guests", "Total (USD)", "Payment"],
      rows: bookings.map((b) => [b.reference, b.guestName, sourceLabels[b.source] ?? b.source, stayName(b.staySlug), b.checkIn, b.checkOut, nightsOf(b), b.adults + b.children, (b.totalCents / 100).toFixed(2), paymentState(b)]),
    } satisfies CsvTable,
  };
}

// ---------- 4. Kitchen ----------

export type KitchenReport = Awaited<ReturnType<typeof kitchenReport>>;

const breakfastPlans: MealPlan[] = ["BB", "HB", "FB"];
const dinnerPlans: MealPlan[] = ["HB", "FB"];

// Meals for one day:
//  - breakfast: guests who stayed the night before (BB, HB, FB);
//  - lunch: Full Board guests staying tonight;
//  - dinner: Half and Full Board guests staying tonight.
export async function kitchenReport(date: string) {
  const { bookings, stayName } = await loadPeriod(addDays(date, -1), addDays(date, 1));
  const lastNight = bookings.filter((b) => b.checkIn < date && date <= b.checkOut);
  const tonight = bookings.filter((b) => b.checkIn <= date && date < b.checkOut);
  const people = (list: BookingRow[]) => ({ adults: list.reduce((n, b) => n + b.adults, 0), children: list.reduce((n, b) => n + b.children, 0) });
  const meals = {
    breakfast: people(lastNight.filter((b) => breakfastPlans.includes(b.mealPlan))),
    lunch: people(tonight.filter((b) => b.mealPlan === "FB")),
    dinner: people(tonight.filter((b) => dinnerPlans.includes(b.mealPlan))),
  };
  const inHouse = [...new Map([...lastNight, ...tonight].map((b) => [b.reference, b])).values()];
  const notes = await checkInNotesForBookings(inHouse.map((b) => b.reference));
  const byPlan = mealPlans.map((plan) => ({
    plan,
    label: mealPlanLabels[plan],
    guests: tonight.filter((b) => b.mealPlan === plan).reduce((n, b) => n + b.adults + b.children, 0),
  }));
  const rows = inHouse
    .map((b) => {
      const form = notes.get(b.reference);
      return {
        booking: b,
        stayName: stayName(b.staySlug),
        breakfast: lastNight.includes(b) && breakfastPlans.includes(b.mealPlan),
        lunch: tonight.includes(b) && b.mealPlan === "FB",
        dinner: tonight.includes(b) && dinnerPlans.includes(b.mealPlan),
        arriving: b.checkIn === date,
        leaving: b.checkOut === date,
        dietary: [form?.dietary, b.requests && b.requests !== form?.specialRequests ? b.requests : "", form?.specialRequests].filter(Boolean).join(" · "),
        allergy: Boolean(form?.dietary),
      };
    })
    .sort((a, b) => a.stayName.localeCompare(b.stayName));

  return {
    date,
    meals,
    byPlan,
    guestsTonight: people(tonight),
    rows,
    alerts: rows.filter((r) => r.dietary),
    csv: {
      headers: ["Room / villa", "Guest", "Reference", "Adults", "Children", "Meal plan", "Breakfast", "Lunch", "Dinner", "Arriving", "Leaving", "Dietary / requests", "Extras"],
      rows: rows.map((r) => [
        r.stayName, r.booking.guestName, r.booking.reference, r.booking.adults, r.booking.children, mealPlanLabels[r.booking.mealPlan] ?? r.booking.mealPlan,
        r.breakfast ? "Yes" : "", r.lunch ? "Yes" : "", r.dinner ? "Yes" : "", r.arriving ? "Yes" : "", r.leaving ? "Yes" : "", r.dietary, r.booking.extras.join(", "),
      ]),
    } satisfies CsvTable,
  };
}

// ---------- CSV ----------

export function toCsv(table: CsvTable) {
  const cell = (v: string | number) => {
    const s = String(v);
    // Quote when needed; a leading = + - @ is neutralised so a spreadsheet never runs it as a formula
    const safe = /^[=+\-@]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return "﻿" + [table.headers, ...table.rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
