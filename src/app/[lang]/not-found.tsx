import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import { getSiteT } from "@/lib/i18n/site-server";

export default async function NotFound() {
  const t = await getSiteT();
  return (
    <>
      <PageHero eyebrow="404" title={t("Page not found")} intro={t("The page you are looking for has wandered off.")} />
      <Container className="py-24">
        <Button href="/" variant="outline">{t("Back to home")}</Button>
      </Container>
    </>
  );
}
