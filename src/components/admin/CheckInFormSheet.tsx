"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/components/i18n/I18nContext";
import { makeT } from "@/lib/i18n/translate";
import Rich from "@/components/i18n/Rich";
import { guestFields, welcomeItems, type CheckInForm, type CheckInMealPlan, type WelcomeKey } from "@/lib/checkin-form";

// The Guest Check-In Form, laid out like the printed form used at Reception.
// Staff mode: Reception fills it, saves and prints it ("Print" on an empty form gives a
// blank one to fill by hand). Guest mode: a walk-in guest fills their own part on their
// phone from a link; the booking, dates, meal plan, checklist and staff signature are locked.
// For staff the form itself stays in English like the printed copy; their buttons and messages
// follow the staff member's language. On the guest's phone everything is in the language they
// chose on the website.

const english = makeT(null);
const green = "text-[#2e9a4c]";
const darkGreen = "text-[#1d5c32]";
const line =
  "min-w-0 border-0 border-b border-[#8a8a8a] bg-transparent px-1 py-0.5 text-[13px] text-[#222] outline-none focus:border-[#2e9a4c] disabled:text-[#555] disabled:opacity-100 print:px-0";
const blankOnPaper = (value: string) => (value ? "" : "print:text-transparent");

function Tick({ checked, onChange, children, disabled = false }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <label className={`inline-flex items-center gap-1.5 ${disabled ? "" : "cursor-pointer"}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className="text-[15px] leading-none peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[#2e9a4c]">
        {checked ? "☑" : "☐"}
      </span>
      <span>{children}</span>
    </label>
  );
}

// Lined writing area, like the ruled lines on the paper form
function Lines({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <div className="relative mt-3 h-[104px]">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} aria-hidden className="h-[26px] border-b border-[#9a9a9a]" />
      ))}
      <textarea
        aria-label={label}
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 block h-full w-full resize-none overflow-y-auto border-0 bg-transparent px-1 pt-[3px] print:overflow-hidden text-[13px] leading-[26px] text-[#222] outline-none"
      />
    </div>
  );
}

// Finger / mouse / pen signature. Stored as a small transparent PNG.
function SignaturePad({ value, onChange, label, disabled = false }: { value: string; onChange: (dataUrl: string) => void; label: string; disabled?: boolean }) {
  const { t } = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const W = 300;
  const H = 80;

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (value) {
      const img = new window.Image();
      img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height);
      img.src = value;
    }
    // Only when a saved signature is loaded or cleared, not while drawing
  }, [value === ""]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W * 2, y: ((e.clientY - r.top) / r.height) * H * 2 };
  };

  return (
    <div className="relative mx-auto w-[220px] max-w-full print:w-[200px]">
      <canvas
        ref={canvas}
        width={W * 2}
        height={H * 2}
        aria-label={`${label} - sign here`}
        className={`block h-[64px] w-full touch-none print:h-[56px] ${disabled ? "pointer-events-none" : "cursor-crosshair"}`}
        onPointerDown={(e) => {
          const ctx = e.currentTarget.getContext("2d");
          if (!ctx) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = true;
          const p = point(e);
          ctx.lineWidth = 3.5;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.strokeStyle = "#1a2a6c";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = e.currentTarget.getContext("2d");
          const p = point(e);
          ctx?.lineTo(p.x, p.y);
          ctx?.stroke();
        }}
        onPointerUp={(e) => {
          if (!drawing.current) return;
          drawing.current = false;
          onChange(e.currentTarget.toDataURL("image/png"));
        }}
      />
      <div className="border-b border-[#555]" />
      {value && !disabled && (
        <button type="button" onClick={() => onChange("")} className="absolute -top-1 right-0 text-[10px] uppercase tracking-[0.12em] text-[#b0650a] hover:underline print:hidden">
          {t("Clear")}
        </button>
      )}
    </div>
  );
}

type Props = {
  id: number | null;
  initial: CheckInForm;
  justSaved?: boolean;
  mode?: "staff" | "guest";
  token?: string; // guest mode: the guest's link
  version?: string; // staff mode: when the saved form last changed, so a save can't overwrite the guest's answers
};

export default function CheckInFormSheet({ id, initial, justSaved = false, mode = "staff", token = "", version }: Props) {
  const router = useRouter();
  const { t, messageT } = useT();
  const [form, setForm] = useState<CheckInForm>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(justSaved ? t("Check-in form saved.") : null);
  const [dirty, setDirty] = useState(false);
  const [sent, setSent] = useState(false);
  const [pay, setPay] = useState<{ url: string; amountCents: number } | null>(null);
  const guest = mode === "guest";
  // The form's own wording: the guest's language on their phone, English on the staff copy
  const f = guest ? t : english;
  // In guest mode only the guest's own fields can be changed
  const locked = (key: keyof CheckInForm) => guest && !(guestFields as readonly string[]).includes(key);

  const set = <K extends keyof CheckInForm>(key: K, value: CheckInForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
    setNotice(null);
  };
  const setWelcome = (key: WelcomeKey, value: boolean) => set("welcome", { ...form.welcome, [key]: value });
  const setMeal = (plan: CheckInMealPlan, on: boolean) => set("mealPlan", on ? plan : "");
  const num = (key: "adults" | "children" | "total") => (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value.replace(/\D/g, "").slice(0, 2));

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/check-ins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, form, loadedAt: version }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : "");
      setDirty(false);
      setNotice(t("Check-in form saved."));
      router.replace(`/admin/check-in/${data.id}?saved=1`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("Couldn't save. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  // Staff: let the walk-in guest fill their part on their own phone (QR code)
  async function sendToGuest() {
    if (dirty && !window.confirm(t("Your changes here are not saved. Continue without them?"))) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/check-ins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "guest-link", bookingReference: initial.bookingReference }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : "");
      setDirty(false);
      router.replace(`/admin/check-in/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("Couldn't make the link. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  // Guest: send their part
  async function submitAsGuest(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/check-in/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form: Object.fromEntries(guestFields.map((k) => [k, form[k]])) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ? messageT(data.error) : "");
      setDirty(false);
      setPay(data.pay ?? null);
      setSent(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t("Couldn't send the form. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  // check-translations: off (the form's wording: f() is the guest's language on their phone, English for staff)
  if (sent) {
    return (
      <div className="mx-auto max-w-xl border border-forest/10 bg-cream p-10 text-center">
        <p className="eyebrow">{f("Thank you")}</p>
        <p className="mt-3 font-display text-4xl">{f("Your check-in form has been received")}</p>
        <p className="mt-4 text-muted">{f("Reception will finish your check-in. We hope you enjoy your stay at Kurunduwatta Villa.")}</p>
        {pay && (
          <div className="mt-8 border-t border-forest/10 pt-8">
            <p className="text-sm">{f("Would you like to pay for your stay now?")}</p>
            <a href={pay.url} className="mt-4 inline-block bg-amber px-8 py-4 text-sm uppercase tracking-[0.2em] text-forest hover:bg-amber-light">
              {f("Pay {amount} by card", { amount: `USD ${(pay.amountCents / 100).toFixed(2)}` })}
            </a>
            <p className="mt-3 text-xs text-muted">{f("Or pay at Reception by cash or card.")}</p>
          </div>
        )}
      </div>
    );
  }

  const detail = (label: string, key: "arrivalDate" | "guestName" | "bookingName" | "bookingReference" | "contactNumber" | "email", type = "text") => (
    <label className="flex items-end gap-2">
      <span className={`shrink-0 text-[13px] font-bold ${darkGreen}`}>{f(label)}</span>
      <input type={type} value={form[key]} disabled={locked(key)} onChange={(e) => set(key, e.target.value)} className={`${line} flex-1 ${blankOnPaper(form[key])}`} />
    </label>
  );
  const dateTime = (dateKey: "checkInDate" | "checkOutDate", timeKey: "checkInTime" | "checkOutTime", label: string) => (
    <div className="flex flex-wrap items-end gap-x-2 gap-y-2 text-[13px] text-[#666]">
      <label className="flex flex-1 items-end gap-1.5">
        {f("Date:")}
        <input type="date" aria-label={`${f(label)} - ${f("Date:")}`} value={form[dateKey]} disabled={locked(dateKey)} onChange={(e) => set(dateKey, e.target.value)} className={`${line} w-full flex-1 ${blankOnPaper(form[dateKey])}`} />
      </label>
      <label className="flex items-end gap-1.5">
        {f("Time:")}
        <input type="time" aria-label={`${f(label)} - ${f("Time:")}`} value={form[timeKey]} disabled={locked(timeKey)} onChange={(e) => set(timeKey, e.target.value)} className={`${line} w-[132px] sm:w-[104px] print:w-[104px] ${blankOnPaper(form[timeKey])}`} />
      </label>
    </div>
  );

  const meal = locked("mealPlan");

  return (
    <form onSubmit={guest ? submitAsGuest : (e) => e.preventDefault()}>
      {guest && (
        <p className="mx-auto mb-6 max-w-[860px] border-s-2 border-leaf-deep bg-cream px-4 py-3 text-sm">
          <Rich
            text={f("Welcome! Please check your details, fill in the rest, sign at the bottom and press {send}. Reception fills the booking and stay details.")}
            values={{ send: <strong>{f("Send")}</strong> }}
          />
        </p>
      )}

      {/* check-translations: on */}
      {/* Screen only: actions */}
      {!guest && (
      <div className="mb-6 flex flex-wrap items-center gap-3 print:hidden">
        <Link href="/admin/check-in" className="border border-forest/20 px-4 py-2 text-xs uppercase tracking-[0.2em] text-muted hover:border-forest/50">
          ← {t("All check-in forms")}
        </Link>
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="bg-amber px-6 py-2.5 text-xs uppercase tracking-[0.2em] text-forest hover:bg-amber-light disabled:opacity-40"
        >
          {busy ? t("Saving…") : id === null ? t("Save check-in form") : t("Save changes")}
        </button>
        <button type="button" onClick={() => window.print()} className="border border-forest bg-forest px-6 py-2.5 text-xs uppercase tracking-[0.2em] text-cream hover:bg-moss">
          {t("Print")}
        </button>
        {initial.bookingReference && (
          <button
            type="button"
            onClick={sendToGuest}
            disabled={busy}
            className="border border-forest/30 px-5 py-2.5 text-xs uppercase tracking-[0.2em] hover:border-forest disabled:opacity-40"
          >
            {t("Guest fills it on their phone")}
          </button>
        )}
        {dirty && <span className="text-xs text-muted">{t("Not saved yet")}</span>}
        {notice && <span className="text-xs text-leaf-deep">✓ {notice}</span>}
        {error && <span role="alert" className="text-xs text-amber-deep">{error}</span>}
      </div>
      )}

      {/* check-translations: off */}
      {/* The form */}
      <div className="print-area mx-auto max-w-[860px] bg-white px-5 py-6 font-sans text-[#222] shadow-sm sm:px-8 print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-3">
          <Image src="/images/forms/athukorala-group.png" alt="Athukorala Group" width={274} height={275} className="h-auto w-[90px] shrink-0 sm:w-[140px] print:w-[118px]" priority />
          <div className="pt-1 text-center sm:pt-3">
            <p className={`text-[15px] font-bold sm:text-[21px] print:text-[19px] ${green}`}>ATHUKORALA GROUP (PVT) LTD</p>
            <p className={`mt-1 text-[13px] font-bold sm:text-[17px] print:text-[15px] ${darkGreen}`}>KURUNDUWATTA VILLA</p>
            <p className="mt-1 text-[10px] text-[#444] sm:text-[11px]">Kurunduwatta No.01, Pitigala, Sri Lanka</p>
            <h2 className={`mt-1.5 text-[17px] font-bold sm:text-[24px] print:text-[22px] ${green}`}>{f("GUEST CHECK-IN FORM")}</h2>
          </div>
          <Image src="/images/forms/kurunduwatta-villa.png" alt="Kurunduwatta Villa - Tea garden hotel" width={277} height={275} className="h-auto w-[90px] shrink-0 sm:w-[140px] print:w-[118px]" priority />
        </header>
        <div className="mt-1 border-b border-[#999]" />
        <div className="mx-auto mt-3 w-[170px] border-b border-[#999]" />
        <p className="mt-3 text-center text-[11px] text-[#555]">{f("Please complete the following details at the time of guest arrival.")}</p>

        {/* Guest & booking details | Stay details */}
        <div className="mt-3 grid border border-[#c3e5cf] bg-[#eaf6ee] md:grid-cols-2 print:grid-cols-2">
          <section className="space-y-4 p-3 md:border-r md:border-[#c3e5cf] print:border-r print:border-[#c3e5cf]">
            <h3 className={`text-[17px] font-bold ${darkGreen}`}>{f("GUEST & BOOKING DETAILS")}</h3>
            {detail("Date of Arrival", "arrivalDate", "date")}
            {detail("Guest Name", "guestName")}
            {detail("Booking / Reservation Name", "bookingName")}
            {detail("Booking Reference No.", "bookingReference")}
            {detail("Contact Number", "contactNumber", "tel")}
            {detail("Email Address", "email", "email")}
          </section>
          <section className="space-y-3 border-t border-[#c3e5cf] p-3 md:border-t-0 print:border-t-0">
            <h3 className={`text-[17px] font-bold ${darkGreen}`}>{f("STAY DETAILS")}</h3>
            <div>
              <p className={`text-[13px] font-bold ${darkGreen}`}>{f("Number of Guests")}</p>
              <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2 text-[13px] text-[#666]">
                <label className="flex items-end gap-1">
                  {f("Adults:")}
                  <input inputMode="numeric" value={form.adults} onChange={num("adults")} className={`${line} w-14 text-center`} />
                </label>
                <label className="flex items-end gap-1">
                  {f("Children:")}
                  <input inputMode="numeric" value={form.children} onChange={num("children")} className={`${line} w-14 text-center`} />
                </label>
                <label className="flex items-end gap-1">
                  {f("Total:")}
                  <input inputMode="numeric" value={form.total} onChange={num("total")} className={`${line} w-14 text-center`} />
                </label>
              </div>
            </div>
            <div>
              <p className={`text-[13px] font-bold ${darkGreen}`}>{f("Check-in Date & Time")}</p>
              <div className="mt-2">{dateTime("checkInDate", "checkInTime", "Check-in")}</div>
            </div>
            <div>
              <p className={`text-[13px] font-bold ${darkGreen}`}>{f("Check-out Date & Time")}</p>
              <div className="mt-2">{dateTime("checkOutDate", "checkOutTime", "Check-out")}</div>
            </div>
            <div>
              <p className={`text-[13px] font-bold ${darkGreen}`}>{f("Meal Plan")}</p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2 text-[13px] text-[#555]">
                <Tick disabled={meal} checked={form.mealPlan === "RO"} onChange={(on) => setMeal("RO", on)}>{f("Room Only")}</Tick>
                <Tick disabled={meal} checked={form.mealPlan === "BB"} onChange={(on) => setMeal("BB", on)}>{f("Bed & Breakfast")}</Tick>
                <Tick disabled={meal} checked={form.mealPlan === "HB"} onChange={(on) => setMeal("HB", on)}>{f("Half Board")}</Tick>
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-2 text-[13px] text-[#555]">
                <Tick disabled={meal} checked={form.mealPlan === "FB"} onChange={(on) => setMeal("FB", on)}>{f("Full Board")}</Tick>
                <Tick disabled={meal} checked={form.mealPlan === "other"} onChange={(on) => setMeal("other", on)}>{f("Other:")}</Tick>
                <input
                  aria-label={f("Other meal plan")}
                  disabled={meal}
                  value={form.mealPlanOther}
                  onChange={(e) => {
                    set("mealPlanOther", e.target.value);
                    if (e.target.value && form.mealPlan !== "other") setForm((f) => ({ ...f, mealPlan: "other", mealPlanOther: e.target.value }));
                  }}
                  className={`${line} -ml-2 w-24`}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Special requests | Dietary requirements */}
        <div className="mt-8 grid border border-[#b5dcc6] bg-[#f5faf7] md:grid-cols-2 print:mt-4 print:grid-cols-2">
          <section className="p-3 md:border-r md:border-[#b5dcc6] print:border-r print:border-[#b5dcc6]">
            <h3 className={`text-[17px] font-bold ${darkGreen}`}>{f("SPECIAL REQUESTS")}</h3>
            <Lines label={f("Special requests")} value={form.specialRequests} onChange={(v) => set("specialRequests", v)} />
          </section>
          <section className="border-t border-[#b5dcc6] p-3 md:border-t-0 print:border-t-0">
            <h3 className={`text-[17px] font-bold ${darkGreen}`}>{f("DIETARY REQUIREMENTS / ALLERGIES")}</h3>
            <Lines label={f("Dietary requirements or allergies")} value={form.dietary} onChange={(v) => set("dietary", v)} />
          </section>
        </div>

        {/* Welcome checklist */}
        <h3 className={`mt-8 text-[17px] font-bold print:mt-4 ${darkGreen}`}>{f("GUEST WELCOME / INFORMATION GIVEN")}</h3>
        <div className="mt-2 grid border-l border-t border-[#b5dcc6] text-[13px] text-[#444] sm:grid-cols-2 print:grid-cols-2">
          {welcomeItems.map((w) => (
            <div key={w.key} className="border-b border-r border-[#b5dcc6] px-2 py-1.5">
              <Tick disabled={locked("welcome")} checked={form.welcome[w.key]} onChange={(on) => setWelcome(w.key, on)}>{f(w.label)}</Tick>
            </div>
          ))}
        </div>

        {/* Signatures */}
        <div className="mt-8 border-y-2 border-[#9bbb59] print:mt-4">
          <div className="grid grid-cols-2 bg-white py-1.5 text-center">
            <p className={`text-[15px] font-bold sm:text-[17px] ${darkGreen}`}>{f("GUEST SIGNATURE")}</p>
            <p className={`text-[15px] font-bold sm:text-[17px] ${darkGreen}`}>{f("STAFF SIGNATURE")}</p>
          </div>
          <div className="grid grid-cols-2 gap-4 bg-[#e6eed8] px-2 pt-2 pb-4">
            <SignaturePad label={f("Guest signature")} value={form.guestSignature} onChange={(v) => set("guestSignature", v)} />
            <SignaturePad label={f("Staff signature")} disabled={locked("staffSignature")} value={form.staffSignature} onChange={(v) => set("staffSignature", v)} />
          </div>
        </div>

        <Image src="/images/forms/check-in-footer.jpg" alt="Thank you for choosing Kurunduwatta villa! Kurunduwatta No.01, Pitigala, Sri Lanka · www.kurunduwattavilla.com · 091-2291323 · reservations@kurunduwattavilla.com" width={2379} height={636} className="mt-10 h-auto w-full print:mt-5" />
      </div>

      {guest && (
        <div className="mx-auto mt-6 max-w-[860px]">
          {error && <p role="alert" className="mb-3 text-sm text-amber-deep">{error}</p>}
          <button type="submit" disabled={busy} className="w-full bg-amber px-10 py-4 text-sm uppercase tracking-[0.2em] text-forest hover:bg-amber-light disabled:opacity-40 sm:w-auto">
            {f(busy ? "Sending…" : "Send")}
          </button>
        </div>
      )}
    </form>
  );
}
