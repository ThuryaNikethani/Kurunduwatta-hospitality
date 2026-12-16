import { site } from "@/lib/site";
import { getSiteI18n } from "@/lib/i18n/site-server";

// Interactive Google Maps embed of the villa (no API key needed),
// with links to open the listing or get directions in Google Maps.
export default async function LocationMap() {
  const { t, language } = await getSiteI18n();
  const { lat, lng } = site.coordinates;
  // the map's own labels in the visitor's language
  const embed = `https://maps.google.com/maps?q=${lat},${lng}&z=15&hl=${language}&output=embed`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div>
      <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-forest/10 bg-mist">
        <iframe
          src={embed}
          title={t("Map of {name}, {place}", { name: site.name, place: t(site.location) })}
          className="h-full w-full"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm">
        <p className="text-muted">
          {t(site.location)} · {t("Plus code")} <span dir="ltr">{site.plusCode}</span>
        </p>
        <div className="flex flex-wrap gap-6 font-medium">
          <a href={site.googleReview} target="_blank" rel="noreferrer" className="text-leaf-deep hover:text-amber-deep">
            {t("Open in Google Maps")}
          </a>
          <a href={directions} target="_blank" rel="noreferrer" className="text-leaf-deep hover:text-amber-deep">
            {t("Get directions")} <span className="inline-block rtl:rotate-180">→</span>
          </a>
        </div>
      </div>
    </div>
  );
}
