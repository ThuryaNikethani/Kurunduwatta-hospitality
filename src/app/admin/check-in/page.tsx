import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { sriLankaToday } from "@/lib/booking";
import { getStays } from "@/lib/cms";
import { checkInsForBookings, listCheckIns } from "@/lib/checkin-store";
import { bookingsBetween } from "@/lib/reservations";
import { addDays, formatDate } from "@/components/booking/format";
import Container from "@/components/ui/Container";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Check-in forms"), robots: { index: false } };
}

const link = "border px-4 py-2 text-xs uppercase tracking-[0.2em]";

// Check-in forms for walk-in guests (guests who book ahead give their details when they book):
// today's walk-ins, a blank form to print, and the saved forms.
export default async function CheckInListPage() {
  if (!(await getAdmin())) redirect("/admin/login");
  const { t, locale } = await getAdminI18n();
  const today = sriLankaToday();
  const [forms, stays, nearby] = await Promise.all([listCheckIns(), getStays(), bookingsBetween(today, addDays(today, 1))]);
  const arrivals = nearby.filter((b) => b.kind === "booking" && b.source === "walk-in" && b.checkIn === today);
  const filled = await checkInsForBookings(arrivals.map((b) => b.reference));
  const stayName = (slug: string) => stays.find((s) => s.slug === slug)?.name ?? slug;

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Walk-in check-in forms")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t("Guests who arrive without a booking fill this form. Guests who booked ahead already gave their details when they booked. Saved forms stay here and can be printed any time.")}
        </p>

        <div className="mb-8 flex flex-wrap gap-2">
          <Link href="/admin/walk-in" className={`${link} border-amber bg-amber text-forest hover:bg-amber-light`}>
            + {t("Walk-in guest")}
          </Link>
          <Link href="/admin/check-in/new?blank=1" className={`${link} border-forest/20 text-muted hover:border-forest/50`}>
            {t("Blank form to print")}
          </Link>
        </div>

        <div className="border border-forest/10 bg-cream p-6">
          <h2 className="font-display text-3xl">{t("Walk-in guests today")}</h2>
          {arrivals.length === 0 ? (
            <p className="mt-4 text-sm text-muted">{t("No walk-in guests today.")}</p>
          ) : (
            <ul className="mt-4 divide-y divide-forest/10">
              {arrivals.map((b) => {
                const formId = filled.get(b.reference);
                return (
                  <li key={b.reference} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <span>
                      <span className="font-medium">{b.guestName}</span> · {b.reference} · {stayName(b.staySlug)} · {t("until {date}", { date: formatDate(b.checkOut, locale) })}
                    </span>
                    {formId ? (
                      <Link href={`/admin/check-in/${formId}`} className={`${link} border-leaf-deep bg-leaf/20`}>
                        ✓ {t("Checked in · view form")}
                      </Link>
                    ) : (
                      <Link href={`/admin/check-in/new?booking=${b.reference}`} className={`${link} border-forest bg-forest text-cream hover:bg-moss`}>
                        {t("Fill check-in form")}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="mt-8 border border-forest/10 bg-cream p-6">
          <h2 className="font-display text-3xl">{t("Saved forms")}</h2>
          {forms.length === 0 ? (
            <p className="mt-4 text-sm text-muted">{t("No check-in forms yet.")}</p>
          ) : (
            <ul className="mt-4 divide-y divide-forest/10">
              {forms.map((f) => (
                <li key={f.id}>
                  <Link href={`/admin/check-in/${f.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm hover:text-leaf-deep">
                    <span>
                      <span className="font-medium">{f.guestName}</span>
                      {f.bookingReference && ` · ${f.bookingReference}`}
                      {f.arrivalDate && ` · ${t("arrived {date}", { date: formatDate(f.arrivalDate, locale) })}`}
                    </span>
                    <span className="text-xs text-muted">{t("by {name}", { name: f.createdBy })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </section>
  );
}
