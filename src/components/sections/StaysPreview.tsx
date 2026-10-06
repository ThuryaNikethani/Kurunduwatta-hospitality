import { getStays } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import StayCard from "./StayCard";

export default async function StaysPreview() {
  const stays = (await getStays()).slice(0, 3);

  return (
    <section className="py-32">
      <Container>
        <SectionHeading
          eyebrow="Stay"
          title="Villas, suites & rooms"
          intro="Twelve rooms spread across the estate, each with a view of the tea garden or the hills — from a cosy planter's room to a private villa with its own pool."
        />
        <div className="grid gap-10 md:grid-cols-3">
          {stays.map((stay) => (
            <Reveal key={stay.slug}>
              <StayCard stay={stay} />
            </Reveal>
          ))}
        </div>
        <div className="mt-16">
          <Button href="/stay" variant="outline">View all stays</Button>
        </div>
      </Container>
    </section>
  );
}
