import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExperience, getExperiences } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const experiences = await getExperiences();
  return experiences.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const experience = await getExperience((await params).slug);
  return experience ? { title: experience.title, description: experience.summary } : {};
}

export default async function ExperienceDetailPage({ params }: Props) {
  const experience = await getExperience((await params).slug);
  if (!experience) notFound();

  return (
    <>
      <PageHero eyebrow={experience.duration} title={experience.title} intro={experience.summary} />
      <Container className="py-16">
        <MediaPlaceholder label={experience.title} className="aspect-[16/9]" />
      </Container>
      <Container className="max-w-3xl pb-24">
        <p className="text-lg text-muted">Full description, itinerary and what to bring — to be added.</p>
        <div className="mt-10">
          <Button href="/contact">Enquire about this experience</Button>
        </div>
      </Container>
    </>
  );
}
