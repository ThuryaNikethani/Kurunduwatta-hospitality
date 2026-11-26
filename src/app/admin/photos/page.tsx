import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { listUploads, uploadsConfigured } from "@/lib/photo-store";
import { photosInUse } from "@/lib/content-store";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
import PhotoLibrary from "@/components/admin/PhotoLibrary";

export const metadata: Metadata = { title: "Photos", robots: { index: false } };

// Photos staff uploaded. They can then be picked in Homepage and Prices & offers.
export default async function AdminPhotosPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const [photos, inUse] = await Promise.all([listUploads(), photosInUse()]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Photos</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          Upload your own photos here (or with the Upload button next to any photo in Homepage and Prices & offers), then choose them there.
        </p>
        <AdminNav />
        <PhotoLibrary photos={photos.map((p) => ({ ...p, inUse: inUse.includes(p.url) }))} configured={uploadsConfigured()} />
      </Container>
    </section>
  );
}
