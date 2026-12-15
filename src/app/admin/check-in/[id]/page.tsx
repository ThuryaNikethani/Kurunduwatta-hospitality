import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { getAdmin } from "@/lib/admin-auth";
import { GUEST_LINK_HOURS, getCheckIn } from "@/lib/checkin-store";
import Container from "@/components/ui/Container";
import CheckInFormSheet from "@/components/admin/CheckInFormSheet";
import GuestLinkPanel from "@/components/admin/GuestLinkPanel";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Check-in form"), robots: { index: false } };
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const when = (iso: string, locale: string) => new Date(iso).toLocaleString(locale, { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

// A saved guest check-in form: view, correct, print - and the QR code while the walk-in
// guest fills their part on their own phone.
export default async function CheckInPage({ params, searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const { t, locale } = await getAdminI18n();
  const saved = await getCheckIn(Number((await params).id));
  if (!saved) notFound();

  // The guest's link on the address staff are using now
  let url: string | null = null;
  let qrSvg: string | null = null;
  if (saved.guestToken) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
    url = `${proto}://${host}/check-in/${saved.guestToken}`;
    qrSvg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
  }

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Check-in")} · {saved.form.guestName}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t("Started by {name} on {date}", { name: saved.createdBy, date: when(saved.createdAt, locale) })}
          {saved.updatedAt !== saved.createdAt &&
            ` · ${t("last changed by {name} on {date}", { name: saved.updatedBy, date: when(saved.updatedAt, locale) })}`}
        </p>
        <GuestLinkPanel
          url={url}
          qrSvg={qrSvg}
          submittedAt={saved.updatedBy === "Guest" ? saved.guestSubmittedAt : null}
          guestPhone={saved.form.contactNumber}
          guestName={saved.form.guestName}
          hours={GUEST_LINK_HOURS}
        />
        {/* A new version (e.g. the guest's answers) shows the form afresh */}
        <CheckInFormSheet
          key={saved.updatedAt}
          id={saved.id}
          initial={saved.form}
          version={saved.updatedAt}
          justSaved={(await searchParams).saved === "1"}
        />
      </Container>
    </section>
  );
}
