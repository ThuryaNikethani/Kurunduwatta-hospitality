"use client";

import { useEffect, useState } from "react";
import type { CheckoutAction } from "@/lib/payments/types";
import { trackEvent } from "@/lib/analytics";
import { useT } from "@/components/i18n/I18nContext";

// Starts paying the 50% advance: asks the server for the gateway checkout,
// then redirects (or form-POSTs) the guest to the payment gateway.
export default function PayButton({ token, amountCents, label }: { token: string; amountCents: number; label?: string }) {
  const { t, messageT } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amount = `USD ${(amountCents / 100).toFixed(2)}`;

  // Coming back from the gateway with the Back button can show this page from the browser's
  // cache, still saying "Opening secure payment…"; make the button usable again.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      trackEvent("payment_start", { value: amountCents / 100, currency: "USD" });

      const action = data.action as CheckoutAction;
      if (action.type === "redirect") {
        window.location.assign(action.url);
      } else {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = action.action;
        for (const [name, value] of Object.entries(action.fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          input.value = value;
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? messageT(err.message) : t("Couldn't start the payment. Please try again."));
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="w-full rounded-full bg-amber px-8 py-4 text-[0.95rem] font-medium text-forest transition-colors hover:bg-amber-light disabled:opacity-50 sm:w-auto"
      >
        {busy ? t("Opening secure payment…") : (label ?? t("Pay {amount} now", { amount }))}
      </button>
      {error && (
        <p role="alert" className="mt-4 border-s-2 border-amber-deep bg-amber/10 px-4 py-3 text-start text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
