import { getHomepage, getStays } from "@/lib/site-content";
import Container from "@/components/ui/Container";
import SectionHeading from "@/components/ui/SectionHeading";
import Carousel from "@/components/ui/Carousel";
import MoreLink from "@/components/ui/MoreLink";
import StayCard from "./StayCard";
import { getSiteT } from "@/lib/i18n/site-server";

// All stays as cards in a side-scrolling row: photo, name, small tags, price.
// The full descriptions are on each stay's page.
export default async function StaysPreview() {
  const [stays, { headings }, t] = await Promise.all([getStays(), getHomepage(), getSiteT()]);

  return (
    <section className="py-20 md:py-24">
      <Container>
        <SectionHeading {...headings.stays} />
        <Carousel label={t("Rooms and cottages")} footer={<MoreLink href="/stay">{t("See all stays")}</MoreLink>}>
          {stays.map((stay) => (
            <StayCard key={stay.slug} stay={stay} summary={false} />
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
