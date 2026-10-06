import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import BookingBar from "@/components/sections/BookingBar";

export const metadata: Metadata = {
  title: "Book Your Stay",
  description: "Check availability and reserve your stay at Kurunduwatte Villa.",
};

// Booking flow outline:
// 1. Search dates & guests  ->  2. Choose villa/room (from /api/availability)
// 3. Add extras (transfers, experiences)  ->  4. Guest details & payment  ->  5. Confirmation
export default function BookingPage() {
  return (
    <>
      <PageHero eyebrow="Reserve" title="Book your stay" intro="Best rates when booking direct." />
      <section className="bg-ink pb-24 text-sand">
        <Container>
          <BookingBar />
        </Container>
      </section>
      <Container className="py-24">
        <ol className="grid gap-6 text-sm md:grid-cols-5">
          {["Dates & guests", "Choose your stay", "Add extras", "Your details", "Confirmation"].map((step, i) => (
            <li key={step} className="border-t border-ink/20 pt-4">
              <span className="eyebrow">Step {i + 1}</span>
              <p className="mt-2">{step}</p>
            </li>
          ))}
        </ol>
        <p className="mt-12 text-muted">Booking engine integration — to be connected.</p>
      </Container>
    </>
  );
}
