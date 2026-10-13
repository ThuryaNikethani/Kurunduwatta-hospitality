// Room inventory: which physical rooms each bookable option uses.
// Used to work out availability (safe to import in the browser).
//
// - Kurunduwatta Villa has 4 rooms. Booking the Full Villa uses all of them;
//   booking a single room blocks the Full Villa for those nights.
// - The 4 garden cottages are two pools: Cottages 01 & 02 and Cottages 03 & 04.
//   Each cottage can be booked as a double, triple or family room.

export type Resource = { id: string; label: string; units: number };

export const resources: Resource[] = [
  { id: "villa-single", label: "Villa: Single Room", units: 1 },
  { id: "villa-double", label: "Villa: Double Room", units: 1 },
  { id: "villa-suite", label: "Villa: Double Suite Room", units: 1 },
  { id: "villa-room-4", label: "Villa: 4th room (to confirm)", units: 1 }, // only sold as part of the Full Villa
  { id: "cottages-01-02", label: "Cottages 01 & 02", units: 2 },
  { id: "cottages-03-04", label: "Cottages 03 & 04", units: 2 },
];

// Resources (1 unit each) used by each stay option.
export const stayResources: Record<string, string[]> = {
  "full-villa": ["villa-single", "villa-double", "villa-suite", "villa-room-4"],
  "villa-single-room": ["villa-single"],
  "villa-double-room": ["villa-double"],
  "villa-double-suite": ["villa-suite"],
  "cottage-01-02-double": ["cottages-01-02"],
  "cottage-01-02-triple": ["cottages-01-02"],
  "cottage-01-02-family": ["cottages-01-02"],
  "cottage-03-04-double": ["cottages-03-04"],
  "cottage-03-04-triple": ["cottages-03-04"],
  "cottage-03-04-family": ["cottages-03-04"],
};

export type BookedStay = { staySlug: string; checkIn: string; checkOut: string };

// Every night (YYYY-MM-DD) from checkIn up to, not including, checkOut.
export function nightsBetween(checkIn: string, checkOut: string): string[] {
  const nights: string[] = [];
  const day = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  while (day < end) {
    nights.push(day.toISOString().slice(0, 10));
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return nights;
}

// Units used per resource per night, from the existing bookings.
export function usageByNight(bookings: BookedStay[]): Map<string, Map<string, number>> {
  const usage = new Map<string, Map<string, number>>();
  for (const booking of bookings) {
    for (const night of nightsBetween(booking.checkIn, booking.checkOut)) {
      const perResource = usage.get(night) ?? new Map<string, number>();
      for (const resource of stayResources[booking.staySlug] ?? []) {
        perResource.set(resource, (perResource.get(resource) ?? 0) + 1);
      }
      usage.set(night, perResource);
    }
  }
  return usage;
}

// True when every resource the stay needs still has a free unit that night.
export function isNightFree(staySlug: string, night: string, usage: Map<string, Map<string, number>>) {
  const used = usage.get(night);
  return (stayResources[staySlug] ?? []).every((id) => {
    const capacity = resources.find((r) => r.id === id)?.units ?? 0;
    return (used?.get(id) ?? 0) < capacity;
  });
}
