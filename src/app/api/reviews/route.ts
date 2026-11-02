import { NextResponse } from "next/server";
import { ReviewError, submitReview, type ReviewSubmission } from "@/lib/reviews";
import { saveSubmission } from "@/lib/review-store";
import { getStay } from "@/lib/cms";
import { inbox, sendEmail } from "@/lib/email";
import { reviewToHotel } from "@/lib/email-templates";
import { spamCheckFailed, verifyTurnstile } from "@/lib/turnstile";
import { rateLimit } from "@/lib/rate-limit";

// POST /api/reviews - submit a public review (saved for approval in /admin/reviews)
// or private feedback (saved for the team). Both are also emailed to the team.
export async function POST(request: Request) {
  const limited = rateLimit(request, "reviews", 5, 600);
  if (limited) return limited;

  let body: ReviewSubmission & { turnstileToken?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const result = await submitReview(body);

    // Spam caught by the honeypot is accepted silently and not saved or emailed.
    if (!body.website) {
      if (!(await verifyTurnstile(body.turnstileToken, request))) {
        return NextResponse.json({ error: spamCheckFailed }, { status: 400 });
      }

      const saved = await saveSubmission(body).then(
        () => true,
        (error) => {
          console.error("Saving review failed", error);
          return false;
        },
      );

      const stay = body.staySlug ? await getStay(body.staySlug) : null;
      try {
        await sendEmail({
          to: inbox.feedback(),
          ...reviewToHotel({
            kind: body.kind,
            rating: body.rating,
            title: body.title,
            text: body.text,
            name: body.name,
            email: body.email,
            origin: body.origin,
            stayedOn: body.stayedOn,
            tripType: body.tripType,
            stayName: stay?.name ?? "",
            bookingReference: body.bookingReference,
          }),
        });
      } catch (error) {
        console.error("Review email failed", error);
        // Saved in the database, so the team will still see it in the admin panel.
        if (!saved) {
          return NextResponse.json({ error: "We couldn't send your message. Please try again later." }, { status: 502 });
        }
      }
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ReviewError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Review submission failed", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
