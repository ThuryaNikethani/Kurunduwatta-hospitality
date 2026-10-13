"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { CONSENT_EVENT, analyticsId, readConsent, type Consent } from "@/lib/consent";

// Google Analytics 4 - only loads when NEXT_PUBLIC_GA_ID is set AND the visitor
// has accepted analytics cookies in the cookie notice.
export default function Analytics() {
  const [consent, setConsent] = useState<Consent | null>(null);

  useEffect(() => {
    setConsent(readConsent());
    const onChange = (e: Event) => setConsent((e as CustomEvent<Consent>).detail);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  // Withdrawing consent stops tracking straight away (cookies are removed by the browser on expiry).
  useEffect(() => {
    if (analyticsId && consent === "denied") {
      (window as unknown as Record<string, boolean>)[`ga-disable-${analyticsId}`] = true;
    }
  }, [consent]);

  if (!analyticsId || consent !== "granted") return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${analyticsId}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`window['ga-disable-${analyticsId}']=false;window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${analyticsId}',{anonymize_ip:true});`}
      </Script>
    </>
  );
}
