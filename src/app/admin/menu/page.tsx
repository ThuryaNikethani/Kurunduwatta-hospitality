import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { getMenu } from "@/lib/cms";
import { photoChoices, siteContentChanges } from "@/lib/content-store";
import Container from "@/components/ui/Container";
import MenuEditor from "@/components/admin/MenuEditor";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Restaurant menu"), robots: { index: false } };
}

// The menu on the Dining page. Changes show on the website (and on the guest order list) straight away.
export default async function AdminMenuPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const t = await getAdminT();
  const [menu, changes, images] = await Promise.all([getMenu(), siteContentChanges(), photoChoices()]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Restaurant menu")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">{t("Saved changes show on the Dining page and on the guest order list straight away.")}</p>
        <MenuEditor menu={menu} images={images} change={changes.menu} />
      </Container>
    </section>
  );
}
