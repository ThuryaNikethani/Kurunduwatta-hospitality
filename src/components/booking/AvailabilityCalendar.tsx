"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { todayIso } from "@/lib/booking";
import { addDays, formatDate } from "./format";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;
const addMonths = (iso: string, n: number) => {
  const d = new Date(`${monthStart(iso)}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};
const monthLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// Days of a month grid (Monday first), padded with nulls.
function monthDays(first: string): (string | null)[] {
  const start = new Date(`${first}T00:00:00Z`);
  const lead = (start.getUTCDay() + 6) % 7;
  const days: (string | null)[] = Array.from({ length: lead }, () => null);
  const d = new Date(start);
  while (d.getUTCMonth() === start.getUTCMonth()) {
    days.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return days;
}

// Guest-facing availability calendar for one stay option.
export default function AvailabilityCalendar({ staySlug, stayName }: { staySlug: string; stayName: string }) {
  const today = useMemo(() => todayIso(), []);
  const [first, setFirst] = useState(() => monthStart(today));
  const [booked, setBooked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Load booked nights for the two visible months
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/availability/calendar?stay=${staySlug}&from=${first}&to=${addMonths(first, 2)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setBooked((prev) => new Set([...prev, ...(data.unavailable ?? [])]));
      })
      .catch(() => !cancelled && setMessage("Couldn't load availability. Please try again or contact us."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [staySlug, first]);

  const rangeFree = (from: string, to: string) => {
    for (let night = from; night < to; night = addDays(night, 1)) if (booked.has(night)) return false;
    return true;
  };

  function pick(day: string) {
    setMessage(null);
    if (!checkIn || checkOut || day <= checkIn) {
      if (booked.has(day)) return setMessage("That night is already booked. Please choose another check-in date.");
      setCheckIn(day);
      setCheckOut(null);
      return;
    }
    if (!rangeFree(checkIn, day)) {
      setMessage("Some nights in that range are already booked. Please choose different dates.");
      return;
    }
    setCheckOut(day);
  }

  const nights = checkIn && checkOut ? Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000) : 0;
  const canGoBack = first > monthStart(today);

  return (
    <div className="border border-forest/10 bg-cream p-5 md:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setFirst(addMonths(first, -1))}
          disabled={!canGoBack}
          className="h-10 w-10 border border-forest/20 text-lg transition-colors hover:border-forest/50 disabled:opacity-30"
          aria-label="Previous month"
        >
          ‹
        </button>
        <p className="text-sm text-muted" aria-live="polite">
          {loading ? "Checking availability…" : "Select your check-in and check-out dates"}
        </p>
        <button
          type="button"
          onClick={() => setFirst(addMonths(first, 1))}
          className="h-10 w-10 border border-forest/20 text-lg transition-colors hover:border-forest/50"
          aria-label="Next month"
        >
          ›
        </button>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {[first, addMonths(first, 1)].map((month, m) => (
          <div key={month} className={m === 1 ? "hidden md:block" : ""}>
            <p className="mb-3 text-center font-display text-2xl">{monthLabel(month)}</p>
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
              {WEEKDAYS.map((d) => (
                <span key={d} className="py-1">{d}</span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {monthDays(month).map((day, i) => {
                if (!day) return <span key={`pad-${i}`} />;
                const past = day < today;
                const isBooked = booked.has(day);
                const selected = day === checkIn || day === checkOut;
                const inRange = checkIn && checkOut && day > checkIn && day < checkOut;
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={past}
                    onClick={() => pick(day)}
                    aria-pressed={selected}
                    aria-label={`${formatDate(day)}${isBooked ? ", booked" : ""}`}
                    className={`aspect-square text-sm transition-colors ${
                      selected
                        ? "bg-forest text-cream"
                        : inRange
                          ? "bg-leaf/40 text-forest"
                          : isBooked
                            ? "bg-mist text-muted/60 line-through"
                            : past
                              ? "text-muted/30"
                              : "hover:bg-leaf/30"
                    }`}
                  >
                    {Number(day.slice(8))}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-5 text-xs text-muted">
        <span className="flex items-center gap-2"><span className="h-3 w-3 border border-forest/20" /> Available</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 bg-mist" /> Booked</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 bg-forest" /> Your dates</span>
      </div>

      {message && (
        <p role="alert" className="mt-5 border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-sm">{message}</p>
      )}

      {checkIn && checkOut && (
        <div className="mt-6 flex flex-col gap-4 border-t border-forest/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            <span className="font-medium">{formatDate(checkIn)} → {formatDate(checkOut)}</span>
            <span className="text-muted"> · {nights} night{nights === 1 ? "" : "s"} available</span>
          </p>
          <Link
            href={`/booking?stay=${staySlug}&checkIn=${checkIn}&checkOut=${checkOut}`}
            className="rounded-full bg-amber px-6 py-3 text-center text-[0.95rem] font-medium text-forest transition-colors hover:bg-amber-light"
            aria-label={`Book ${stayName} for these dates`}
          >
            Book these dates
          </Link>
        </div>
      )}
    </div>
  );
}
