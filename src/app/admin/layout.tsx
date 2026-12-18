import type { Metadata } from "next";
import { site } from "@/lib/site";
import { fontClasses, metadataBase } from "@/lib/fonts";
import SmoothScroll from "@/components/providers/SmoothScroll";
import AdminShell from "@/components/admin/AdminShell";
import { AdminLanguageProvider } from "@/components/admin/AdminLanguage";
import { getAdminLanguage } from "@/lib/i18n/admin-server";
import { sinhalaContentNames } from "@/lib/i18n/admin-names";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: site.name,
    template: `%s | ${site.name}`,
  },
};

// Every admin page sits in the admin dashboard frame (sidebar menu), not the public website's,
// in the language the staff member chose (English or Sinhala). In Sinhala, the names of dishes,
// activities and extras on the till and order screens are in Sinhala too.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const language = await getAdminLanguage();
  const names = language === "si" ? await sinhalaContentNames() : undefined;
  return (
    <html lang={language} className={fontClasses}>
      {/* Browser extensions (e.g. Grammarly) add attributes to <body> before React loads */}
      <body suppressHydrationWarning>
        <SmoothScroll>
          <AdminLanguageProvider language={language} names={names}>
            <AdminShell>{children}</AdminShell>
          </AdminLanguageProvider>
        </SmoothScroll>
      </body>
    </html>
  );
}
