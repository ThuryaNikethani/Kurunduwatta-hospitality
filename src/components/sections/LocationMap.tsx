import { site } from "@/lib/site";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

// Location map. Shows a Mapbox static map once NEXT_PUBLIC_MAPBOX_TOKEN is set.
// Later: swap for an interactive Mapbox GL map with nearby destinations.
export default function LocationMap() {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const { lat, lng } = site.coordinates;

  if (!token) return <MediaPlaceholder label="Map — Pitigala" className="aspect-[16/9]" />;

  const src = `https://api.mapbox.com/styles/v1/mapbox/light-v11/static/pin-l+c8a96a(${lng},${lat})/${lng},${lat},11/1280x720@2x?access_token=${token}`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={`Map of ${site.location}`} className="aspect-[16/9] w-full object-cover" />;
}
