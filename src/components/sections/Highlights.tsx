import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

// Alternating image/text feature blocks for Dining and Wellness.
const highlights = [
  {
    eyebrow: "Dining",
    title: "From our garden to your table",
    text: "Rice and curry cooked in clay pots, southern seafood from the Galle coast and fruit picked on the estate. Dine in the garden restaurant, on your veranda or by lantern light among the tea.",
    href: "/dining",
    image: "Garden restaurant",
  },
  {
    eyebrow: "Wellness",
    title: "Ayurveda in the hills",
    text: "Unwind with traditional Ayurvedic treatments using herbs grown nearby, morning yoga on the deck and a pool that looks out across the tea garden.",
    href: "/wellness",
    image: "Ayurveda spa",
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
