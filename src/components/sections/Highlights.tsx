import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

// Alternating image/text feature blocks for Dining and Wellness.
const highlights = [
  {
    eyebrow: "Dining",
    title: "Sri Lankan & international cuisine",
    text: "Buffets, live BBQ nights, High Tea and an à la carte menu — from traditional rice and curry and seafood curry pots to grills, pasta and Sri Lankan desserts.",
    href: "/dining",
    image: "Restaurant",
  },
  {
    eyebrow: "Wellness",
    title: "Pool, gym & sports",
    text: "Swim in the pool, work out in the gym, or play tennis, badminton and billiards. The gym, billiards and tennis court are complimentary for Full Board guests.",
    href: "/wellness",
    image: "Swimming pool",
  },
];

export default function Highlights() {
  return (
    <section className="py-32">
      <Container className="space-y-32">
        {highlights.map((item, i) => (
          <div key={item.href} className="grid items-center gap-12 md:grid-cols-2">
            <Reveal className={i % 2 ? "md:order-2" : ""}>
              <MediaPlaceholder label={item.image} className="aspect-[4/5]" />
            </Reveal>
            <Reveal>
              <p className="eyebrow mb-4">{item.eyebrow}</p>
              <h2 className="font-display text-4xl md:text-5xl">{item.title}</h2>
              <p className="mt-5 text-lg text-muted">{item.text}</p>
              <div className="mt-8">
                <Button href={item.href} variant="outline">Discover</Button>
              </div>
            </Reveal>
          </div>
        ))}
      </Container>
    </section>
  );
}
