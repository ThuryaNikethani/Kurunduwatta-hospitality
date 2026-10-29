import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExperience, getExperiences } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import ExperienceCard from "@/components/sections/ExperienceCard";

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
  const { slug } = await params;
  const experience = await getExperience(slug);
  if (!experience) notFound();
  const others = (await getExperiences()).filter((e) => e.slug !== slug).slice(0, 3);

  return (
    <>
      <PageHero eyebrow={experience.duration} title={experience.title} intro={experience.summary} />
      <Container className="py-16">
        {experience.photos?.length ? (
          <div className="grid gap-4">
            <MediaPlaceholder label={experience.photos[0].alt} src={experience.photos[0].src} position={experience.photos[0].position} className="aspect-[1600/548]" sizes="100vw" />
            <div className="grid gap-4 sm:grid-cols-3">
              {experience.photos.slice(1).map((photo) => (
                <MediaPlaceholder key={photo.src} label={photo.alt} src={photo.src} position={photo.position} className="aspect-square" sizes="(min-width: 640px) 33vw, 100vw" />
              ))}
            </div>
          </div>
        ) : (
          <MediaPlaceholder label={experience.image.alt} src={experience.image.src} position={experience.image.position} className="aspect-[16/9]" sizes="100vw" />
        )}
      </Container>

      <Container className="grid gap-16 pb-24 md:grid-cols-3">
        <div className="md:col-span-2">
          <h2 className="font-display text-4xl">About the experience</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted">{experience.description}</p>
        </div>
        <aside className="h-fit border border-forest/10 bg-mist/50 p-8">
          <p className="eyebrow">Price</p>
          <p className="mt-2 font-display text-3xl">{experience.price}</p>
          <p className="eyebrow mt-8">Includes</p>
          <ul className="mt-4 space-y-2 text-sm">
            {experience.includes.map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="h-2 w-2 shrink-0 bg-leaf" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button href="/contact">Enquire</Button>
          </div>
        </aside>
      </Container>

      <section className="bg-mist py-24">
        <Container>
          <h2 className="mb-12 font-display text-4xl">More experiences</h2>
          <div className="grid gap-10 md:grid-cols-3">
            {others.map((e) => (
              <ExperienceCard key={e.slug} experience={e} />
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
