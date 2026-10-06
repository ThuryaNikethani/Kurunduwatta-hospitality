import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";

export default function BookingCTA() {
  return (
    <section className="bg-forest py-32 text-sand">
      <Container className="text-center">
        <p className="eyebrow mb-6">Reserve</p>
        <h2 className="mx-auto max-w-3xl font-display text-5xl md:text-6xl">Your escape to Pitigala awaits</h2>
        <div className="mt-10 flex justify-center gap-4">
          <Button href="/booking">Book your stay</Button>
          <Button href="/contact" variant="outline">Enquire</Button>
        </div>
      </Container>
    </section>
  );
}
