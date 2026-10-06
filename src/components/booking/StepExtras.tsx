import type { Experience, Extra } from "@/lib/types";
import { formatPrice } from "@/lib/pricing";
import { StepActions } from "./fields";

// Step 3 - optional extras and experiences.
export default function StepExtras({
  extras,
  experiences,
  extraIds,
  experienceSlugs,
  guests,
  onToggleExtra,
  onToggleExperience,
  onBack,
  onSubmit,
}: {
  extras: Extra[];
  experiences: Experience[];
  extraIds: string[];
  experienceSlugs: string[];
  guests: number;
  onToggleExtra: (id: string) => void;
  onToggleExperience: (slug: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <h2 className="font-display text-4xl md:text-5xl">Make it special</h2>
      <p className="mt-3 text-muted">Optional — add extras now or arrange them with us later.</p>

      <h3 className="mt-10 font-display text-3xl">Extras</h3>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {extras.map((extra) => (
          <Option
            key={extra.id}
            checked={extraIds.includes(extra.id)}
            onChange={() => onToggleExtra(extra.id)}
            title={extra.name}
            description={extra.description}
            price={`${formatPrice(extra.price)} ${extra.unit === "person-night" ? "per person / night" : "per stay"}`}
          />
        ))}
      </div>

      <h3 className="mt-12 font-display text-3xl">Experiences</h3>
      <p className="mt-2 text-sm text-muted">Priced for {guests} guest{guests === 1 ? "" : "s"}. We'll confirm the day and time with you.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {experiences.map((experience) => (
          <Option
            key={experience.slug}
            checked={experienceSlugs.includes(experience.slug)}
            onChange={() => onToggleExperience(experience.slug)}
            title={experience.title}
            description={`${experience.duration} · ${experience.summary}`}
            price={`${formatPrice(experience.priceFrom)} per person`}
          />
        ))}
      </div>

      <StepActions onBack={onBack} nextLabel="Continue" />
    </form>
  );
}

function Option({
  checked,
  onChange,
  title,
  description,
  price,
}: {
  checked: boolean;
  onChange: () => void;
  title: string;
  description: string;
  price: string;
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
      </span>
    </label>
  );
}
