import Link from "next/link";
import type { Stay } from "@/lib/types";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

export default function StayCard({ stay }: { stay: Stay }) {
  return (
    <Link href={`/stay/${stay.slug}`} className="group block">
      <div className="overflow-hidden">
        <div className="transition-transform duration-700 group-hover:scale-105">
          <MediaPlaceholder label={stay.image.alt} className="aspect-[3/4]" />
        </div>
      </div>
      <p className="eyebrow mt-5">{stay.category}</p>
      <h3 className="mt-2 font-display text-2xl">{stay.name}</h3>
      <p className="mt-2 text-sm text-muted">{stay.summary}</p>
    </Link>
  );
}
