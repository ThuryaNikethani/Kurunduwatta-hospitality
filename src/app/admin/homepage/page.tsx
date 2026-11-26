import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { getHomepage } from "@/lib/cms";
import { siteContentChanges, siteImages } from "@/lib/content-store";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
import HomepageEditor from "@/components/admin/HomepageEditor";

export const metadata: Metadata = { title: "Homepage", robots: { index: false } };

// Homepage text and photos. Changes show on the website straight away.
export default async function AdminHomepagePage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const [content, changes] = await Promise.all([getHomepage(), siteContentChanges()]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Homepage</h1>
        <p className="mt-2 mb-8 text-sm text-muted">Saved changes show on the website straight away. Photos are chosen from those already on the website.</p>
        <AdminNav />
        <HomepageEditor content={content} images={siteImages()} change={changes.homepage} />
      </Container>
    </section>
  );
}
