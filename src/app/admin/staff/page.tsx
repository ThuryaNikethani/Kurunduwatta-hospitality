import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { MIN_PASSWORD, listStaff, recentActivity } from "@/lib/staff";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
import StaffManager from "@/components/admin/StaffManager";

export const metadata: Metadata = { title: "Staff", robots: { index: false } };

// Staff accounts: owners add, disable and reset staff; everyone can change their own password.
export default async function AdminStaffPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");

  const manage = admin.role === "owner" && !admin.shared;
  const [staff, activity] = manage ? await Promise.all([listStaff(), recentActivity(50)]) : [[], []];

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Staff</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {admin.shared
            ? "Create the first owner account. After that, everyone signs in with their own email and password, and the shared password stops working."
            : `Signed in as ${admin.name} (${admin.role}).`}
        </p>
        <AdminNav />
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
