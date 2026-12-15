import AdminShell from "@/components/admin/AdminShell";
import { AdminLanguageProvider } from "@/components/admin/AdminLanguage";
import { getAdminLanguage } from "@/lib/i18n/admin-server";

// Every admin page sits in the admin dashboard frame (sidebar menu), not the public website's,
// in the language the staff member chose (English or Sinhala)
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const language = await getAdminLanguage();
  return (
    <AdminLanguageProvider language={language}>
      <div lang={language}>
        <AdminShell>{children}</AdminShell>
      </div>
    </AdminLanguageProvider>
  );
}
