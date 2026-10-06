import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";

// Welcome / brand story teaser.
export default function Intro() {
  return (
    <section className="py-32">
      <Container className="grid gap-12 md:grid-cols-2">
        <Reveal>
          <p className="eyebrow mb-4">Welcome</p>
          <h2 className="font-display text-4xl leading-tight md:text-6xl">
            Intro headline about the villa goes here.
          </h2>
        </Reveal>
        <Reveal className="self-end">
          <p className="text-lg text-muted">
            Short introduction to Kurunduwatte Villa — its setting, history and spirit of
            hospitality. Real copy to be added.
          </p>
          <div className="mt-8">
            <Button href="/about" variant="outline">Our story</Button>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
