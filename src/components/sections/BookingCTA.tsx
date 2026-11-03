import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import LogoMark from "@/components/ui/LogoMark";

export default function BookingCTA() {
  return (
    <section className="theme-dark leaf-pattern py-20 text-cream md:py-24">
      <Container className="flex flex-col items-center text-center">
        <LogoMark className="mb-8 h-8" />
        <p className="eyebrow mb-6">Reserve</p>
        <h2 className="max-w-3xl font-display text-5xl md:text-6xl">Your tea garden escape awaits</h2>
        <p className="mt-6 max-w-xl text-cream/70">
          Every stay includes a free visit to the Athukorala Tea Factory with tea tasting.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Button href="/booking">Book your stay</Button>
          <Button href="/contact" variant="outline">Enquire</Button>
        </div>
      </Container>
    </section>
  );
}
