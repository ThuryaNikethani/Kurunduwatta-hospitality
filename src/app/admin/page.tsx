import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { getOffers, getStays } from "@/lib/cms";
import { HOLD_HOURS, listBookings, type BookingRow } from "@/lib/reservations";
import { mealPlanLabels } from "@/lib/pricing";
import { activityFor, type Activity } from "@/lib/staff";
import { checkInsForBookings } from "@/lib/checkin-store";
import { formatDate } from "@/components/booking/format";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
import BookingActions from "@/components/admin/BookingActions";

export const metadata: Metadata = { title: "Bookings", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const usd = (cents: number) => `USD ${(cents / 100).toFixed(2)}`;
const views = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "all", label: "All" },
] as const;

const sourceLabels: Record<string, string> = {
  website: "Website",
  phone: "Phone",
  whatsapp: "WhatsApp",
  "walk-in": "Walk-in",
  email: "Email",
  "travel-agent": "Travel agent",
  other: "Other",
};
const paymentLabels: Record<string, string> = { card: "Card", "bank-transfer": "Bank transfer", cash: "Cash" };

function statusBadge(b: BookingRow) {
  if (b.kind === "block") {
    return b.status === "cancelled"
      ? { label: "Block removed", className: "bg-forest/10 text-muted" }
      : { label: "Blocked", className: "bg-forest text-cream" };
  }
  if (b.status === "cancelled") return { label: "Cancelled", className: "bg-forest/10 text-muted" };
  if (b.status === "confirmed") return { label: "Confirmed", className: "bg-leaf/40 text-forest" };
  if (b.holdExpired) return { label: "Hold expired", className: "bg-amber/20 text-amber-deep" };
  return { label: "New request", className: "bg-amber/30 text-forest" };
}

export default async function AdminBookingsPage({ searchParams }: Props) {
  if (!(await isAdmin())) redirect("/admin/login");

  const viewParam = (await searchParams).view;
  const view = views.find((v) => v.value === viewParam)?.value ?? "upcoming";
  const [bookings, stays, offers] = await Promise.all([listBookings(view), getStays(), getOffers()]);
  const stayName = (slug: string) => stays.find((s) => s.slug === slug)?.name ?? slug;
  const checkIns = await checkInsForBookings(bookings.filter((b) => b.source === "walk-in").map((b) => b.reference));
  // Who did what on each booking (confirmed, marked paid, ...)
  const history = new Map<string, Activity[]>();
  for (const a of await activityFor(bookings.map((b) => b.reference))) history.set(a.target, [...(history.get(a.target) ?? []), a]);
  const historyLine = (reference: string) => {
    const items = history.get(reference);
    if (!items?.length) return null;
    return (
      <p className="mt-3 text-xs text-muted/80">
        History:{" "}
        {items
          .map((a) => `${a.action} by ${a.staffName}, ${new Date(a.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}`)
          .join(" · ")}
      </p>
    );
  };

  const live = bookings.filter((b) => b.status !== "cancelled" && b.kind === "booking");
  const stats = [
    { label: "New requests", value: live.filter((b) => b.status === "pending" && !b.holdExpired).length },
    { label: "Confirmed", value: live.filter((b) => b.status === "confirmed").length },
    { label: "Advance unpaid", value: live.filter((b) => b.paymentStatus === "unpaid" && !b.holdExpired).length },
    { label: "Advance paid", value: live.filter((b) => b.paymentStatus === "paid").length },
  ];

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Bookings</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          New requests hold their dates for {HOLD_HOURS} hours. Confirm them or mark the advance paid to keep the dates.
        </p>
        <AdminNav />

        <div className="mb-8 grid grid-cols-2 gap-px bg-forest/10 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-cream p-5">
              <p className="font-display text-4xl">{s.value}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.15em] text-muted">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="mb-6 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em]">
          <Link href="/admin/new" className="border border-amber bg-amber px-4 py-2 text-forest hover:bg-amber-light">+ Phone / WhatsApp booking</Link>
          <Link href="/admin/walk-in" className="border border-amber bg-amber px-4 py-2 text-forest hover:bg-amber-light">+ Walk-in guest</Link>
          <Link href="/admin/new?mode=block" className="mr-auto border border-forest/20 px-4 py-2 text-muted hover:border-forest/50">Block dates</Link>
          {views.map((v) => (
            <Link
              key={v.value}
              href={`/admin?view=${v.value}`}
              className={`border px-4 py-2 ${view === v.value ? "border-forest bg-forest text-cream" : "border-forest/20 text-muted hover:border-forest/50"}`}
            >
              {v.label}
            </Link>
          ))}
        </div>

        {bookings.length === 0 ? (
          <p className="border border-forest/10 bg-cream p-10 text-center text-muted">No bookings yet.</p>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const badge = statusBadge(b);
              const nights = Math.round((Date.parse(b.checkOut) - Date.parse(b.checkIn)) / 86_400_000);
              if (b.kind === "block") {
                return (
                  <article key={b.reference} className={`border border-dashed border-forest/30 bg-cream/60 p-6 ${b.status === "cancelled" ? "opacity-60" : ""}`}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-display text-2xl">{stayName(b.staySlug)} · closed</p>
                        <p className="mt-1 text-sm">
                          {formatDate(b.checkIn)} → {formatDate(b.checkOut)} · {nights} night{nights === 1 ? "" : "s"} · {b.guestName}
                        </p>
                      </div>
                      <span className={`px-3 py-1 text-[11px] uppercase tracking-[0.15em] ${badge.className}`}>{badge.label}</span>
                    </div>
                    <div className="mt-4 border-t border-forest/10 pt-4">
                      <BookingActions reference={b.reference} status={b.status} paymentStatus={b.paymentStatus} holdExpired={false} isBlock />
                      {historyLine(b.reference)}
                    </div>
                  </article>
                );
              }
              return (
                <article key={b.reference} className={`border border-forest/10 bg-cream p-6 ${b.status === "cancelled" ? "opacity-60" : ""}`}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-display text-2xl">
                        {b.reference} · {stayName(b.staySlug)}
                      </p>
                      <p className="mt-1 text-sm">
                        {formatDate(b.checkIn)} → {formatDate(b.checkOut)} · {nights} night{nights === 1 ? "" : "s"} · {b.adults} adult
                        {b.adults === 1 ? "" : "s"}
                        {b.children ? `, ${b.children} child${b.children === 1 ? "" : "ren"}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-[0.15em]">
                      <span className="bg-forest/5 px-3 py-1 text-muted">{sourceLabels[b.source] ?? b.source}</span>
                      <span className={`px-3 py-1 ${badge.className}`}>{badge.label}</span>
                      <span className={`px-3 py-1 ${b.paymentStatus === "paid" ? "bg-leaf/40 text-forest" : "bg-forest/10 text-muted"}`}>
                        {b.paymentStatus === "paid" ? (b.advanceCents >= b.totalCents && b.totalCents > 0 ? "Paid in full" : "Advance paid") : "Advance unpaid"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 text-sm md:grid-cols-3">
                    <div>
                      <p className="eyebrow">Guest</p>
                      <p className="mt-1 font-medium">{b.guestName}</p>
                      {b.guestEmail && (
                        <p className="text-muted">
                          <a href={`mailto:${b.guestEmail}`} className="hover:text-leaf-deep">{b.guestEmail}</a>
                        </p>
                      )}
                      <p className="text-muted">
                        <a href={`https://wa.me/${b.guestPhone.replace(/[^\d]/g, "")}`} className="hover:text-leaf-deep">{b.guestPhone}</a>
                        {b.guestCountry ? ` · ${b.guestCountry}` : ""}
                      </p>
                    </div>
                    <div>
                      <p className="eyebrow">Payment</p>
                      <p className="mt-1">Total {usd(b.totalCents)}</p>
                      <p className="text-muted">Advance {usd(b.advanceCents)} · {paymentLabels[b.paymentMethod] ?? b.paymentMethod}</p>
                      {b.transactionId && <p className="text-muted">Txn {b.transactionId}</p>}
                    </div>
                    <div>
                      <p className="eyebrow">Details</p>
                      <p className="mt-1 text-muted">Meal plan: {mealPlanLabels[b.mealPlan] ?? b.mealPlan}</p>
                      {b.arrivalTime && <p className="text-muted">Arrival: {b.arrivalTime}</p>}
                      {b.offer && <p className="text-muted">Offer: {offers.find((o) => o.slug === b.offer)?.title ?? b.offer}</p>}
                      {b.extras.length > 0 && <p className="text-muted">Extras: {b.extras.join(", ")}</p>}
                      {b.experiences.length > 0 && <p className="text-muted">Activities: {b.experiences.join(", ")}</p>}
                      {b.requests && <p className="text-muted">Requests: {b.requests}</p>}
                      {b.adminNotes && <p className="text-muted">Staff notes: {b.adminNotes}</p>}
                      <p className="text-xs text-muted/70">Received {new Date(b.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Colombo" })}</p>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-forest/10 pt-4">
                    <BookingActions
                      reference={b.reference}
                      status={b.status}
                      paymentStatus={b.paymentStatus}
                      holdExpired={b.holdExpired}
                      guestPhone={b.guestPhone}
                      guestEmail={b.guestEmail}
                      walkIn={b.source === "walk-in"}
                      paidInFull={b.paymentStatus === "paid" && b.advanceCents >= b.totalCents}
                    />
                    {b.status !== "cancelled" && b.source === "walk-in" && (
                      <Link
                        href={checkIns.has(b.reference) ? `/admin/check-in/${checkIns.get(b.reference)}` : `/admin/check-in/new?booking=${b.reference}`}
                        className="mt-3 inline-block border border-forest/30 px-3 py-2 text-[11px] uppercase tracking-[0.15em] hover:border-forest"
                      >
                        {checkIns.has(b.reference) ? "✓ Check-in form" : "Check-in form"}
                      </Link>
                    )}
                    {historyLine(b.reference)}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}
