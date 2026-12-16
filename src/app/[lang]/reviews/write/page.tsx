import type { Metadata } from "next";
import { getSiteT } from "@/lib/i18n/site-server";
import { getStays } from "@/lib/site-content";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import ReviewForm from "@/components/reviews/ReviewForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getSiteT();
  return {
    title: t("Write a Review"),
    description: t("Share your experience of Kurunduwatta Villa, or send private feedback to our team."),
    robots: { index: false },
  };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Links can pre-select the form, e.g. from a post-stay email:
// /reviews/write?type=feedback&ref=KV-WJ7GD8
export default async function WriteReviewPage({ searchParams }: Props) {
  const query = await searchParams;
  const type = Array.isArray(query.type) ? query.type[0] : query.type;
  const ref = Array.isArray(query.ref) ? query.ref[0] : query.ref;
  const [allStays, t] = await Promise.all([getStays(), getSiteT()]);
  const stays = allStays.map(({ slug, name }) => ({ slug, name }));

  return (
    <>
      <PageHero
        eyebrow={t("Your feedback")}
        title={t("Tell us about your stay")}
        intro={t("Your words help future guests choose us and help us keep improving.")}
      />
      <Container className="py-20">
        <ReviewForm initialKind={type === "feedback" ? "feedback" : "review"} bookingReference={ref ?? ""} stays={stays} />
      </Container>
    </>
  );
}
