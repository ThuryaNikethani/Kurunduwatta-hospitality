import { site } from "@/lib/site";

// Interactive Google Maps embed of the villa (no API key needed),
// with links to open the listing or get directions in Google Maps.
export default function LocationMap() {
  const { lat, lng } = site.coordinates;
  const embed = `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div>
      <div className="aspect-[16/9] w-full overflow-hidden border border-forest/10 bg-mist">
        <iframe
          src={embed}
          title={`Map of ${site.name}, ${site.location}`}
          className="h-full w-full"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm">
        <p className="text-muted">
          {site.location} · Plus code {site.plusCode}
        </p>
        <div className="flex flex-wrap gap-6 uppercase tracking-[0.15em]">
          <a href={site.googleReview} target="_blank" rel="noreferrer" className="text-leaf-deep hover:text-amber-deep">
            Open in Google Maps
          </a>
          <a href={directions} target="_blank" rel="noreferrer" className="text-leaf-deep hover:text-amber-deep">
            Get directions →
          </a>
        </div>
      </div>
    </div>
  );
}
