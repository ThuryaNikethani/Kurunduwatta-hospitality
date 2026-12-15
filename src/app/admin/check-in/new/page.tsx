import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { checkInFromBooking, emptyCheckIn } from "@/lib/checkin-form";
import { checkInsForBookings } from "@/lib/checkin-store";
import { getBooking } from "@/lib/reservations";
import Container from "@/components/ui/Container";
import CheckInFormSheet from "@/components/admin/CheckInFormSheet";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("New check-in form"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const nowInSriLanka = () => new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", hour12: false });

// A new check-in form for a walk-in guest (?booking=KV-XXXXXX, started filled in from the
// walk-in booking), or ?blank=1, completely empty to print and fill by hand.
// Guests who booked ahead don't fill it: they gave their details when they booked.
export default async function NewCheckInPage({ searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const params = await searchParams;
  const ref = params.booking;
  const reference = typeof ref === "string" ? ref.trim().toUpperCase() : "";
  const today = sriLankaToday();
  const t = await getAdminT();

  let initial = emptyCheckIn();
  if (params.blank !== "1") {
    // A walk-in booking has one check-in form: open it if it was already filled
    const existing = reference ? (await checkInsForBookings([reference])).get(reference) : undefined;
    if (existing) redirect(`/admin/check-in/${existing}`);
    const booking = reference ? await getBooking(reference) : null;
    if (!booking || booking.kind !== "booking" || booking.source !== "walk-in") redirect("/admin/walk-in");
    initial = checkInFromBooking(booking, today, nowInSriLanka());
  }

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Guest check-in form")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t("Fill it with the guest at Reception. The guest can sign on this screen, or print the form and sign on paper.")}
        </p>
        <CheckInFormSheet id={null} initial={initial} />
      </Container>
    </section>
  );
}
