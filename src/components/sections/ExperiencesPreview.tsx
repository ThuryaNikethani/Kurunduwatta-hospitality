import Link from "next/link";
import { getExperiences, getHomepage } from "@/lib/site-content";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";
import { getSiteT } from "@/lib/i18n/site-server";

// Photo tiles with the activity name on the photo; details are on each activity's page.
export default async function ExperiencesPreview() {
  const [experiences, { headings }, t] = await Promise.all([getExperiences(), getHomepage(), getSiteT()]);

  return (
    <section className="bg-mist py-20 md:py-24">
      <Container>
        <SectionHeading {...headings.experiences} />
        <Carousel
          label={t("Experiences")}
          itemClassName="w-[72%] sm:w-[40%] lg:w-[calc((100%-3.75rem)/4)]"
          footer={<MoreLink href="/experiences">{t("Discover all experiences")}</MoreLink>}
        >
          {experiences.map((experience) => (
            <Link key={experience.slug} href={`/experiences/${experience.slug}`} className="group relative block overflow-hidden rounded-2xl">
              <div className="transition-transform duration-700 group-hover:scale-105">
                <MediaPlaceholder
                  label={experience.image.alt}
                  src={experience.image.src}
                  position={experience.image.position}
                  className="aspect-[4/5]"
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 40vw, 72vw"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-forest/85 via-forest/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-cream">
                <h3 className="font-display text-2xl leading-tight">{experience.title}</h3>
                <p className="mt-1 text-sm text-cream/80">{experience.price}</p>
              </div>
            </Link>
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
