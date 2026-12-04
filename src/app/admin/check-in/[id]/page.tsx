import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { getAdmin } from "@/lib/admin-auth";
import { GUEST_LINK_HOURS, getCheckIn } from "@/lib/checkin-store";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
import CheckInFormSheet from "@/components/admin/CheckInFormSheet";
import GuestLinkPanel from "@/components/admin/GuestLinkPanel";

export const metadata: Metadata = { title: "Check-in form", robots: { index: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

// A saved guest check-in form: view, correct, print - and the QR code while the walk-in
// guest fills their part on their own phone.
export default async function CheckInPage({ params, searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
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
        <h1 className="font-display text-5xl">Check-in · {saved.form.guestName}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          Started by {saved.createdBy} on {when(saved.createdAt)}
          {saved.updatedAt !== saved.createdAt && ` · last changed by ${saved.updatedBy} on ${when(saved.updatedAt)}`}
        </p>
        <AdminNav />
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
