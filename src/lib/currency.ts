// Showing report amounts in Sri Lankan rupees (server only). Prices are kept in USD; a
// report can be shown and printed in LKR at the day's exchange rate, or at a rate staff type
// in (e.g. their bank's rate).

export type Currency = "USD" | "LKR";
export type LiveRate = { rate: number; date: string; source: string };
export type CurrencyChoice = { currency: Currency; rate: number; live: LiveRate | null; manual: boolean; missingRate: boolean };

const RATE_URL = "https://open.er-api.com/v6/latest/USD";

// Today's USD -> LKR rate (updated once a day by the provider; kept for 6 hours here).
// Returns null if the service can't be reached - staff can then type the rate in.
export async function usdToLkr(): Promise<LiveRate | null> {
  try {
    const res = await fetch(RATE_URL, { next: { revalidate: 21600 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string; time_last_update_unix?: number; rates?: Record<string, number> };
    const rate = data.rates?.LKR;
    if (data.result !== "success" || typeof rate !== "number" || !(rate > 50 && rate < 5000)) return null;
    const date = new Date((data.time_last_update_unix ?? Date.now() / 1000) * 1000).toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
    return { rate: Math.round(rate * 100) / 100, date, source: "ExchangeRate-API" };
  } catch {
    return null;
  }
}

// ?currency=LKR&rate=332.5 from the report's address. A rate typed in wins over the day's rate.
// Without any rate (service down, nothing typed) the report stays in USD and says so.
export async function currencyFromParams(params: Record<string, string | string[] | undefined> | URLSearchParams): Promise<CurrencyChoice> {
  const get = (k: string) => (params instanceof URLSearchParams ? params.get(k) : typeof params[k] === "string" ? (params[k] as string) : null);
  const live = await usdToLkr();
  const typed = Number(get("rate"));
  const manual = Number.isFinite(typed) && typed > 50 && typed < 5000 && (!live || Math.abs(typed - live.rate) >= 0.005);
  const rate = manual ? Math.round(typed * 100) / 100 : live?.rate ?? 0;
  if (get("currency") !== "LKR" || !rate) return { currency: "USD", rate, live, manual, missingRate: get("currency") === "LKR" && !rate };
  return { currency: "LKR", rate, live, manual, missingRate: false };
}

// Formats an amount kept in US cents in the chosen currency, e.g. "USD 1,250" or "LKR 415,394"
export function moneyFormatter(choice: Pick<CurrencyChoice, "currency" | "rate">) {
  return (cents: number) => `${choice.currency} ${Math.round((cents / 100) * (choice.currency === "LKR" ? choice.rate : 1)).toLocaleString("en-US")}`;
}

// The line printed on the report about the currency
export function currencyNote(choice: CurrencyChoice) {
  if (choice.currency === "USD") return choice.missingRate ? "Amounts in US dollars (today's LKR rate couldn't be found - type a rate to show LKR)" : "Amounts in US dollars";
  const day = choice.live ? new Date(`${choice.live.date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";
  return choice.manual
    ? `Amounts in Sri Lankan rupees at USD 1 = LKR ${choice.rate.toFixed(2)} (rate entered by staff)`
    : `Amounts in Sri Lankan rupees at USD 1 = LKR ${choice.rate.toFixed(2)} (rate of ${day}, ${choice.live?.source})`;
}
