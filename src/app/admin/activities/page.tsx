import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { activitySchedule, timedExperiences } from "@/lib/activity-times";
import { activityHours, capacityOf, validDay } from "@/lib/activity-hours";
import { sriLankaToday } from "@/lib/booking";
import { getStays } from "@/lib/cms";
import Container from "@/components/ui/Container";
import ActivitySchedule from "@/components/admin/ActivitySchedule";

export const metadata: Metadata = { title: "Activity times", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Staff: the activities booked for a day (kayaking, ATV, pool table...) with their times, and the
// ones still waiting for a time. Staff can set or change a time for a guest.
export default async function ActivitiesPage({ searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const param = (await searchParams).day;
  const today = sriLankaToday();
  const day = validDay(param) ? param : today;
  const [schedule, experiences, stays] = await Promise.all([activitySchedule(day), timedExperiences(), getStays()]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Activity times</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          Times guests booked with their room or from their QR code. Outdoor activities run {activityHours.outdoor.open} to {activityHours.outdoor.close}, indoor ones
          (pool table) {activityHours.indoor.open} to {activityHours.indoor.close}. A time shows as taken once all are booked:{" "}
          {experiences.map((e) => `${e.title} ${capacityOf(e)}`).join(", ")} at a time.
        </p>
        <ActivitySchedule
          key={day}
          day={day}
          today={today}
          initial={schedule}
          experiences={experiences.map((e) => ({ slug: e.slug, title: e.title, capacity: capacityOf(e), indoor: Boolean(e.indoor) }))}
          stayNames={Object.fromEntries(stays.map((s) => [s.slug, s.name]))}
        />
      </Container>
    </section>
  );
}
