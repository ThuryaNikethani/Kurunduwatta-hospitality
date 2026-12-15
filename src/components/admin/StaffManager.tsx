"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Activity, StaffMember, StaffRole } from "@/lib/staff";
import { useAdminT } from "@/components/admin/AdminLanguage";

type Props = {
  me: { id: number; role: StaffRole; shared: boolean; totpEnabled: boolean };
  staff: StaffMember[];
  activity: Activity[];
  minPassword: number;
};

const field = "mt-2 w-full border-b border-forest/25 bg-transparent py-2 outline-none focus:border-leaf-deep";
const button = "border px-3 py-2 text-[11px] uppercase tracking-[0.15em] transition-colors disabled:opacity-40";
const when = (iso: string, locale: string) => new Date(iso).toLocaleString(locale, { timeZone: "Asia/Colombo" });

async function send(body: Record<string, unknown>) {
  const res = await fetch("/api/admin/staff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Couldn't save. Please try again.");
  return data as { signInAgain?: boolean; secret?: string; link?: string };
}

export default function StaffManager({ me, staff, activity, minPassword }: Props) {
  const manage = me.role === "owner" && !me.shared;

  return (
    <div className="space-y-12">
      {(manage || me.shared) && <AddStaff firstOwner={me.shared} minPassword={minPassword} />}
      {manage && <StaffList me={me} staff={staff} minPassword={minPassword} />}
      {!me.shared && <ChangeMyPassword minPassword={minPassword} />}
      {!me.shared && <TwoStep enabled={me.totpEnabled} />}
      {manage && <ActivityList activity={activity} />}
    </div>
  );
}

function AddStaff({ firstOwner, minPassword }: { firstOwner: boolean; minPassword: number }) {
  const { t, messageT } = useAdminT();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", role: "staff" as StaffRole, password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await send({ action: "create", ...form });
      if (data.signInAgain) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }
      setNotice(t("Account created for {name}. Give them their password in person.", { name: form.name }));
      setForm({ name: "", email: "", role: "staff", password: "" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? messageT(err.message) : t("Couldn't save."));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="border border-forest/10 bg-cream p-6">
      <h2 className="font-display text-3xl">{firstOwner ? t("Create the owner account") : t("Add a staff member")}</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <label className="block">
          <span className="eyebrow">{t("Name")}</span>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} required maxLength={80} />
        </label>
        <label className="block">
          <span className="eyebrow">{t("Email (used to sign in)")}</span>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={field} required autoComplete="off" />
        </label>
        <label className="block">
          <span className="eyebrow">{t("Password (at least {count} characters)", { count: minPassword })}</span>
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={field} required minLength={minPassword} autoComplete="new-password" />
        </label>
        {!firstOwner && (
          <label className="block">
            <span className="eyebrow">{t("Role")}</span>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })} className={field}>
              <option value="staff">{t("Staff - bookings and reviews")}</option>
              <option value="owner">{t("Owner - also manages staff")}</option>
            </select>
          </label>
        )}
      </div>
      {firstOwner && <p className="mt-4 text-xs text-muted">{t("You will be signed out, then sign in with this email and password.")}</p>}
      {error && <p role="alert" className="mt-4 text-xs text-amber-deep">{error}</p>}
      {notice && <p className="mt-4 text-xs text-leaf-deep">✓ {notice}</p>}
      <button type="submit" disabled={busy} className={`${button} mt-6 border-forest bg-forest text-cream hover:bg-moss`}>
        {busy ? t("Saving…") : firstOwner ? t("Create owner account") : t("Add staff member")}
      </button>
    </form>
  );
}

function StaffList({ me, staff, minPassword }: { me: Props["me"]; staff: StaffMember[]; minPassword: number }) {
  const { t, messageT } = useAdminT();
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(member: StaffMember, body: Record<string, unknown>, question?: string) {
    if (question && !window.confirm(question)) return false;
    setBusy(member.id);
    setError(null);
    setNotice(null);
    try {
      await send({ id: member.id, ...body });
      router.refresh();
      setBusy(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? messageT(err.message) : t("Couldn't save."));
      setBusy(null);
      return false;
    }
  }

  async function resetPassword(member: StaffMember) {
    const password = window.prompt(t("New password for {name} (at least {count} characters). They will be signed out everywhere.", { name: member.name, count: minPassword }));
    if (!password) return;
    if (await run(member, { action: "reset-password", password })) setNotice(t("Password reset for {name}. Give them the new password in person.", { name: member.name }));
  }

  return (
    <div>
      <h2 className="font-display text-3xl">{t("Staff accounts")}</h2>
      <div className="mt-4 space-y-3">
        {staff.map((m) => (
          <div key={m.id} className={`flex flex-wrap items-center justify-between gap-4 border border-forest/10 bg-cream p-4 ${m.active ? "" : "opacity-60"}`}>
            <div>
              <p className="font-medium">
                {m.name} {m.id === me.id && <span className="text-xs text-muted">({t("you")})</span>}
              </p>
              <p className="text-sm text-muted">
                {m.email} · {m.role === "owner" ? t("Owner") : t("Staff")} · {m.active ? t("Active") : t("Disabled")} · {m.totpEnabled ? t("2-step on") : t("2-step off")}
              </p>
            </div>
            {m.id !== me.id && (
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy !== null} onClick={() => resetPassword(m)} className={`${button} border-forest/30 hover:border-forest`}>
                  {t("Reset password")}
                </button>
                {m.totpEnabled && (
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => run(m, { action: "totp-reset" }, t("Turn off two-step verification for {name}? Use this if they lost their phone; they can set it up again.", { name: m.name }))}
                    className={`${button} border-forest/30 hover:border-forest`}
                  >
                    {t("Turn off 2-step")}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => run(m, { action: "set-role", role: m.role === "owner" ? "staff" : "owner" })}
                  className={`${button} border-forest/30 hover:border-forest`}
                >
                  {m.role === "owner" ? t("Make staff") : t("Make owner")}
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() =>
                    run(m, { action: "set-active", active: !m.active }, m.active ? t("Disable {name}? They will be signed out straight away.", { name: m.name }) : undefined)
                  }
                  className={`${button} ${m.active ? "border-amber-deep/40 text-amber-deep hover:bg-amber/10" : "border-leaf-deep bg-leaf/20 hover:bg-leaf"}`}
                >
                  {busy === m.id ? "…" : m.active ? t("Disable") : t("Enable")}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-xs text-amber-deep">{error}</p>}
      {notice && <p className="mt-3 text-xs text-leaf-deep">✓ {notice}</p>}
    </div>
  );
}

function ChangeMyPassword({ minPassword }: { minPassword: number }) {
  const { t, messageT } = useAdminT();
  const [currentPassword, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await send({ action: "change-own-password", currentPassword, password });
      setNotice(t("Password changed. Other devices have been signed out."));
      setCurrent("");
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? messageT(err.message) : t("Couldn't save."));
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="border border-forest/10 bg-cream p-6">
      <h2 className="font-display text-3xl">{t("Change my password")}</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <label className="block">
          <span className="eyebrow">{t("Current password")}</span>
          <input type="password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} className={field} required autoComplete="current-password" />
        </label>
        <label className="block">
          <span className="eyebrow">{t("New password (at least {count} characters)", { count: minPassword })}</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} required minLength={minPassword} autoComplete="new-password" />
        </label>
      </div>
      {error && <p role="alert" className="mt-4 text-xs text-amber-deep">{error}</p>}
      {notice && <p className="mt-4 text-xs text-leaf-deep">✓ {notice}</p>}
      <button type="submit" disabled={busy} className={`${button} mt-6 border-forest/30 hover:border-forest`}>
        {busy ? t("Saving…") : t("Change password")}
      </button>
    </form>
  );
}

function TwoStep({ enabled }: { enabled: boolean }) {
  const { t, messageT } = useAdminT();
  const router = useRouter();
  const [setup, setSetup] = useState<{ secret: string; link: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function act(body: Record<string, unknown>, done: (data: Awaited<ReturnType<typeof send>>) => void) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      done(await send(body));
    } catch (err) {
      setError(err instanceof Error ? messageT(err.message) : t("Couldn't save."));
    }
    setBusy(false);
  }

  const codeInput = (
    <label className="block max-w-xs">
      <span className="eyebrow">{t("6-digit code from the app")}</span>
      <input
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        className={`${field} tracking-[0.4em]`}
      />
    </label>
  );

  return (
    <div className="border border-forest/10 bg-cream p-6">
      <h2 className="font-display text-3xl">{t("Two-step verification")}</h2>
      <p className="mt-2 text-sm text-muted">
        {enabled
          ? t("On. Signing in asks for your password and a code from your authenticator app.")
          : t("Off. Turn it on so that a stolen password alone can't open admin. You need an authenticator app such as Google Authenticator or Microsoft Authenticator.")}
      </p>

      {!enabled && !setup && (
        <button type="button" disabled={busy} onClick={() => act({ action: "totp-start" }, (d) => setSetup({ secret: d.secret!, link: d.link! }))} className={`${button} mt-6 border-forest/30 hover:border-forest`}>
          {busy ? "…" : t("Set up two-step verification")}
        </button>
      )}

      {!enabled && setup && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act({ action: "totp-enable", code }, () => {
              setSetup(null);
              setCode("");
              setNotice(t("Two-step verification is on."));
              router.refresh();
            });
          }}
          className="mt-6 space-y-5 text-sm"
        >
          <ol className="space-y-2">
            <li>1. {t("Open your authenticator app and add an account (on a phone you can tap the link below).")}</li>
            <li>
              2. {t("Choose \"Enter a setup key\" and type this key (time-based):")}
              <span className="mt-2 block break-all bg-mist px-3 py-2 font-mono text-base tracking-wider">{setup.secret.match(/.{1,4}/g)!.join(" ")}</span>
            </li>
            <li>3. {t("Type the 6-digit code the app shows to finish.")}</li>
          </ol>
          <a href={setup.link} className="inline-block text-leaf-deep underline">{t("Open in authenticator app")}</a>
          {codeInput}
          <button type="submit" disabled={busy || code.length !== 6} className={`${button} border-forest bg-forest text-cream hover:bg-moss`}>
            {busy ? "…" : t("Turn on")}
          </button>
        </form>
      )}

      {enabled && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act({ action: "totp-disable", code }, () => {
              setCode("");
              setNotice(t("Two-step verification is off."));
              router.refresh();
            });
          }}
          className="mt-6 space-y-5"
        >
          {codeInput}
          <button type="submit" disabled={busy || code.length !== 6} className={`${button} border-amber-deep/40 text-amber-deep hover:bg-amber/10`}>
            {busy ? "…" : t("Turn off")}
          </button>
        </form>
      )}

      {error && <p role="alert" className="mt-4 text-xs text-amber-deep">{error}</p>}
      {notice && <p className="mt-4 text-xs text-leaf-deep">✓ {notice}</p>}
    </div>
  );
}

function ActivityList({ activity }: { activity: Activity[] }) {
  const { t, messageT, locale } = useAdminT();
  return (
    <div>
      <h2 className="font-display text-3xl">{t("Recent activity")}</h2>
      {activity.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{t("Nothing yet.")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-forest/10 border border-forest/10 bg-cream text-sm">
          {activity.map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-2 px-4 py-2">
              <span>
                <strong>{messageT(a.staffName)}</strong> · {messageT(a.action)}
                {a.target && <span className="text-muted"> · {a.target}</span>}
              </span>
              <span className="text-xs text-muted">{when(a.createdAt, locale)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
