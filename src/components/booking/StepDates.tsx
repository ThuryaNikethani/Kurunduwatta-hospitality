import type { SearchInput } from "@/lib/booking";
import { MAX_NIGHTS } from "@/lib/pricing";
import { addDays } from "./format";
import { Counter, ErrorMessage, Field, StepActions, inputClass } from "./fields";

// Step 1 - dates and number of guests.
export default function StepDates({
  search,
  today,
  error,
  busy,
  onChange,
  onSubmit,
}: {
  search: SearchInput;
  today: string;
  error: string | null;
  busy: boolean;
  onChange: (search: SearchInput) => void;
  onSubmit: () => void;
}) {
  function setCheckIn(checkIn: string) {
    // Keep check-out after check-in
    const checkOut = search.checkOut && search.checkOut > checkIn ? search.checkOut : addDays(checkIn, 2);
    onChange({ ...search, checkIn, checkOut });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="font-display text-4xl md:text-5xl">When would you like to stay?</h2>
      <p className="mt-3 text-muted">Check-in from 2:00 PM · Check-out at 12:00 PM (noon)</p>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <Field label="Check-in">
          <input type="date" required min={today} value={search.checkIn} onChange={(e) => setCheckIn(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Check-out">
          <input
            type="date"
            required
            min={search.checkIn ? addDays(search.checkIn, 1) : addDays(today, 1)}
            max={search.checkIn ? addDays(search.checkIn, MAX_NIGHTS) : undefined}
            value={search.checkOut}
            onChange={(e) => onChange({ ...search, checkOut: e.target.value })}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="mt-10">
        <Counter label="Adults" hint="Ages 13 and over" value={search.adults} min={1} max={8} onChange={(adults) => onChange({ ...search, adults })} />
        <Counter label="Children" hint="Ages 0 to 12" value={search.children} min={0} max={6} onChange={(children) => onChange({ ...search, children })} />
      </div>

      <ErrorMessage message={error} />
      <StepActions nextLabel="Check availability" busy={busy} />
    </form>
  );
}
