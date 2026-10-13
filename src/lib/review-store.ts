// Reviews & feedback saved in the database (server only).
//  - Public reviews start as "pending" and appear on the website once the team
//    approves them in /admin/reviews (optionally with a reply).
//  - Private feedback is stored as "private" and is never published.
import { getDb } from "./db";
import { reviewCategories, tripTypes, type Review, type TripType } from "./types";
import type { ReviewSubmission } from "./reviews";

export type ReviewStatus = "pending" | "approved" | "rejected" | "private";

export type StoredReview = {
  id: number;
  kind: "review" | "feedback";
  rating: number;
  categories: Partial<Record<(typeof reviewCategories)[number], number>>;
  title: string;
  text: string;
  name: string;
  email: string;
  origin: string;
  stayedOn: string;
  tripType: string;
  staySlug: string;
  bookingReference: string;
  status: ReviewStatus;
  reply: string;
  createdAt: string;
};

const ROW = `id, kind, rating, categories, title, text, name, email, origin, stayed_on AS "stayedOn", trip_type AS "tripType",
  stay_slug AS "staySlug", booking_reference AS "bookingReference", status, reply, created_at::text AS "createdAt"`;

export async function saveSubmission(s: ReviewSubmission) {
  const db = await getDb();
  const [row] = await db.query<{ id: number }>(
    `INSERT INTO reviews (kind, rating, categories, title, text, name, email, origin, stayed_on, trip_type, stay_slug, booking_reference, status)
     VALUES ($1,$2,$3::text::jsonb,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [
      s.kind,
      s.rating,
      JSON.stringify(s.categories ?? {}),
      s.kind === "review" ? s.title.trim() : "",
      s.text.trim(),
      s.name.trim(),
      s.email.trim(),
      (s.origin ?? "").trim(),
      s.stayedOn ?? "",
      s.tripType ?? "",
      s.staySlug ?? "",
      (s.bookingReference ?? "").trim(),
      s.kind === "review" ? "pending" : "private",
    ],
  );
  return row.id;
}

export async function listStoredReviews(filter: "pending" | "approved" | "rejected" | "private"): Promise<StoredReview[]> {
  const db = await getDb();
  return db.query<StoredReview>(`SELECT ${ROW} FROM reviews WHERE status = $1 ORDER BY created_at DESC LIMIT 300`, [filter]);
}

export async function countPendingReviews() {
  const db = await getDb();
  const [row] = await db.query<{ count: number }>(`SELECT count(*)::int AS count FROM reviews WHERE status = 'pending'`);
  return row?.count ?? 0;
}

export type ReviewAction = "approve" | "reject" | "pending" | "reply";

export async function updateStoredReview(id: number, action: ReviewAction, reply?: string) {
  const db = await getDb();
  const set = {
    approve: "status = 'approved'",
    reject: "status = 'rejected'",
    pending: "status = 'pending'",
    reply: "status = status",
  }[action];
  const rows = await db.query(
    `UPDATE reviews SET ${set}, reply = COALESCE($2, reply), updated_at = now() WHERE id = $1 AND kind = 'review' RETURNING id`,
    [id, reply === undefined ? null : reply.trim()],
  );
  return rows.length > 0;
}

// Approved reviews in the same shape as the Google reviews shown on the site.
export async function approvedReviews(): Promise<Review[]> {
  const rows = await listStoredReviews("approved");
  return rows.map((r) => ({
    id: `site-${r.id}`,
    rating: r.rating,
    categories: Object.fromEntries(reviewCategories.map((key) => [key, r.categories?.[key] ?? r.rating])) as Review["categories"],
    title: r.title,
    text: r.text,
    author: r.name.trim().split(/\s+/)[0] ?? r.name, // first name only, as the guest agreed
    origin: r.origin || "Website review",
    stayedOn: r.stayedOn || r.createdAt.slice(0, 7),
    tripType: tripTypes.includes(r.tripType as TripType) ? (r.tripType as TripType) : null,
    staySlug: r.staySlug || null,
    reply: r.reply || null,
  }));
}
