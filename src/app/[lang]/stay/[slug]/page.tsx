import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStay, getStays } from "@/lib/site-content";
import { site } from "@/lib/site";
import type { Media } from "@/lib/types";
import type { T } from "@/lib/i18n/translate";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import StayCard from "@/components/sections/StayCard";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";
import AvailabilityCalendar from "@/components/booking/AvailabilityCalendar";
import { getSiteT } from "@/lib/i18n/site-server";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const stays = await getStays();
  return stays.map((stay) => ({ slug: stay.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const stay = await getStay((await params).slug);
  return stay ? { title: stay.name, description: stay.summary } : {};
}

export default async function StayDetailPage({ params }: Props) {
  const { slug } = await params;
  const [stay, t] = await Promise.all([getStay(slug), getSiteT()]);
  if (!stay) notFound();
  // Villa pages suggest only other villa options, not the cottages.
  const others = (await getStays())
    .filter((s) => s.slug !== slug && (stay.category === "cottage" || s.category !== "cottage"))
    .slice(0, 6);

  const details = [
    [t("Guests"), t("Up to {guests}", { guests: stay.guests })],
    [t("Size"), stay.size],
    [t("Bed"), stay.bed],
    [t("View"), stay.view],
    [t("Check-in"), t(site.checkIn)],
    [t("Check-out"), t(site.checkOut)],
  ];

  return (
    <>
      <PageHero eyebrow={t(stay.category)} title={stay.name} intro={stay.summary} crumbs={[{ label: t("Stay"), href: "/stay" }, { label: stay.name }]} />

      {/* Photos - one set per room when the listing covers several rooms */}
      {stay.rooms ? (
        <Container className="space-y-14 py-16">
          {stay.rooms.map((room) => (
            <div key={room.name}>
              <h2 className="mb-6 font-display text-3xl">{room.name}</h2>
              <PhotoGrid image={room.image} photos={room.photos} fallbackLabel={t("{name}: bedroom", { name: room.name })} t={t} />
            </div>
          ))}
        </Container>
      ) : (
        <Container className="py-16">
          <PhotoGrid image={stay.image} photos={stay.photos} fallbackLabel={t("{name}: bedroom", { name: stay.name })} t={t} />
        </Container>
      )}

      <Container className="grid gap-16 pb-24 md:grid-cols-3">
        <div className="md:col-span-2">
          <h2 className="font-display text-4xl">{t(`About this ${stay.category}`)}</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted">{stay.description}</p>

          <h2 className="mt-12 font-display text-4xl">{t("Amenities")}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {stay.amenities.map((a) => (
              <li key={a} className="flex items-center gap-3 text-muted">
                <span className="h-2 w-2 shrink-0 bg-leaf" />
                {a}
              </li>
            ))}
          </ul>
        </div>

        <aside className="h-fit rounded-2xl border border-forest/10 bg-mist/50 p-8 md:sticky md:top-28">
          <p className="eyebrow">{t("From")}</p>
          <p className="mt-2 font-display text-5xl">
            <span dir="ltr">${stay.priceFrom}</span>
            <span className="text-base text-muted"> / {t("night")}</span>
          </p>
          <dl className="mt-6 space-y-3 border-t border-forest/10 pt-6 text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted">{label}</dt>
                <dd className="text-end">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8">
            <Button href={`/booking?stay=${stay.slug}`}>{t(`Book this ${stay.category}`)}</Button>
          </div>
        </aside>
      </Container>

      <Container className="pb-24">
        <div id="availability" className="scroll-mt-28">
          <p className="eyebrow mb-4">{t("Availability")}</p>
          <h2 className="mb-8 font-display text-4xl">{t("Check dates for the {name}", { name: stay.name })}</h2>
          <AvailabilityCalendar staySlug={stay.slug} stayName={stay.name} />
        </div>
      </Container>

      <section className="bg-mist py-24">
        <Container>
          <h2 className="mb-12 font-display text-4xl">{t("You may also like")}</h2>
          <Carousel label={t("Other stays")} footer={<MoreLink href="/stay">{t("See all stays")}</MoreLink>}>
            {others.map((s) => (
              <StayCard key={s.slug} stay={s} />
            ))}
          </Carousel>
        </Container>
      </section>
    </>
  );
}

// Large main photo with the other photos beside it. A third extra photo stacks
// beside the main photo; any more continue underneath. Missing photos show placeholders,
// except in a section with real photos and only one extra, which shows just the two.
function PhotoGrid({ image, photos, fallbackLabel, t }: { image: Media; photos?: Media[]; fallbackLabel: string; t: T }) {
  if (image.src && photos?.length === 1) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        <MediaPlaceholder label={image.alt} src={image.src} className="aspect-[4/3] rounded-2xl md:col-span-2" sizes="(min-width: 768px) 66vw, 100vw" />
        <MediaPlaceholder label={photos[0].alt} src={photos[0].src} className="aspect-[4/3] rounded-2xl md:aspect-auto" sizes="(min-width: 768px) 33vw, 100vw" />
      </div>
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <MediaPlaceholder
        label={image.src ? image.alt : fallbackLabel}
        src={image.src}
        className={`aspect-[4/3] rounded-2xl md:col-span-2 md:aspect-auto ${(photos?.length ?? 0) >= 3 ? "md:row-span-3" : "md:row-span-2"}`}
        sizes="(min-width: 768px) 66vw, 100vw"
      />
      <MediaPlaceholder label={photos?.[0]?.alt ?? t("Bathroom")} src={photos?.[0]?.src} className="aspect-[4/3] rounded-2xl" sizes="(min-width: 768px) 33vw, 100vw" />
      <MediaPlaceholder label={photos?.[1]?.alt ?? t("View")} src={photos?.[1]?.src} className="aspect-[4/3] rounded-2xl" sizes="(min-width: 768px) 33vw, 100vw" />
      {photos?.slice(2).map((photo) => (
        <MediaPlaceholder key={photo.src} label={photo.alt} src={photo.src} className="aspect-[4/3] rounded-2xl" sizes="(min-width: 768px) 33vw, 100vw" />
      ))}
    </div>
  );
}
