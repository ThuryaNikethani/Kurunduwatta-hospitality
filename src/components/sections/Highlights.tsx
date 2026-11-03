import Link from "next/link";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

// Dining and Wellness as two large photo tiles; the details are on their pages.
const highlights = [
  { title: "Dining", line: "Sri Lankan & international cuisine", href: "/dining", image: "Restaurant", src: "/images/gallery/dining-highlight.jpg" },
  { title: "Wellness", line: "Spa, Ayurveda & fitness", href: "/wellness", image: "Ayurveda spa", src: "/images/gallery/spa-treatment-room.jpg" },
];

export default function Highlights() {
  return (
    <section className="py-20 md:py-24">
      <Container className="grid gap-5 md:grid-cols-2">
        {highlights.map((item) => (
          <Reveal key={item.href}>
            <Link href={item.href} className="group relative block overflow-hidden rounded-2xl">
              <div className="transition-transform duration-700 group-hover:scale-105">
                <MediaPlaceholder label={item.image} src={item.src} className="aspect-[4/3]" />
              </div>
              <div className="absolute inset-0 bg-forest/35 transition-colors group-hover:bg-forest/45" />
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-cream">
                <h2 className="font-display text-5xl md:text-6xl">{item.title}</h2>
                <p className="mt-2 text-lg text-cream/90">{item.line}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium">
                  Discover
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                    <path d="M1 8h13m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </Container>
    </section>
  );
}
