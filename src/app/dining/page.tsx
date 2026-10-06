import type { Metadata } from "next";
import { getMenu } from "@/lib/cms";
import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import PlannedSections from "@/components/ui/PlannedSections";
import BookingCTA from "@/components/sections/BookingCTA";

export const metadata: Metadata = {
  title: "Dining",
  description: "Sri Lankan home cooking and southern flavours at Kurunduwatta Villa.",
};

export default async function DiningPage() {
  const menu = await getMenu();

  return (
    <>
      <PageHero
        eyebrow="Dining"
        title="From our garden to your table"
        intro="Our cooks prepare the dishes they grew up with, using vegetables and fruit from the estate, spices from the village and fish from the southern coast."
      />
      <PlannedSections
        sections={[
          { title: "The Garden Restaurant", note: "An open-sided pavilion overlooking the tea, serving breakfast, lunch and dinner from 7:00 AM to 10:00 PM." },
          { title: "Dinner Among the Tea", note: "A private candlelit dinner set up between the tea rows — perfect for birthdays, anniversaries and proposals." },
          { title: "In-Villa Dining", note: "Enjoy breakfast on your veranda or a quiet dinner by your plunge pool." },
        ]}
      />

      <section className="bg-mist py-24">
        <Container>
          <p className="eyebrow mb-4">Sample menu</p>
          <h2 className="mb-16 font-display text-5xl">A taste of the south</h2>
          <div className="grid gap-12 md:grid-cols-3">
            {menu.map((section) => (
              <Reveal key={section.category}>
                <h3 className="border-b border-forest/15 pb-4 font-display text-3xl text-leaf-deep">{section.category}</h3>
                <ul className="mt-6 space-y-6">
                  {section.items.map((item) => (
                    <li key={item.name}>
                      <p className="font-medium">{item.name}</p>
                      <p className="mt-1 text-sm text-muted">{item.description}</p>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>
      <BookingCTA />
    </>
  );
}
