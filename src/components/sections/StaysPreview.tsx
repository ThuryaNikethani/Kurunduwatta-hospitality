import Link from "next/link";
import { getStays } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";

// All stays as cards in a side-scrolling row: photo, name, small tags, price.
// The full descriptions are on each stay's page.
export default async function StaysPreview() {
  const stays = await getStays();

  return (
    <section className="py-20 md:py-24">
      <Container>
        <SectionHeading eyebrow="Stay" title="Villa rooms & cottages" />
        <Carousel label="Rooms and cottages" footer={<MoreLink href="/stay">See all stays</MoreLink>}>
          {stays.map((stay) => (
            <Link
              key={stay.slug}
              href={`/stay/${stay.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-forest/10 bg-cream transition-shadow hover:shadow-xl"
            >
              <div className="relative overflow-hidden">
                <div className="transition-transform duration-700 group-hover:scale-105">
                  <MediaPlaceholder label={stay.image.alt} src={stay.image.src} position={stay.image.position} className="aspect-[4/3]" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 46vw, 82vw" />
                </div>
                <span className="absolute left-4 top-4 rounded-full bg-cream/90 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em]">
                  {stay.category}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-2xl transition-colors group-hover:text-leaf-deep">{stay.name}</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[`Up to ${stay.guests} guests`, stay.bed, stay.view].map((tag) => (
                    <span key={tag} className="rounded-full border border-forest/20 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em]">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-auto flex items-end justify-between gap-4 pt-6">
                  <p className="text-sm text-muted">
                    from <span className="block font-display text-3xl leading-none text-forest">${stay.priceFrom}</span> per night
                  </p>
                  <span className="rounded-full bg-amber px-5 py-2 text-sm font-medium text-forest transition-colors group-hover:bg-amber-light">View</span>
                </div>
              </div>
            </Link>
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
