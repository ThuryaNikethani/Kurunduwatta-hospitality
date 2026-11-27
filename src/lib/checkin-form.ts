// Guest check-in form fields (shared by the browser form and the server).
// They match the printed "Guest Check-In Form" used at Reception.
import type { BookingRow } from "./reservations";

export const checkInMealPlans = ["RO", "BB", "HB", "FB", "other"] as const;
export type CheckInMealPlan = (typeof checkInMealPlans)[number] | "";

export const welcomeItems = [
  { key: "facilities", label: "Villa facilities explained" },
  { key: "wifi", label: "Wi-Fi details provided" },
  { key: "dining", label: "Meal / dining arrangements explained" },
  { key: "activities", label: "Activities explained" },
  { key: "checkout", label: "Check-out time explained" },
  { key: "safety", label: "Emergency / safety information provided" },
] as const;
export type WelcomeKey = (typeof welcomeItems)[number]["key"];

// What a guest fills in on their own phone. The rest (booking, dates, meal plan, the
// information given, staff signature) is for Reception.
export const guestFields = ["guestName", "contactNumber", "email", "adults", "children", "total", "specialRequests", "dietary", "guestSignature"] as const;
export type GuestField = (typeof guestFields)[number];

export type CheckInForm = {
  arrivalDate: string;
  guestName: string;
  bookingName: string;
  bookingReference: string;
  contactNumber: string;
  email: string;
  adults: string;
  children: string;
  total: string;
  checkInDate: string;
  checkInTime: string;
  checkOutDate: string;
  checkOutTime: string;
  mealPlan: CheckInMealPlan;
  mealPlanOther: string;
  specialRequests: string;
  dietary: string;
  welcome: Record<WelcomeKey, boolean>;
  guestSignature: string; // PNG data URL, or "" (signed on paper)
  staffSignature: string;
};

export const noWelcome = () => Object.fromEntries(welcomeItems.map((w) => [w.key, false])) as Record<WelcomeKey, boolean>;

export function emptyCheckIn(): CheckInForm {
  return {
    arrivalDate: "",
    guestName: "",
    bookingName: "",
    bookingReference: "",
    contactNumber: "",
    email: "",
    adults: "",
    children: "",
    total: "",
    checkInDate: "",
    checkInTime: "",
    checkOutDate: "",
    checkOutTime: "",
    mealPlan: "",
    mealPlanOther: "",
    specialRequests: "",
    dietary: "",
    welcome: noWelcome(),
    guestSignature: "",
    staffSignature: "",
  };
}

// A new form filled from a booking: guest, dates, party size and meal plan.
export function checkInFromBooking(b: BookingRow, today: string, now: string): CheckInForm {
  return {
    ...emptyCheckIn(),
    arrivalDate: today,
    guestName: b.guestName,
    bookingName: b.guestName,
    bookingReference: b.reference,
    contactNumber: b.guestPhone,
    email: b.guestEmail,
    adults: String(b.adults),
    children: String(b.children),
    total: String(b.adults + b.children),
    checkInDate: b.checkIn,
    checkInTime: now,
    checkOutDate: b.checkOut,
    mealPlan: b.mealPlan,
    specialRequests: b.requests,
  };
}

