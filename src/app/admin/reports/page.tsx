import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import Container from "@/components/ui/Container";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Reports"), robots: { index: false } };
}

const reports = [
  {
    href: "/admin/reports/revenue",
    title: "Revenue & occupancy",
    who: "For the owners",
    text: "A month's revenue and occupancy, paid and still to pay, revenue by room, rooms in use each night and the last 12 months.",
  },
  {
    href: "/admin/reports/today",
    title: "Arrivals & departures",
    who: "For Reception, every morning",
    text: "Who arrives, who leaves and what they still owe, who is staying tonight, and the rooms in use for the next 7 nights.",
  },
  {
    href: "/admin/reports/sources",
    title: "Booking sources",
    who: "For the owners and marketing",
    text: "How many bookings come from the website, phone, WhatsApp, walk-ins and others, their value, and how walk-ins pay.",
  },
  {
    href: "/admin/reports/kitchen",
    title: "Kitchen",
    who: "For the kitchen, every morning",
    text: "Breakfasts, lunches and dinners to prepare, guests by meal plan, and dietary needs and allergies from the check-in forms.",
  },
];

// The list of reports. Each one can be printed on the company letterhead or downloaded as CSV.
export default async function ReportsPage() {
  if (!(await getAdmin())) redirect("/admin/login");
  const t = await getAdminT();
  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Reports")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">{t("Every report can be printed on the company letterhead or downloaded as a CSV file for Excel.")}</p>
        <div className="grid gap-5 md:grid-cols-2">
          {reports.map((r) => (
            <Link key={r.href} href={r.href} className="group border border-forest/10 bg-cream p-6 transition-colors hover:border-forest/40">
              <p className="eyebrow">{t(r.who)}</p>
              <h2 className="mt-2 font-display text-3xl group-hover:text-leaf-deep">{t(r.title)}</h2>
              <p className="mt-3 text-sm text-muted">{t(r.text)}</p>
              <p className="mt-5 text-xs uppercase tracking-[0.2em] text-forest">{t("Open report")} →</p>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
