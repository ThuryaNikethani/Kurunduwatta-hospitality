"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { dayLabel, rangeLabel, stayDays, type ActivityTime } from "@/lib/activity-hours";
import type { ScheduleRow } from "@/lib/activity-times";
import ActivityTimePicker, { type DayTimes } from "@/components/booking/ActivityTimePicker";
import { useAdminT } from "@/components/admin/AdminLanguage";

type Schedule = { booked: ScheduleRow[]; waiting: ScheduleRow[] };
type ExperienceInfo = { slug: string; title: string; capacity: number; indoor: boolean };

const sourceLabels: Record<ScheduleRow["source"], string> = { booking: "With the room", guest: "Guest's QR code", staff: "Cashier" };

const shiftDay = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Staff: one day's activity times, grouped by activity, and the activities waiting for a time
export default function ActivitySchedule({
  day,
  today,
  initial,
  experiences,
  stayNames,
}: {
  day: string;
  today: string;
  initial: Schedule;
  experiences: ExperienceInfo[];
  stayNames: Record<string, string>;
}) {
  const router = useRouter();
  const { t, messageT, locale, nameT } = useAdminT();
  const [schedule, setSchedule] = useState(initial);
  const [editing, setEditing] = useState<number | null>(null);
  const [picked, setPicked] = useState<ActivityTime | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    const res = await fetch(`/api/admin/activities?day=${day}`, { cache: "no-store" });
    if (res.ok) setSchedule(await res.json());
  }

  async function post(body: object) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/activities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) return router.replace("/admin/login");
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : t("Couldn't save."));
      setEditing(null);
      setPicked(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Couldn't save."));
    } finally {
      setBusy(false);
    }
  }

  const picker = (row: ScheduleRow) => (
    <div className="mt-3 border-t border-forest/10 pt-3">
      <ActivityTimePicker
        label={t("Day and time for {activity}", { activity: nameT(row.title) })}
        days={stayDays(row.checkIn > today ? row.checkIn : today, row.checkOut)}
        minutes={row.minutes}
        value={picked}
        onChange={setPicked}
        loadTimes={async (d) => {
          const res = await fetch(`/api/admin/activities?${new URLSearchParams({ id: String(row.id), day: d })}`, { cache: "no-store" });
          if (!res.ok) throw new Error();
          return (await res.json()) as DayTimes;
        }}
      />
      {error && <p role="alert" className="mt-2 text-xs text-amber-deep">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!picked || busy}
          onClick={() => post({ action: "set", id: row.id, ...picked })}
          className="bg-forest px-4 py-2 text-xs uppercase tracking-[0.15em] text-cream disabled:opacity-40"
        >
          {busy ? t("Saving…") : t("Save time")}
        </button>
        <button type="button" onClick={() => setEditing(null)} className="text-xs uppercase tracking-[0.15em] text-muted">
          {t("Cancel")}
        </button>
      </div>
    </div>
  );

  const guest = (row: ScheduleRow) => (
    <span className="text-muted">
      {row.guestName} · {stayNames[row.staySlug] ?? row.staySlug} ·{" "}
      <Link href={`/admin/pos/${encodeURIComponent(row.bookingReference)}`} className="text-leaf-deep underline">
        {row.bookingReference}
      </Link>
    </span>
  );

  const startEdit = (id: number) => {
    setEditing(id);
    setPicked(null);
    setError(null);
  };

  const button = "border border-forest/25 px-3 py-1.5 text-xs uppercase tracking-[0.12em] hover:border-forest";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/admin/activities?day=${shiftDay(day, -1)}`} className={button}>
          ← {t("Previous day")}
        </Link>
        <input
          type="date"
          value={day}
          onChange={(e) => e.target.value && router.push(`/admin/activities?day=${e.target.value}`)}
          className="border border-forest/20 bg-white px-3 py-1.5 text-sm"
          aria-label={t("Day")}
        />
        <Link href={`/admin/activities?day=${shiftDay(day, 1)}`} className={button}>
          {t("Next day")} →
        </Link>
        {day !== today && (
          <Link href="/admin/activities" className="text-xs uppercase tracking-[0.12em] text-leaf-deep underline">
            {t("Today")}
          </Link>
        )}
        <button type="button" onClick={reload} className="ml-auto text-xs uppercase tracking-[0.12em] text-muted underline">
          {t("Refresh")}
        </button>
      </div>

      <div className="border border-forest/10 bg-cream p-5">
        <h2 className="font-display text-3xl">{dayLabel(day, locale)}</h2>
        {schedule.booked.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("No activity times booked for this day.")}</p>
        ) : (
          <div className="mt-4 space-y-6">
            {experiences
              .filter((e) => schedule.booked.some((r) => r.slug === e.slug))
              .concat(
                // activities no longer timed on the website but still booked
                [...new Set(schedule.booked.map((r) => r.slug))]
                  .filter((slug) => !experiences.some((e) => e.slug === slug))
                  .map((slug) => ({ slug, title: schedule.booked.find((r) => r.slug === slug)!.title, capacity: 1, indoor: false })),
              )
              .map((e) => (
                <div key={e.slug}>
                  <h3 className="font-medium">
                    {nameT(e.title)} <span className="text-xs text-muted">({t("{count} at a time", { count: e.capacity })}{e.indoor ? ` · ${t("indoor")}` : ""})</span>
                  </h3>
                  <ul className="mt-2 divide-y divide-forest/10 border-t border-forest/10">
                    {schedule.booked
                      .filter((r) => r.slug === e.slug)
                      .map((row) => (
                        <li key={row.id} className="py-3 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span>
                              <span className="font-medium">{rangeLabel(row.time!, row.minutes)}</span>
                              {row.units > 1 && <span> × {row.units}</span>}
                              <span className="block">{guest(row)}</span>
                              <span className="block text-xs text-muted">
                                {t(sourceLabels[row.source])}
                                {row.updatedBy ? ` · ${t("time set by {name}", { name: row.updatedBy })}` : ""}
                              </span>
                            </span>
                            {editing !== row.id && (
                              <span className="flex gap-2">
                                <button type="button" className={button} onClick={() => startEdit(row.id)}>
                                  {t("Change")}
                                </button>
                                <button
                                  type="button"
                                  className={button}
                                  disabled={busy}
                                  onClick={() => confirm(t("Take the time off {activity} for {name}? They can choose a new time.", { activity: nameT(row.title), name: row.guestName })) && post({ action: "clear", id: row.id })}
                                >
                                  {t("Clear time")}
                                </button>
                              </span>
                            )}
                          </div>
                          {editing === row.id && picker(row)}
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="border border-forest/10 bg-cream p-5">
        <h2 className="font-display text-3xl">{t("Waiting for a time")}</h2>
        <p className="mt-1 text-sm text-muted">{t("Activities booked by guests staying now or arriving later who haven't chosen a time yet.")}</p>
        {schedule.waiting.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t("None.")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-forest/10 border-t border-forest/10">
            {schedule.waiting.map((row) => (
              <li key={row.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-medium">{nameT(row.title)}</span>
                    {row.units > 1 && <span> × {row.units}</span>}
                    <span className="block">{guest(row)}</span>
                    <span className="block text-xs text-muted">
                      {t(sourceLabels[row.source])} · {t("stay {from} → {to}", { from: dayLabel(row.checkIn, locale), to: dayLabel(row.checkOut, locale) })}
                    </span>
                  </span>
                  {editing !== row.id && (
                    <button type="button" className={button} onClick={() => startEdit(row.id)}>
                      {t("Set time")}
                    </button>
                  )}
                </div>
                {editing === row.id && picker(row)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
