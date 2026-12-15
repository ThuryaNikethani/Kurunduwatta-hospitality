import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { getStays } from "@/lib/cms";
import { todayIso } from "@/lib/booking";
import Container from "@/components/ui/Container";
import ManualBookingForm from "@/components/admin/ManualBookingForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Add booking"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Staff: add a booking taken by phone / WhatsApp / at Reception, or block dates.
export default async function AdminNewBookingPage({ searchParams }: Props) {
  if (!(await isAdmin())) redirect("/admin/login");
  const mode = (await searchParams).mode === "block" ? "block" : "booking";
  const t = await getAdminT();

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Add booking or block dates")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">{t("Bookings taken outside the website must be added here, so the same room is never sold twice.")}</p>
        <ManualBookingForm stays={await getStays()} today={todayIso()} initialMode={mode} />
      </Container>
    </section>
  );
}
