"use client";

import { useEffect, useState } from "react";
import { dayLabel, rangeLabel, toMinutes, type ActivityTime } from "@/lib/activity-hours";
import { useAdminT } from "@/components/admin/AdminLanguage";

// The free and the already booked start times on a day (see availableTimes on the server)
export type DayTimes = { times: string[]; booked: string[] };

// Choose a day, then one of the free start times that day. Times already booked show as
// "Booked" and can't be chosen. loadTimes asks the server. Used in the booking form, the
// walk-in form, on the guest's QR page and by staff. On staff screens it follows the staff
// language; elsewhere (no admin language) it is English.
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
  loadTimes: (day: string) => Promise<DayTimes>;
  label: string;
}) {
  const { t, locale } = useAdminT();
  const [day, setDay] = useState<string | null>(value?.day ?? null);
  const [times, setTimes] = useState<DayTimes | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!day) return;
    let stop = false;
    setTimes(null);
    setError(null);
    loadTimes(day)
      .then((loaded) => !stop && setTimes(loaded))
      .catch(() => !stop && setError(t("Couldn't load the times. Please try again.")));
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
        <p className="text-xs uppercase tracking-[0.15em] text-muted">{t("Day")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {days.map((d) => (
            <button key={d} type="button" className={chip(day === d)} aria-pressed={day === d} onClick={() => setDay(d)}>
              {dayLabel(d, locale)}
            </button>
          ))}
        </div>
      </div>
      {day && (
        <div>
          <p className="text-xs uppercase tracking-[0.15em] text-muted">{t("Time")}</p>
          {error ? (
            <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>
          ) : times === null ? (
            <p className="mt-2 text-xs text-muted">{t("Loading free times…")}</p>
          ) : times.times.length === 0 && times.booked.length === 0 ? (
            <p className="mt-2 text-xs text-amber-deep">{t("No times left that day. Please choose another day.")}</p>
          ) : (
            <>
              {times.times.length === 0 && <p className="mt-2 text-xs text-amber-deep">{t("Every time is booked that day. Please choose another day.")}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {[...times.times, ...times.booked]
                  .sort((a, b) => toMinutes(a) - toMinutes(b))
                  .map((time) => {
                    if (times.booked.includes(time)) {
                      return (
                        <span
                          key={time}
                          className="cursor-not-allowed border border-forest/10 bg-forest/5 px-3 py-2 text-xs text-muted"
                          aria-label={`${rangeLabel(time, minutes)}, ${t("booked")}`}
                        >
                          {rangeLabel(time, minutes)} · {t("Booked")}
                        </span>
                      );
                    }
                    const active = value?.day === day && value.time === time;
                    return (
                      <button key={time} type="button" className={chip(active)} aria-pressed={active} onClick={() => onChange(active ? null : { day, time })}>
                        {rangeLabel(time, minutes)}
                      </button>
                    );
                  })}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
