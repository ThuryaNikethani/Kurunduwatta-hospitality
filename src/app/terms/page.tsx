import type { Metadata } from "next";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms & Conditions" />
      <Container className="max-w-3xl py-24 text-muted">
        <p>Booking terms, cancellation policy and house rules — to be added.</p>
      </Container>
    </>
  );
}
