import { redirect } from "next/navigation";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// /admin opens the dashboard. Old links to the bookings list (/admin?view=...) still reach it.
export default async function AdminHome({ searchParams }: Props) {
  const view = (await searchParams).view;
  redirect(typeof view === "string" ? `/admin/bookings?view=${encodeURIComponent(view)}` : "/admin/dashboard");
}
