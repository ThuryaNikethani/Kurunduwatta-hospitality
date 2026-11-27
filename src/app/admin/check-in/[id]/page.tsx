import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { getCheckIn } from "@/lib/checkin-store";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
import CheckInFormSheet from "@/components/admin/CheckInFormSheet";

export const metadata: Metadata = { title: "Check-in form", robots: { index: false } };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

// A saved guest check-in form: view, correct, print.
export default async function CheckInPage({ params, searchParams }: Props) {
  if (!(await getAdmin())) redirect("/admin/login");
  const saved = await getCheckIn(Number((await params).id));
  if (!saved) notFound();

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Check-in · {saved.form.guestName}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          Filled by {saved.createdBy} on {when(saved.createdAt)}
          {saved.updatedAt !== saved.createdAt && ` · last changed by ${saved.updatedBy} on ${when(saved.updatedAt)}`}
        </p>
        <AdminNav />
        <CheckInFormSheet id={saved.id} initial={saved.form} justSaved={(await searchParams).saved === "1"} />
      </Container>
    </section>
  );
}
