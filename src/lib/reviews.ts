// Guest reviews & feedback.
// Public reviews are moderated before they appear on the site; private
// feedback goes only to the villa team. Both are emailed to the team by
// /api/reviews (see lib/email.ts).
import { reviewCategories, tripTypes, type Review, type ReviewCategory, type TripType } from "./types";

export const categoryLabels: Record<ReviewCategory, string> = {
  rooms: "Rooms",
  service: "Service",
  food: "Food",
  location: "Location",
  value: "Value",
};

export type ReviewSubmission = {
  kind: "review" | "feedback";
  rating: number;
  categories: Partial<Record<ReviewCategory, number>>;
  title: string;
  text: string;
  name: string;
  email: string;
  origin: string;
  stayedOn: string; // YYYY-MM
  tripType: TripType | "";
  staySlug: string;
  bookingReference: string;
  consent: boolean;
  website: string; // honeypot - real guests never fill this in
};

export type ReviewSummary = {
  average: number;
  count: number;
  distribution: { stars: number; count: number }[];
  categories: { key: ReviewCategory; label: string; average: number }[];
};

const round1 = (n: number) => Math.round(n * 10) / 10;

export function summarizeReviews(reviews: Review[]): ReviewSummary {
  const count = reviews.length;
  const avg = (values: number[]) => (values.length ? round1(values.reduce((a, b) => a + b, 0) / values.length) : 0);

  return {
    average: avg(reviews.map((r) => r.rating)),
    count,
    distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: reviews.filter((r) => r.rating === stars).length })),
    categories: reviewCategories.map((key) => ({
      key,
      label: categoryLabels[key],
      average: avg(reviews.map((r) => r.categories[key])),
    })),
  };
}

// Uses the overall rating from Google (all reviews) instead of only the reviews shown on the site.
export function withOverallRating(
  summary: ReviewSummary,
  overall: Pick<ReviewSummary, "average" | "count" | "distribution">,
): ReviewSummary {
  return { ...summary, average: overall.average, count: overall.count, distribution: overall.distribution };
}

const isRating = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 5;

// Returns an error message, or null when the submission is valid.
export function validateReview(s: ReviewSubmission): string | null {
  if (!isRating(s.rating)) return "Please choose an overall rating.";
  if (Object.values(s.categories).some((v) => v !== undefined && !isRating(v))) return "Please check your ratings.";
  if (s.text.trim().length < 20) return "Please write at least a few sentences (20+ characters).";
  if (s.text.length > 3000) return "Please keep your message under 3,000 characters.";
  if (!s.name.trim()) return "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) return "Please enter a valid email address.";
  if (s.kind === "review") {
    if (!s.title.trim()) return "Please give your review a title.";
    if (s.tripType && !tripTypes.includes(s.tripType)) return "Please choose a trip type.";
    if (!s.consent) return "Please confirm your review can be published.";
  }
  return null;
}

export class ReviewError extends Error {}

export async function submitReview(submission: ReviewSubmission) {
  // Spam bots fill in hidden fields - pretend success and drop it.
  if (submission.website) return { status: "received" as const };

  const error = validateReview(submission);
  if (error) throw new ReviewError(error);

  // Emailing the team happens in /api/reviews. Later: also save reviews to the
  // CMS as drafts so approved ones appear on the site automatically.
  return { status: submission.kind === "review" ? ("pending-moderation" as const) : ("received" as const) };
}
