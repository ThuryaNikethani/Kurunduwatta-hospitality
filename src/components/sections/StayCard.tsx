import Link from "next/link";
import type { Stay } from "@/lib/types";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

export default function StayCard({ stay }: { stay: Stay }) {
  return (
    <Link href={`/stay/${stay.slug}`} className="group block">
      <div className="overflow-hidden">
        <div className="transition-transform duration-700 group-hover:scale-105">
          <MediaPlaceholder label={stay.image.alt} src={stay.image.src} className="aspect-[3/4]" sizes="(min-width: 768px) 33vw, 100vw" />
        </div>
      </div>
      <p className="eyebrow mt-5">{stay.category} · up to {stay.guests} guest{stay.guests === 1 ? "" : "s"}</p>
      <h3 className="mt-2 font-display text-3xl transition-colors group-hover:text-leaf-deep">{stay.name}</h3>
      <p className="mt-2 text-sm text-muted">{stay.summary}</p>
      <p className="mt-4 text-sm">
        From <span className="font-semibold">${stay.priceFrom}</span> <span className="text-muted">/ night</span>
      </p>
    </Link>
  );
}
