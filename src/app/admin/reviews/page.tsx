import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { getStays } from "@/lib/cms";
import { categoryLabels } from "@/lib/reviews";
import { listStoredReviews } from "@/lib/review-store";
import { reviewCategories } from "@/lib/types";
import Container from "@/components/ui/Container";
import ReviewModeration from "@/components/admin/ReviewModeration";
import Stars from "@/components/reviews/Stars";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Reviews"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const tabs = [
  { value: "pending", label: "Waiting for approval" },
  { value: "approved", label: "Published" },
  { value: "rejected", label: "Rejected" },
  { value: "private", label: "Private feedback" },
] as const;

// Staff: approve guest reviews before they appear on the website, and read private feedback.
export default async function AdminReviewsPage({ searchParams }: Props) {
  if (!(await isAdmin())) redirect("/admin/login");

  const { t, locale } = await getAdminI18n();
  const param = (await searchParams).tab;
  const tab = tabs.find((x) => x.value === param)?.value ?? "pending";
  const [reviews, stays] = await Promise.all([listStoredReviews(tab), getStays()]);
  const stayName = (slug: string) => stays.find((s) => s.slug === slug)?.name ?? "";

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Reviews")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t("Reviews written on the website appear on the Reviews page only after you approve them. Only the guest's first name is shown.")}
        </p>

        <div className="mb-6 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em]">
          {tabs.map((x) => (
            <Link
              key={x.value}
              href={`/admin/reviews?tab=${x.value}`}
              className={`border px-4 py-2 ${tab === x.value ? "border-forest bg-forest text-cream" : "border-forest/20 text-muted hover:border-forest/50"}`}
            >
              {t(x.label)}
            </Link>
          ))}
        </div>

        {reviews.length === 0 ? (
          <p className="border border-forest/10 bg-cream p-10 text-center text-muted">{t("Nothing here yet.")}</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <article key={r.id} className="border border-forest/10 bg-cream p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Stars rating={r.rating} />
                    {r.title && <p className="mt-2 font-display text-2xl">{r.title}</p>}
                  </div>
                  <p className="text-xs text-muted">
                    {t("Received {date}", { date: new Date(r.createdAt).toLocaleString(locale, { timeZone: "Asia/Colombo" }) })}
                  </p>
                </div>
                <p className="mt-3 whitespace-pre-wrap leading-relaxed">{r.text}</p>

                <div className="mt-4 grid gap-4 text-sm md:grid-cols-2">
                  <div className="text-muted">
                    <p>
                      <span className="font-medium text-forest">{r.name}</span>
                      {r.origin ? ` · ${r.origin}` : ""}
                      {r.tripType ? ` · ${r.tripType}` : ""}
                    </p>
                    <p>
                      <a href={`mailto:${r.email}`} className="hover:text-leaf-deep">{r.email}</a>
                    </p>
                    {(r.stayedOn || r.staySlug || r.bookingReference) && (
                      <p>
                        {[r.stayedOn && t("Stayed {when}", { when: r.stayedOn }), stayName(r.staySlug), r.bookingReference].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  {Object.keys(r.categories ?? {}).length > 0 && (
                    <p className="text-muted">
                      {reviewCategories
                        .filter((key) => r.categories[key])
                        .map((key) => `${t(categoryLabels[key])} ${r.categories[key]}/5`)
                        .join(" · ")}
                    </p>
                  )}
                </div>

                {r.kind === "review" && (
                  <div className="mt-5 border-t border-forest/10 pt-4">
                    <ReviewModeration id={r.id} status={r.status} reply={r.reply} />
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
