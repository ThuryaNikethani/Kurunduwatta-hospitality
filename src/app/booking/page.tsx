import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import BookingBar from "@/components/sections/BookingBar";

export const metadata: Metadata = {
  title: "Book Your Stay",
  description: "Check availability and reserve your stay at Kurunduwatta Villa.",
};

const steps = ["Dates & guests", "Choose your stay", "Add extras", "Your details", "Confirmation"];

const benefits = [
  "Best rate guaranteed",
  "Daily breakfast included",
  "Free afternoon tea tasting",
  "Free cancellation up to 7 days before arrival",
];

// Booking flow outline:
// 1. Search dates & guests  ->  2. Choose villa/room (from /api/availability)
// 3. Add extras (transfers, experiences)  ->  4. Guest details & payment  ->  5. Confirmation
export default function BookingPage() {
  return (
    <>
      <PageHero eyebrow="Reserve" title="Book your stay" intro="Book directly with us for the best rate and exclusive benefits." />
      <section className="theme-dark bg-forest pb-24 text-cream">
        <Container>
          <BookingBar />
          <ul className="mt-10 grid gap-4 text-sm text-cream/80 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b) => (
              <li key={b} className="flex items-center gap-3">
                <span className="h-2 w-2 shrink-0 bg-leaf" />
                {b}
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <Container className="py-24">
        <ol className="grid gap-6 text-sm md:grid-cols-5">
          {steps.map((step, i) => (
            <li key={step} className={`border-t-2 pt-4 ${i === 0 ? "border-leaf" : "border-forest/15"}`}>
              <span className="eyebrow">Step {i + 1}</span>
              <p className="mt-2 font-display text-2xl">{step}</p>
            </li>
          ))}
        </ol>
        <p className="mt-12 text-muted">Booking engine integration — to be connected.</p>
      </Container>
    </>
  );
}
