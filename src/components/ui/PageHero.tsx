import Image from "next/image";
import Link from "next/link";
import Container from "./Container";
import { getSiteT } from "@/lib/i18n/site-server";

type Crumb = { label: string; href?: string };

// Standard banner for inner pages: a "Home › Page" trail, the title and intro,
// over a full-width photo when `image` is given (a green banner otherwise).
export default async function PageHero({
  eyebrow,
  title,
  intro,
  image,
  imagePosition = "object-center",
  crumbs,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  image?: string;
  imagePosition?: string;
  crumbs?: Crumb[];
}) {
  const t = await getSiteT();
  const trail: Crumb[] = [{ label: t("Home"), href: "/" }, ...(crumbs ?? [{ label: title }])];

  return (
    <section className={`theme-dark relative overflow-hidden text-cream ${image ? "flex min-h-[60svh] items-end" : "leaf-pattern"}`}>
      {image && (
        <>
          <Image src={image} alt="" fill priority sizes="100vw" className={`object-cover ${imagePosition}`} />
          <div className="absolute inset-0 bg-gradient-to-t from-forest/90 via-forest/40 to-forest/30" />
        </>
      )}
      <Container className={`relative w-full ${image ? "pt-40 pb-14" : "pt-36 pb-16"}`}>
        <nav aria-label={t("Breadcrumb")} className="mb-8 flex flex-wrap items-center gap-2 text-xs text-cream/70">
          {trail.map((c, i) => (
            <span key={`${c.label}-${i}`} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden className="rtl:rotate-180">›</span>}
              {c.href ? (
                <Link href={c.href} className="hover:text-cream">{c.label}</Link>
              ) : (
                <span aria-current="page" className="text-cream">{c.label}</span>
              )}
            </span>
          ))}
        </nav>
        <p className="eyebrow mb-4">{eyebrow}</p>
        <h1 className="max-w-4xl font-display text-5xl leading-[1.05] md:text-7xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg text-cream/80">{intro}</p>}
      </Container>
    </section>
  );
}
