import PageHero from "@/components/ui/PageHero";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";

export default function NotFound() {
  return (
    <>
      <PageHero eyebrow="404" title="Page not found" intro="The page you are looking for has wandered off." />
      <Container className="py-24">
        <Button href="/" variant="outline">Back to home</Button>
      </Container>
    </>
  );
}
