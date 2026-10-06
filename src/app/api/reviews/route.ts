import { NextResponse } from "next/server";
import { ReviewError, submitReview, type ReviewSubmission } from "@/lib/reviews";

// POST /api/reviews - submit a public review (moderated) or private feedback.
export async function POST(request: Request) {
  let body: ReviewSubmission;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const result = await submitReview(body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ReviewError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Review submission failed", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
