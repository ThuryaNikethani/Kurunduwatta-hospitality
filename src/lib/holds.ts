// Which bookings hold their room (and their activity times): confirmed bookings, bookings with
// a paid advance, and new requests for HOLD_HOURS while the team reviews them. Cancelled never.
export const HOLD_HOURS = 48;

// SQL condition on the bookings table
export const ACTIVE = `status <> 'cancelled' AND (status = 'confirmed' OR payment_status = 'paid' OR created_at > now() - interval '${HOLD_HOURS} hours')`;
