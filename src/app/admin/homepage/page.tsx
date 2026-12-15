import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { getHomepage } from "@/lib/cms";
import { photoChoices, siteContentChanges } from "@/lib/content-store";
import Container from "@/components/ui/Container";
import HomepageEditor from "@/components/admin/HomepageEditor";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Homepage"), robots: { index: false } };
}

// Homepage text and photos. Changes show on the website straight away.
export default async function AdminHomepagePage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const t = await getAdminT();
  const [content, changes, images] = await Promise.all([getHomepage(), siteContentChanges(), photoChoices()]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Homepage")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">{t("Saved changes show on the website straight away. Pick a photo from the list, or upload a new one.")}</p>
        <HomepageEditor content={content} images={images} change={changes.homepage} />
      </Container>
    </section>
  );
}
