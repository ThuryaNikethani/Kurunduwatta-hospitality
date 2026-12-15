"use client";

import { useEffect, useState } from "react";
import { dayLabel, rangeLabel, type ActivityTime } from "@/lib/activity-hours";

// Choose a day, then one of the free start times that day. loadTimes asks the server which
// times are still free. Used in the booking form, on the guest's QR page and by staff.
export default function ActivityTimePicker({
  days,
  minutes,
  value,
  onChange,
  loadTimes,
  label,
}: {
  days: string[];
  minutes: number;
  value: ActivityTime | null;
  onChange: (t: ActivityTime | null) => void;
  loadTimes: (day: string) => Promise<string[]>;
  label: string;
}) {
  const [day, setDay] = useState<string | null>(value?.day ?? null);
  const [times, setTimes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!day) return;
    let stop = false;
    setTimes(null);
    setError(null);
    loadTimes(day)
      .then((t) => !stop && setTimes(t))
      .catch(() => !stop && setError("Couldn't load the times. Please try again."));
    return () => {
      stop = true;
    };
    // loadTimes changes on every render of the parent; the day is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  const chip = (active: boolean) =>
    `border px-3 py-2 text-xs transition-colors ${active ? "border-leaf-deep bg-leaf-deep text-cream" : "border-forest/20 bg-white hover:border-forest/50"}`;

  return (
    <div className="space-y-3" role="group" aria-label={label}>
      <div>
        <p className="text-xs uppercase tracking-[0.15em] text-muted">Day</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {days.map((d) => (
            <button key={d} type="button" className={chip(day === d)} aria-pressed={day === d} onClick={() => setDay(d)}>
              {dayLabel(d)}
            </button>
          ))}
        </div>
      </div>
      {day && (
        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">Time</p>
          {error ? (
            <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>
          ) : times === null ? (
            <p className="mt-2 text-xs text-muted">Loading free times…</p>
          ) : times.length === 0 ? (
            <p className="mt-2 text-xs text-amber-deep">No free times left that day. Please choose another day.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {times.map((t) => {
                const active = value?.day === day && value.time === t;
                return (
                  <button key={t} type="button" className={chip(active)} aria-pressed={active} onClick={() => onChange(active ? null : { day, time: t })}>
                    {rangeLabel(t, minutes)}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
