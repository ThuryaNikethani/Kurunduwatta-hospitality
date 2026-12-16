import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import LogoMark from "@/components/ui/LogoMark";
import { getHomepage } from "@/lib/site-content";
import { getSiteT } from "@/lib/i18n/site-server";

// Closing banner on the homepage and at the bottom of several other pages.
export default async function BookingCTA() {
  const [{ closing }, t] = await Promise.all([getHomepage(), getSiteT()]);

  return (
    <section className="theme-dark leaf-pattern py-20 text-cream md:py-24">
      <Container className="flex flex-col items-center text-center">
        <LogoMark className="mb-8 h-8" />
        {closing.eyebrow && <p className="eyebrow mb-6">{closing.eyebrow}</p>}
        <h2 className="max-w-3xl font-display text-5xl md:text-6xl">{closing.title}</h2>
        {closing.text && <p className="mt-6 max-w-xl text-cream/70">{closing.text}</p>}
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Button href="/booking">{t("Book your stay")}</Button>
          <Button href="/contact" variant="outline">{t("Enquire")}</Button>
        </div>
      </Container>
    </section>
  );
}
