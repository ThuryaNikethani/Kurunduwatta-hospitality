"use client";

import { useRouter } from "next/navigation";
import { trackEvent } from "@/lib/analytics";
import { useSiteT } from "@/components/i18n/SiteLanguage";

// Quick availability search - sends guests to /booking with their dates.
// `compact` is the slimmer copy that sticks under the header while scrolling.
export default function BookingBar({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { t } = useSiteT();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const params = new URLSearchParams(data as unknown as Record<string, string>);
    trackEvent("booking_search", Object.fromEntries(params));
    router.push(`/booking?${params.toString()}`);
  }

  const field = `flex min-w-0 flex-col gap-1 px-5 ${compact ? "py-2" : "py-4"}`;
  const label = "text-[11px] font-medium uppercase tracking-[0.12em] text-muted";
  const input = "w-full min-w-0 bg-transparent text-[0.95rem] font-medium text-forest outline-none";

  // Light bar: fields with thin dividers, the search button filling the right end
  return (
    <form
      onSubmit={onSubmit}
      className="grid grid-cols-[1fr_1fr_1fr_auto] items-stretch overflow-hidden rounded-xl bg-cream text-start shadow-2xl shadow-black/25"
    >
      <label className={field}>
        <span className={label}>{t("Check in")}</span>
        <input type="date" name="checkIn" required className={input} />
      </label>
      <label className={`${field} border-s border-forest/10`}>
        <span className={label}>{t("Check out")}</span>
        <input type="date" name="checkOut" required className={input} />
      </label>
      <label className={`${field} border-s border-forest/10`}>
        <span className={label}>{t("Guests")}</span>
        <select name="guests" defaultValue="2" className={input}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>{n === 1 ? t("{n} guest", { n }) : t("{n} guests", { n })}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="bg-amber px-6 text-[0.95rem] font-medium text-forest transition-colors hover:bg-amber-light lg:px-10">
        {t("Check availability")}
      </button>
    </form>
  );
}
