import { mealPlans, type Experience, type Extra, type MealPlan, type Stay } from "@/lib/types";
import { MAX_UNITS, experiencePriceLabel, extraPriceLabel, formatPrice, mealPlanDetails, mealPlanLabels, ratesFor } from "@/lib/pricing";
import { capacityOf, isTimed, stayDays, type ActivityTime } from "@/lib/activity-hours";
import { optionIndex, withOption } from "@/lib/experience-options";
import { StepActions } from "./fields";
import ActivityTimePicker, { type DayTimes } from "./ActivityTimePicker";
import { useT } from "@/components/i18n/I18nContext";

async function loadTimes(slug: string, day: string, units: number, minutes: number): Promise<DayTimes> {
  const res = await fetch(`/api/activity-times?${new URLSearchParams({ slug, day, units: String(units), minutes: String(minutes) })}`, { cache: "no-store" });
  if (!res.ok) throw new Error();
  return (await res.json()) as DayTimes;
}

// Step 3 - meal plan, then optional extras and experiences.
export default function StepExtras({
  stay,
  mealPlan,
  onMealPlan,
  extras,
  experiences,
  extraIds,
  experienceSlugs,
  experienceUnits,
  experienceOptions,
  experienceTimes,
  checkIn,
  checkOut,
  guests,
  onToggleExtra,
  onToggleExperience,
  onUnits,
  onOption,
  onTime,
  onBack,
  onSubmit,
}: {
  stay: Stay | null;
  mealPlan: MealPlan;
  onMealPlan: (plan: MealPlan) => void;
  extras: Extra[];
  experiences: Experience[];
  extraIds: string[];
  experienceSlugs: string[];
  experienceUnits: Record<string, number>;
  experienceOptions: Record<string, number>;
  experienceTimes: Record<string, ActivityTime>;
  checkIn: string;
  checkOut: string;
  guests: number;
  onToggleExtra: (id: string) => void;
  onToggleExperience: (slug: string) => void;
  onUnits: (slug: string, units: number) => void;
  onOption: (slug: string, option: number) => void;
  onTime: (slug: string, time: ActivityTime | null) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const { t } = useT();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="font-display text-4xl md:text-5xl">{t("Make it special")}</h2>
      <p className="mt-3 text-muted">{t("Choose your meal plan, then add extras now or arrange them with us later.")}</p>

      <h3 className="mt-10 font-display text-3xl">{t("Meal plan")}</h3>
      <div className="mt-6 grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label={t("Meal plan")}>
        {mealPlans.map((plan) => (
          <label
            key={plan}
            className={`flex cursor-pointer gap-4 border p-5 transition-colors ${
              mealPlan === plan ? "border-leaf-deep bg-leaf/10" : "border-forest/15 hover:border-forest/40"
            }`}
          >
            <input
              type="radio"
              name="mealPlan"
              value={plan}
              checked={mealPlan === plan}
              onChange={() => onMealPlan(plan)}
              className="mt-1 h-4 w-4 shrink-0 accent-[#5f7d14]"
            />
            <span>
              <span className="block font-medium">
                {t(mealPlanLabels[plan])} <span className="text-muted">({plan})</span>
              </span>
              <span className="mt-1 block text-sm text-muted">{t(mealPlanDetails[plan])}</span>
              {stay?.rates && <span className="mt-2 block text-sm text-amber-deep">{formatPrice(ratesFor(stay, guests)[plan])} {t("per night")}</span>}
            </span>
          </label>
        ))}
      </div>

      <h3 className="mt-12 font-display text-3xl">{t("Extras")}</h3>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {extras.map((extra) => (
          <Option
            key={extra.id}
            checked={extraIds.includes(extra.id)}
            onChange={() => onToggleExtra(extra.id)}
            title={extra.name}
            description={extra.description}
            price={extraPriceLabel(extra, mealPlan, t)}
          />
        ))}
      </div>

      <h3 className="mt-12 font-display text-3xl">{t("Experiences")}</h3>
      <p className="mt-2 text-sm text-muted">
        {t(
          guests === 1
            ? "Priced for {guests} guest, or per kayak, boat ride or bike. Choose a day and time now, or later from the QR code you get at check-in."
            : "Priced for {guests} guests, or per kayak, boat ride or bike. Choose a day and time now, or later from the QR code you get at check-in.",
          { guests },
        )}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {experiences.map((experience) => {
          const checked = experienceSlugs.includes(experience.slug);
          const units = experienceUnits[experience.slug] ?? 1;
          const timed = isTimed(experience);
          const chosenTime = experienceTimes[experience.slug] ?? null;
          const option = optionIndex(experience, experienceOptions[experience.slug]);
          const minutes = withOption(experience, option).slotMinutes ?? 0;
          return (
            <Option
              key={experience.slug}
              checked={checked}
              onChange={() => onToggleExperience(experience.slug)}
              title={experience.title}
              description={`${experience.duration} · ${experience.summary}`}
              price={experiencePriceLabel(experience, mealPlan, t)}
            >
              {experience.options && checked && (
                // a span, not a label: the whole card is already the activity's checkbox label
                <span className="mt-3 flex flex-wrap items-center gap-3 text-sm" onClick={(e) => e.preventDefault()}>
                  <span className="text-muted">{t("Choose")}</span>
                  <select
                    value={option}
                    onChange={(e) => onOption(experience.slug, Number(e.target.value))}
                    aria-label={t("Option for {activity}", { activity: experience.title })}
                    className="border border-forest/20 bg-white px-2 py-1"
                  >
                    {experience.options.map((o, i) => (
                      <option key={i} value={i}>
                        {o.label} · {formatPrice(o.price)}
                      </option>
                    ))}
                  </select>
                </span>
              )}
              {experience.perUnit && checked && (
                <span className="mt-3 flex items-center gap-3 text-sm" onClick={(e) => e.preventDefault()}>
                  <span className="text-muted">{t(`How many ${experience.perUnit}s?`)}</span>
                  <Stepper
                    value={units}
                    max={timed ? capacityOf(experience) : undefined}
                    label={t(`Number of ${experience.perUnit}s`)}
                    onChange={(n) => onUnits(experience.slug, n)}
                  />
                </span>
              )}
              {timed && checked && (
                <span className="mt-4 block border-t border-forest/10 pt-4" onClick={(e) => e.preventDefault()}>
                  <ActivityTimePicker
                    // a new number of kayaks / bikes needs a fresh list of free times
                    key={`${experience.slug}-${units}-${option}`}
                    label={t("Day and time for {activity}", { activity: experience.title })}
                    days={stayDays(checkIn, checkOut)}
                    minutes={minutes}
                    value={chosenTime}
                    onChange={(t) => onTime(experience.slug, t)}
                    loadTimes={(day) => loadTimes(experience.slug, day, experience.perUnit ? units : 1, minutes)}
                  />
                  <span className="mt-2 block text-xs text-muted">
                    {t(chosenTime ? "Tap the time again to choose later instead." : "No time chosen: you can choose it later from your QR code.")}
                  </span>
                </span>
              )}
            </Option>
          );
        })}
      </div>

      <StepActions onBack={onBack} nextLabel={t("Continue")} />
    </form>
  );
}

export function Stepper({ value, label, onChange, max = MAX_UNITS }: { value: number; label: string; onChange: (n: number) => void; max?: number }) {
  const { t } = useT();
  const button = "h-8 w-8 border border-forest/20 hover:border-forest/50 disabled:opacity-30";
  return (
    <span className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className={button} disabled={value <= 1} onClick={() => onChange(value - 1)} aria-label={t("Fewer")}>
        −
      </button>
      <span className="w-6 text-center" aria-live="polite">{value}</span>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={t("More")}>
        +
      </button>
    </span>
  );
}

export function Option({
  checked,
  onChange,
  title,
  description,
  price,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  title: string;
  description: string;
  price: string;
  children?: React.ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer gap-4 border p-5 transition-colors ${
        checked ? "border-leaf-deep bg-leaf/10" : "border-forest/15 hover:border-forest/40"
      }`}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="mt-1 h-4 w-4 shrink-0 accent-[#5f7d14]" />
      <span>
        <span className="block font-medium">{title}</span>
        <span className="mt-1 block text-sm text-muted">{description}</span>
        <span className="mt-2 block text-sm text-amber-deep">{price}</span>
        {children}
      </span>
    </label>
  );
}
