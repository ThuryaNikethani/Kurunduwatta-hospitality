import type { Metadata } from "next";
import { getAdminT } from "@/lib/i18n/admin-server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { MIN_PASSWORD, listStaff, recentActivity } from "@/lib/staff";
import Container from "@/components/ui/Container";
import StaffManager from "@/components/admin/StaffManager";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Staff"), robots: { index: false } };
}

// Staff accounts: owners add, disable and reset staff; everyone can change their own password.
export default async function AdminStaffPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const t = await getAdminT();
  const manage = admin.role === "owner" && !admin.shared;
  const [staff, activity] = manage ? await Promise.all([listStaff(), recentActivity(50)]) : [[], []];

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Staff")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {admin.shared
            ? t("Create the first owner account. After that, everyone signs in with their own email and password, and the shared password stops working.")
            : t("Signed in as {name} ({role}).", { name: admin.name, role: t(admin.role === "owner" ? "owner" : "staff") })}
        </p>
        <StaffManager
          me={{ id: admin.id, role: admin.role, shared: admin.shared, totpEnabled: admin.totpEnabled }}
          staff={staff}
          activity={activity}
          minPassword={MIN_PASSWORD}
        />
      </Container>
    </section>
  );
}
