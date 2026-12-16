import Link from "next/link";
import type { Experience } from "@/lib/types";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";
import { getSiteT } from "@/lib/i18n/site-server";

// Experience card: photo with the duration label, name, short description, price and a View button.
export default async function ExperienceCard({ experience }: { experience: Experience }) {
  const t = await getSiteT();
  return (
    <Link
      href={`/experiences/${experience.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-forest/10 bg-cream transition-shadow hover:shadow-xl"
    >
      <div className="relative overflow-hidden">
        <div className="transition-transform duration-700 group-hover:scale-105">
          <MediaPlaceholder
            label={experience.image.alt}
            src={experience.image.src}
            position={experience.image.position}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 85vw"
          />
        </div>
        <span className="absolute start-4 top-4 rounded-full bg-cream/90 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em]">{experience.duration}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-2xl transition-colors group-hover:text-leaf-deep">{experience.title}</h3>
        <p className="mt-3 text-sm text-muted">{experience.summary}</p>
        <div className="mt-auto flex items-center justify-between gap-4 pt-6">
          <p className="text-sm font-medium">{experience.price}</p>
          <span className="shrink-0 rounded-full bg-amber px-5 py-2 text-sm font-medium text-forest transition-colors group-hover:bg-amber-light">{t("View")}</span>
        </div>
      </div>
    </Link>
  );
}
