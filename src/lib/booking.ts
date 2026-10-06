// Booking engine integration.
// Replace with calls to the chosen booking API (e.g. channel manager / PMS).

export type AvailabilityRequest = {
  checkIn: string;
  checkOut: string;
  guests: number;
};

export type AvailabilityResult = {
  staySlug: string;
  available: boolean;
  price: number | null;
};

export async function checkAvailability(
  request: AvailabilityRequest,
): Promise<AvailabilityResult[]> {
  void request;
  // Not connected yet - BOOKING_API_URL / BOOKING_API_KEY
  return [];
}
