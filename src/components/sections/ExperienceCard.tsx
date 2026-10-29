import Link from "next/link";
import type { Experience } from "@/lib/types";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

export default function ExperienceCard({ experience }: { experience: Experience }) {
  return (
    <Link href={`/experiences/${experience.slug}`} className="group block">
      <div className="overflow-hidden">
        <div className="transition-transform duration-700 group-hover:scale-105">
          <MediaPlaceholder label={experience.image.alt} src={experience.image.src} position={experience.image.position} sizes="(min-width: 768px) 33vw, 100vw" />
        </div>
      </div>
      <p className="eyebrow mt-5">{experience.duration}</p>
      <h3 className="mt-2 font-display text-3xl transition-colors group-hover:text-leaf-deep">{experience.title}</h3>
      <p className="mt-2 text-sm text-muted">{experience.summary}</p>
      <p className="mt-4 text-sm">{experience.price}</p>
    </Link>
  );
}
