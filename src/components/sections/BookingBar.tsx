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

  return (
    <form onSubmit={onSubmit} className="theme-dark grid grid-cols-2 gap-px bg-leaf/30 text-sm text-cream md:grid-cols-4">
      <label className="flex flex-col gap-1 bg-forest/85 p-4 backdrop-blur">
        <span className="eyebrow">Check in</span>
        <input type="date" name="checkIn" required className="w-full min-w-0 bg-transparent outline-none [color-scheme:dark]" />
      </label>
      <label className="flex flex-col gap-1 bg-forest/85 p-4 backdrop-blur">
        <span className="eyebrow">Check out</span>
        <input type="date" name="checkOut" required className="w-full min-w-0 bg-transparent outline-none [color-scheme:dark]" />
      </label>
      <label className="flex flex-col gap-1 bg-forest/85 p-4 backdrop-blur">
        <span className="eyebrow">Guests</span>
        <select name="guests" defaultValue="2" className="bg-transparent outline-none">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n} className="text-forest">{n} {n === 1 ? "guest" : "guests"}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="bg-amber p-4 text-xs uppercase tracking-[0.15em] text-forest transition-colors hover:bg-amber-light md:text-sm md:tracking-[0.2em]">
        Check availability
      </button>
    </form>
  );
}
