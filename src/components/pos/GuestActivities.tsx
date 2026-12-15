"use client";

import { useEffect, useState } from "react";
import { dayLabel, rangeLabel, stayDays, toMinutes, type ActivityTime } from "@/lib/activity-hours";
import ActivityTimePicker, { type DayTimes } from "@/components/booking/ActivityTimePicker";

export type GuestActivity = { id: number; title: string; units: number; minutes: number; day: string | null; time: string | null };

// On the guest's QR page: the activities they booked (with the room or ordered here) and the
// time of each. They choose or change a time from the times still free.
export default function GuestActivities({
  token,
  initial,
  checkIn,
  checkOut,
  today,
  now,
  refreshKey,
}: {
  token: string;
  initial: GuestActivity[];
  checkIn: string;
  checkOut: string;
  today: string;
  now: string; // "HH:MM" in Sri Lanka when the page loaded
  refreshKey: number; // changes when the guest sends an order (it may hold activities)
}) {
  const [activities, setActivities] = useState(initial);
  const [editing, setEditing] = useState<number | null>(null);
  const [picked, setPicked] = useState<ActivityTime | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    async function refresh() {
      try {
        const res = await fetch(`/api/order/${token}/activities`, { cache: "no-store" });
        if (res.ok && !stop) setActivities((await res.json()).activities);
      } catch {
        // try again next time
      }
    }
    if (refreshKey) refresh();
    const timer = setInterval(refresh, 20000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [token, refreshKey]);

  if (activities.length === 0) return null;

  const days = stayDays(checkIn > today ? checkIn : today, checkOut);
  const started = (a: GuestActivity) => Boolean(a.day && a.time && (a.day < today || (a.day === today && toMinutes(a.time) <= toMinutes(now))));

  async function save(a: GuestActivity) {
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/order/${token}/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: a.id, ...picked }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't save the time.");
      setActivities(data.activities);
      setSaved(`${a.title}: ${dayLabel(picked.day)}, ${rangeLabel(picked.time, a.minutes)}`);
      setEditing(null);
      setPicked(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the time.");
    }
    setBusy(false);
  }

  const waiting = activities.filter((a) => !a.time).length;

  return (
    <section className="mt-8 border border-forest/10 bg-cream p-5">
      <h2 className="font-display text-2xl">Your activities</h2>
      <p className="mt-1 text-sm text-muted">
        {waiting ? `Choose a time for ${waiting === 1 ? "your activity" : `${waiting} activities`}. ` : ""}
        Outdoor activities run from 8 am to 5 pm; the pool table until 10 pm.
      </p>
      {saved && (
        <p role="status" className="mt-3 border-l-2 border-leaf-deep bg-leaf/15 px-3 py-2 text-sm">
          ✓ Booked: {saved}
        </p>
      )}
      <ul className="mt-3 divide-y divide-forest/10">
        {activities.map((a) => (
          <li key={a.id} className="py-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <span className="font-medium">{a.title}</span>
                {a.units > 1 && <span className="text-muted"> × {a.units}</span>}
                <span className="block text-muted">
                  {a.day && a.time ? `${dayLabel(a.day)}, ${rangeLabel(a.time, a.minutes)}` : <span className="text-amber-deep">No time chosen yet</span>}
                </span>
              </span>
              {!started(a) && editing !== a.id && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(a.id);
                    setPicked(null);
                    setError(null);
                    setSaved(null);
                  }}
                  className="border border-forest bg-forest px-4 py-2 text-xs uppercase tracking-[0.15em] text-cream"
                >
                  {a.time ? "Change time" : "Choose time"}
                </button>
              )}
            </div>
            {editing === a.id && (
              <div className="mt-3 border-t border-forest/10 pt-3">
                <ActivityTimePicker
                  label={`Day and time for ${a.title}`}
                  days={days}
                  minutes={a.minutes}
                  value={picked}
                  onChange={setPicked}
                  loadTimes={async (day) => {
                    const res = await fetch(`/api/order/${token}/activities?${new URLSearchParams({ id: String(a.id), day })}`, { cache: "no-store" });
                    if (!res.ok) throw new Error();
                    return (await res.json()) as DayTimes;
                  }}
                />
                {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={() => save(a)} disabled={!picked || busy} className="bg-amber px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-forest disabled:opacity-40">
                    {busy ? "Saving…" : "Book this time"}
                  </button>
                  <button type="button" onClick={() => setEditing(null)} className="text-xs uppercase tracking-[0.15em] text-muted">
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
