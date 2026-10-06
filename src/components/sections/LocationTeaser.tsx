import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";
import LocationMap from "./LocationMap";

export default function LocationTeaser() {
  return (
    <section className="py-32">
      <Container>
        <SectionHeading eyebrow="Location" title="Find us in Pitigala" intro="Travel times from Colombo, Galle and the airport." />
        <Reveal>
          <LocationMap />
        </Reveal>
        <div className="mt-12">
          <Button href="/location" variant="outline">Getting here</Button>
        </div>
      </Container>
    </section>
  );
}
