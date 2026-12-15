import type { Metadata } from "next";
import AuthFrame from "@/components/admin/AuthFrame";
import ForgotPasswordForm from "@/components/admin/ForgotPasswordForm";
import { getAdminT } from "@/lib/i18n/admin-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Forgot password"), robots: { index: false } };
}

export default async function AdminForgotPasswordPage() {
  const t = await getAdminT();
  return (
    <AuthFrame title={t("Forgot password")} intro={t("Enter your staff email and we'll send you a link to choose a new password.")}>
      <ForgotPasswordForm />
    </AuthFrame>
  );
}
