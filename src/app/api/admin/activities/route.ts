import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { ActivityError, activitySchedule, activityStay, availableTimes, clearActivityTime, setActivityTime } from "@/lib/activity-times";
import { validDay } from "@/lib/activity-hours";
import { logActivity } from "@/lib/staff";

// GET /api/admin/activities?day=2026-12-20 - the activities booked that day and those waiting for a time
// GET /api/admin/activities?id=12&day=2026-12-20 - the free times for one activity that day
export async function GET(request: Request) {
  if (!(await getAdmin())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const url = new URL(request.url);
  const day = url.searchParams.get("day") ?? "";
  if (!validDay(day)) return NextResponse.json({ error: "Please choose a day." }, { status: 400 });
  if (url.searchParams.has("id")) {
    const id = Number(url.searchParams.get("id"));
    const row = await activityStay(id);
    if (!row) return NextResponse.json({ error: "Activity not found." }, { status: 404 });
    return NextResponse.json(await availableTimes(row.slug, day, row.units, id, row.minutes, true), { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(await activitySchedule(day), { headers: { "Cache-Control": "no-store" } });
}

// POST /api/admin/activities
//   { action: "set", id, day, time } - choose or change an activity's time
//   { action: "clear", id }          - take the time off (the guest can choose again)
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  let body: { action?: unknown; id?: unknown; day?: unknown; time?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const id = Number(body.id);
  try {
    const row = await activityStay(id);
    if (!row) throw new ActivityError("Activity not found.");
    if (body.action === "clear") {
      const cleared = await clearActivityTime(id, admin.name);
      await logActivity(admin.name, "Cleared activity time", cleared.bookingReference, cleared.title);
      return NextResponse.json({ activity: cleared });
    }
    if (body.action !== "set") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const updated = await setActivityTime(id, body, admin.name, { checkIn: row.checkIn, checkOut: row.checkOut });
    await logActivity(admin.name, "Set activity time", updated.bookingReference, `${updated.title} · ${updated.day} ${updated.time}`);
    return NextResponse.json({ activity: updated });
  } catch (error) {
    if (error instanceof ActivityError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Admin activity time failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
