"use client";

import { useRouter } from "next/navigation";
import { trackEvent } from "@/lib/analytics";

// Quick availability search - sends guests to /booking with their dates.
export default function BookingBar() {
  const router = useRouter();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const params = new URLSearchParams(data as unknown as Record<string, string>);
    trackEvent("booking_search", Object.fromEntries(params));
    router.push(`/booking?${params.toString()}`);
  }

  const field = "flex min-w-0 flex-col gap-1 px-5 py-3 md:px-6";
  const label = "text-xs font-medium text-amber";

  // Rounded search bar: fields separated by thin dividers, pill button with an arrow
  return (
    <form
      onSubmit={onSubmit}
      className="grid grid-cols-2 items-center gap-y-2 rounded-3xl border border-cream/15 bg-forest/70 p-2 text-sm text-cream shadow-2xl shadow-black/20 backdrop-blur-md md:grid-cols-[1fr_1fr_1fr_auto] md:rounded-full"
    >
      <label className={field}>
        <span className={label}>Check in</span>
        <input type="date" name="checkIn" required className="w-full min-w-0 bg-transparent outline-none [color-scheme:dark]" />
      </label>
      <label className={`${field} border-l border-cream/15`}>
        <span className={label}>Check out</span>
        <input type="date" name="checkOut" required className="w-full min-w-0 bg-transparent outline-none [color-scheme:dark]" />
      </label>
      <label className={`${field} col-span-2 border-t border-cream/15 pt-4 md:col-span-1 md:border-t-0 md:border-l md:pt-3`}>
        <span className={label}>Guests</span>
        <select name="guests" defaultValue="2" className="bg-transparent outline-none">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n} className="text-forest">{n} {n === 1 ? "guest" : "guests"}</option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="group col-span-2 inline-flex items-center justify-between gap-4 rounded-full bg-amber py-2 pr-2 pl-6 text-[0.95rem] font-medium text-forest transition-colors hover:bg-amber-light md:col-span-1"
      >
        Check availability
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-amber">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M1 8h13m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
    </form>
  );
}
