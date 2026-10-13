"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OPEN_SETTINGS_EVENT, analyticsId, openCookieSettings, readConsent, saveConsent, type Consent } from "@/lib/consent";

// Asks before using analytics cookies. Shown only when analytics is set up
// (NEXT_PUBLIC_GA_ID) and the visitor hasn't chosen yet.
export default function CookieNotice() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!analyticsId) return;
    setOpen(readConsent() === null);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
  }, []);

  if (!analyticsId || !open || pathname.startsWith("/admin")) return null;

  const choose = (value: Consent) => {
    saveConsent(value);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="theme-dark fixed inset-x-4 bottom-4 z-50 bg-forest p-6 text-cream shadow-xl shadow-black/30 md:right-auto md:bottom-8 md:left-8 md:max-w-md"
    >
      <p className="font-display text-2xl">Cookies</p>
      <p className="mt-2 text-sm text-cream/70">
        With your permission we use analytics cookies to see how visitors use our website, so we can improve it. We never use
        advertising cookies.{" "}
        <Link href="/privacy" className="underline hover:text-leaf">Privacy policy</Link>
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => choose("granted")}
          className="bg-amber px-6 py-3 text-xs uppercase tracking-[0.2em] text-forest transition-colors hover:bg-amber-light"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => choose("denied")}
          className="border border-cream/30 px-6 py-3 text-xs uppercase tracking-[0.2em] transition-colors hover:border-cream"
        >
          Decline
        </button>
      </div>
    </div>
  );
}

// "Cookie settings" link that reopens the notice (only when analytics is set up).
export function CookieSettingsLink({ className = "" }: { className?: string }) {
  if (!analyticsId) return null;
  return (
    <button type="button" onClick={openCookieSettings} className={className}>
      Cookie settings
    </button>
  );
}
