import { getHomepage, getStays } from "@/lib/cms";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";
import StayCard from "./StayCard";

// All stays as cards in a side-scrolling row: photo, name, small tags, price.
// The full descriptions are on each stay's page.
export default async function StaysPreview() {
  const [stays, { headings }] = await Promise.all([getStays(), getHomepage()]);

  return (
    <section className="py-20 md:py-24">
      <Container>
        <SectionHeading {...headings.stays} />
        <Carousel label="Rooms and cottages" footer={<MoreLink href="/stay">See all stays</MoreLink>}>
          {stays.map((stay) => (
            <StayCard key={stay.slug} stay={stay} summary={false} />
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
