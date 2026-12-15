import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin, usingDevPassword } from "@/lib/admin-auth";
import { countStaff } from "@/lib/staff";
import AuthFrame from "@/components/admin/AuthFrame";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { getAdminT } from "@/lib/i18n/admin-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Staff sign in"), robots: { index: false } };
}

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin/dashboard");
  const withEmail = (await countStaff()) > 0;
  const t = await getAdminT();

  return (
    <AuthFrame title={t("Staff sign in")} intro={t("Bookings and availability for Kurunduwatta Villa & Cottages.")}>
      <AdminLoginForm withEmail={withEmail} />
      {usingDevPassword() && !withEmail && (
        <p className="mt-6 border-l-2 border-amber-deep bg-amber/10 px-4 py-3 text-xs">
          {t("Development mode: the password is")} <strong>admin</strong>. {t("Set ADMIN_PASSWORD in .env.local before going live.")} {/* check-translations: ignore */}
        </p>
      )}
    </AuthFrame>
  );
}
