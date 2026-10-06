import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStay, getStays } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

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
  const stay = await getStay((await params).slug);
  if (!stay) notFound();

  return (
    <>
      <PageHero eyebrow={stay.category} title={stay.name} intro={stay.summary} />

      {/* Image gallery / 360° tour - to be added */}
      <Container className="py-16">
        <MediaPlaceholder label={`${stay.name} gallery`} className="aspect-[16/9]" />
      </Container>

      <Container className="grid gap-16 pb-24 md:grid-cols-3">
        <div className="md:col-span-2">
          <h2 className="font-display text-3xl">About this {stay.category}</h2>
          <p className="mt-4 text-lg text-muted">Full description to be added.</p>

          <h2 className="mt-12 font-display text-3xl">Amenities</h2>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-muted">
            {stay.amenities.map((a) => (
              <li key={a}>— {a}</li>
            ))}
          </ul>
        </div>

        <aside className="h-fit border border-ink/10 p-8">
          <p className="eyebrow">Details</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Guests</dt><dd>{stay.guests}</dd></div>
            <div className="flex justify-between"><dt>Size</dt><dd>{stay.size}</dd></div>
            <div className="flex justify-between"><dt>From</dt><dd>{stay.priceFrom ? `$${stay.priceFrom} / night` : "TBC"}</dd></div>
          </dl>
          <div className="mt-8">
            <Button href={`/booking?stay=${stay.slug}`}>Book this {stay.category}</Button>
          </div>
        </aside>
      </Container>
    </>
  );
}
