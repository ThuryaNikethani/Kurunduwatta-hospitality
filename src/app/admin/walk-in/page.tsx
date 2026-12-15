import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { getExperiences, getExtras, getStays } from "@/lib/cms";
import Container from "@/components/ui/Container";
import WalkInForm from "@/components/admin/WalkInForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Walk-in guest"), robots: { index: false } };
}

// Staff: a guest arrives without a booking and stays from tonight.
export default async function WalkInPage() {
  if (!(await getAdmin())) redirect("/admin/login");
  const t = await getAdminT();

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Walk-in guest")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">{t("Book a room for a guest at Reception, then fill their check-in form.")}</p>
        <WalkInForm stays={await getStays()} extras={await getExtras()} experiences={await getExperiences()} today={sriLankaToday()} />
      </Container>
    </section>
  );
}
