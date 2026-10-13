// Cookie consent for analytics (safe to import in the browser).
// The visitor's choice is kept in this browser only.

export type Consent = "granted" | "denied";

const KEY = "kv-cookie-consent";
export const CONSENT_EVENT = "kv-consent-change";
export const OPEN_SETTINGS_EVENT = "kv-open-cookie-settings";

export const analyticsId = process.env.NEXT_PUBLIC_GA_ID ?? "";

export function readConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function saveConsent(value: Consent) {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // storage blocked: the choice lasts for this page view only
  }
  window.dispatchEvent(new CustomEvent<Consent>(CONSENT_EVENT, { detail: value }));
}

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
