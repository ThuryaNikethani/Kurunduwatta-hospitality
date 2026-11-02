import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/admin-auth";
import { updateStoredReview, type ReviewAction } from "@/lib/review-store";
import { logActivity } from "@/lib/staff";

const actions: ReviewAction[] = ["approve", "reject", "pending", "reply"];
const actionLabels: Record<ReviewAction, string> = { approve: "Approved review", reject: "Rejected review", pending: "Moved review back to pending", reply: "Replied to review" };

// POST /api/admin/reviews { id, action, reply? } - approve / reject a review, or save a reply.
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { id?: number; action?: ReviewAction; reply?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!Number.isInteger(body.id) || !body.action || !actions.includes(body.action)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (body.reply !== undefined && body.reply.length > 2000) {
    return NextResponse.json({ error: "Please keep the reply under 2,000 characters." }, { status: 400 });
  }

  try {
    const found = await updateStoredReview(body.id!, body.action, body.reply);
    if (!found) return NextResponse.json({ error: "Review not found." }, { status: 404 });
    await logActivity(admin.name, actionLabels[body.action], `review:${body.id}`);
    // Show the change on the website straight away
    revalidatePath("/");
    revalidatePath("/reviews");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Review update failed", error);
    return NextResponse.json({ error: "Couldn't update the review." }, { status: 500 });
  }
}
