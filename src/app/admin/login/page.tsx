import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin, usingDevPassword } from "@/lib/admin-auth";
import { countStaff } from "@/lib/staff";
import AuthFrame from "@/components/admin/AuthFrame";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin/dashboard");
  const withEmail = (await countStaff()) > 0;

  return (
    <AuthFrame title="Staff sign in" intro={<>Bookings and availability for Kurunduwatta Villa &amp; Cottages.</>}>
      <AdminLoginForm withEmail={withEmail} />
      {usingDevPassword() && !withEmail && (
        <p className="mt-6 border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-xs">
          Development mode: the password is <strong>admin</strong>. Set ADMIN_PASSWORD in .env.local before going live.
        </p>
      )}
    </AuthFrame>
  );
}
