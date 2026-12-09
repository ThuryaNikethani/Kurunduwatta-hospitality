import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin, usingDevPassword } from "@/lib/admin-auth";
import { countStaff } from "@/lib/staff";
import Container from "@/components/ui/Container";
import LogoMark from "@/components/ui/LogoMark";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin/dashboard");
  const withEmail = (await countStaff()) > 0;

  return (
    <section className="min-h-svh bg-mist pt-36 pb-24">
      <Container className="max-w-md">
        <div className="border border-forest/10 bg-cream p-8">
          <LogoMark className="h-6" />
          <h1 className="mt-6 font-display text-4xl">Staff sign in</h1>
          <p className="mt-2 text-sm text-muted">Bookings and availability for Kurunduwatta Villa &amp; Cottages.</p>
          <div className="mt-8">
            <AdminLoginForm withEmail={withEmail} />
          </div>
          {usingDevPassword() && !withEmail && (
            <p className="mt-6 border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-xs">
              Development mode: the password is <strong>admin</strong>. Set ADMIN_PASSWORD in .env.local before going live.
            </p>
          )}
        </div>
      </Container>
    </section>
  );
}
