import { getHomepage, getStats } from "@/lib/site-content";
import Emphasis from "@/components/ui/Emphasis";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import MoreLink from "@/components/ui/MoreLink";
import { getSiteT } from "@/lib/i18n/site-server";

// Welcome line with key facts; the full story is on /about.
export default async function Intro() {
  const [stats, { intro }, t] = await Promise.all([getStats(), getHomepage(), getSiteT()]);

  return (
    <section className="py-20 md:py-24">
      <Container>
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            {intro.eyebrow && <p className="eyebrow mb-4">{intro.eyebrow}</p>}
            <h2 className="font-display text-4xl leading-tight md:text-5xl">
              <Emphasis text={intro.title} className="italic text-leaf-deep" />
            </h2>
          </div>
          <MoreLink href="/about">{t("Our story")}</MoreLink>
        </Reveal>

        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
          {stats.map((s) => (
            <Reveal key={s.label} className="rounded-xl bg-mist p-5 sm:p-6">
              <p className="font-display text-4xl text-leaf-deep">{s.value}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.15em] text-muted">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
