import { NextResponse } from "next/server";
import { CheckInError, submitGuestCheckIn } from "@/lib/checkin-store";
import { rateLimit } from "@/lib/rate-limit";

type Props = { params: Promise<{ token: string }> };

// POST /api/check-in/<token> - a walk-in guest sends their check-in form from their own
// phone (the link Reception gave them). Only the guest's own fields are saved.
export async function POST(request: Request, { params }: Props) {
  const limited = rateLimit(request, "guest-check-in", 10, 600);
  if (limited) return limited;

  let body: { form?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    await submitGuestCheckIn((await params).token, body.form);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof CheckInError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Guest check-in failed", error);
    return NextResponse.json({ error: "Couldn't send the form. Please try again or ask Reception." }, { status: 500 });
  }
}
