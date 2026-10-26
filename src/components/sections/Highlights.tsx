import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import Button from "@/components/ui/Button";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

// Alternating image/text feature blocks for Dining and Wellness.
const highlights = [
  {
    eyebrow: "Dining",
    title: "Sri Lankan & international cuisine",
    text: "Buffets, live BBQ nights, High Tea and an à la carte menu, from traditional rice and curry and seafood curry pots to grills, pasta and Sri Lankan desserts.",
    href: "/dining",
    image: "Restaurant",
    src: "/images/gallery/dining-highlight.jpg",
  },
  {
    eyebrow: "Wellness",
    title: "Spa, Ayurveda & fitness",
    text: "Unwind with traditional Ayurvedic spa treatments, swim in the pool, work out in the gym, or play tennis, badminton and billiards.",
    href: "/wellness",
    image: "Ayurveda spa",
    src: "/images/gallery/spa-treatment-room.jpg",
  },
];

export default function Highlights() {
  return (
    <section className="py-32">
      <Container className="space-y-32">
        {highlights.map((item, i) => (
          <div key={item.href} className="grid items-center gap-12 md:grid-cols-2">
            <Reveal className={i % 2 ? "md:order-2" : ""}>
              <MediaPlaceholder label={item.image} src={item.src} className="aspect-[4/5]" />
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
