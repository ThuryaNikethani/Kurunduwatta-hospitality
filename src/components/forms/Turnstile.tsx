"use client";

import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
type TurnstileWindow = Window & { turnstile?: TurnstileApi };

const SCRIPT_ID = "cf-turnstile";
const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

function loadScript(): Promise<void> {
  return new Promise((resolve) => {
    if ((window as TurnstileWindow).turnstile) return resolve();
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", () => resolve(), { once: true });
  });
}

// Cloudflare Turnstile spam check. Renders nothing until
// NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
export default function Turnstile({ onToken, resetKey = 0 }: { onToken: (token: string) => void; resetKey?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  useEffect(() => {
    callback.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!siteKey || !box.current) return;
    let id: string | null = null;
    let cancelled = false;
    loadScript().then(() => {
      const api = (window as TurnstileWindow).turnstile;
      if (cancelled || !api || !box.current) return;
      id = api.render(box.current, {
        sitekey: siteKey,
        theme: "light",
        callback: (token: string) => callback.current(token),
        "expired-callback": () => callback.current(""),
        "error-callback": () => callback.current(""),
      });
    });
    return () => {
      cancelled = true;
      if (id) (window as TurnstileWindow).turnstile?.remove(id);
    };
  }, [resetKey]);

  if (!siteKey) return null;
  return <div ref={box} className="mt-8 min-h-16" />;
}
