import { NextResponse } from "next/server";
import { folioByToken } from "@/lib/folio";
import { ActivityError, activitiesFor, type ActivityBooking, activityStay, availableTimes, setActivityTime } from "@/lib/activity-times";
import { validDay } from "@/lib/activity-hours";
import { rateLimit } from "@/lib/rate-limit";

type Props = { params: Promise<{ token: string }> };

// Only what the guest's page shows
const forGuest = (list: ActivityBooking[]) => list.map((a) => ({ id: a.id, title: a.title, units: a.units, minutes: a.minutes, day: a.day, time: a.time }));

const gone = () => NextResponse.json({ error: "This link can no longer be used. Please ask Reception." }, { status: 404 });

// GET /api/order/<token>/activities - the guest's activities and their times
// GET /api/order/<token>/activities?id=12&day=2026-12-20 - the free times for one of them that day
export async function GET(request: Request, { params }: Props) {
  const limited = rateLimit(request, "guest-activities-view", 120, 600);
  if (limited) return limited;
  const found = await folioByToken((await params).token);
  if (!found) return gone();
  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  const day = url.searchParams.get("day") ?? "";
  if (url.searchParams.has("id")) {
    const row = await activityStay(id);
    if (!row || row.reference !== found.booking.reference || !validDay(day)) return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    return NextResponse.json(await availableTimes(row.slug, day, row.units, id, row.minutes, true), { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ activities: forGuest(await activitiesFor(found.booking.reference)) }, { headers: { "Cache-Control": "no-store" } });
}

// POST /api/order/<token>/activities { id, day, time } - the guest chooses or changes a time
export async function POST(request: Request, { params }: Props) {
  const limited = rateLimit(request, "guest-activities", 30, 600);
  if (limited) return limited;
  let body: { id?: unknown; day?: unknown; time?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const found = await folioByToken((await params).token);
  if (!found) return gone();
  const { booking } = found;
  try {
    await setActivityTime(Number(body.id), body, "guest", { checkIn: booking.checkIn, checkOut: booking.checkOut, reference: booking.reference });
    return NextResponse.json({ activities: forGuest(await activitiesFor(booking.reference)) });
  } catch (error) {
    if (error instanceof ActivityError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Guest activity time failed", error);
    return NextResponse.json({ error: "Couldn't save the time. Please try again or call Reception." }, { status: 500 });
  }
}
