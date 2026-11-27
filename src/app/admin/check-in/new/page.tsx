import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { checkInFromBooking, emptyCheckIn } from "@/lib/checkin-form";
import { checkInsForBookings } from "@/lib/checkin-store";
import { getBooking } from "@/lib/reservations";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
import CheckInFormSheet from "@/components/admin/CheckInFormSheet";

export const metadata: Metadata = { title: "New check-in form", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const nowInSriLanka = () => new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", hour12: false });

// A new guest check-in form. From a booking (?booking=KV-XXXXXX) it starts filled in;
// ?blank=1 starts completely empty, to print and fill by hand.
export default async function NewCheckInPage({ searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const params = await searchParams;
  const ref = params.booking;
  const reference = typeof ref === "string" ? ref.trim().toUpperCase() : "";
  const today = sriLankaToday();

  let initial = params.blank === "1" ? emptyCheckIn() : { ...emptyCheckIn(), arrivalDate: today, checkInDate: today, checkInTime: nowInSriLanka() };
  if (reference) {
    // A booking has one check-in form: open it if it was already filled
    const existing = (await checkInsForBookings([reference])).get(reference);
    if (existing) redirect(`/admin/check-in/${existing}`);
    const booking = await getBooking(reference);
    if (booking && booking.kind === "booking") initial = checkInFromBooking(booking, today, nowInSriLanka());
  }

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Guest check-in form</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          Fill it with the guest at Reception. The guest can sign on this screen, or print the form and sign on paper.
        </p>
        <AdminNav />
        <CheckInFormSheet id={null} initial={initial} />
      </Container>
    </section>
  );
}
