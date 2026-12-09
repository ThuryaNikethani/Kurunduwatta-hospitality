import AdminShell from "@/components/admin/AdminShell";

// Every admin page sits in the admin dashboard frame (sidebar menu), not the public website's
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
