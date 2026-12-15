import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { listUploads, uploadsConfigured } from "@/lib/photo-store";
import { photosInUse } from "@/lib/content-store";
import Container from "@/components/ui/Container";
import PhotoLibrary from "@/components/admin/PhotoLibrary";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Photos"), robots: { index: false } };
}

// Photos staff uploaded. They can then be picked in Homepage and Prices & offers.
export default async function AdminPhotosPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const t = await getAdminT();
  const [photos, inUse] = await Promise.all([listUploads(), photosInUse()]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Photos")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t("Upload your own photos here (or with the Upload button next to any photo in Homepage and Prices & offers), then choose them there.")}
        </p>
        <PhotoLibrary photos={photos.map((p) => ({ ...p, inUse: inUse.includes(p.url) }))} configured={uploadsConfigured()} />
      </Container>
    </section>
  );
}
