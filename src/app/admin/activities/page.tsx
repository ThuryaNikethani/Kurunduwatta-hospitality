import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { activitySchedule, timedExperiences } from "@/lib/activity-times";
import { activityHours, capacityOf, validDay } from "@/lib/activity-hours";
import { sriLankaToday } from "@/lib/booking";
import { getStays } from "@/lib/cms";
import Container from "@/components/ui/Container";
import ActivitySchedule from "@/components/admin/ActivitySchedule";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Activity times"), robots: { index: false } };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Staff: the activities booked for a day (kayaking, ATV, pool table...) with their times, and the
// ones still waiting for a time. Staff can set or change a time for a guest.
export default async function ActivitiesPage({ searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const param = (await searchParams).day;
  const today = sriLankaToday();
  const t = await getAdminT();
  const day = validDay(param) ? param : today;
  const [schedule, experiences, stays] = await Promise.all([activitySchedule(day), timedExperiences(), getStays()]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Activity times")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t(
            "Times guests booked with their room or from their QR code. Outdoor activities run {outdoorOpen} to {outdoorClose}, indoor ones (pool table) {indoorOpen} to {indoorClose}. A time shows as taken once all are booked: {capacities} at a time.",
            {
              outdoorOpen: activityHours.outdoor.open,
              outdoorClose: activityHours.outdoor.close,
              indoorOpen: activityHours.indoor.open,
              indoorClose: activityHours.indoor.close,
              capacities: experiences.map((e) => `${e.title} ${capacityOf(e)}`).join(", "),
            },
          )}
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
