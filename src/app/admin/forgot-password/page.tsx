import type { Metadata } from "next";
import AuthFrame from "@/components/admin/AuthFrame";
import ForgotPasswordForm from "@/components/admin/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function AdminForgotPasswordPage() {
  return (
    <AuthFrame title="Forgot password" intro={<>Enter your staff email and we&apos;ll send you a link to choose a new password.</>}>
      <ForgotPasswordForm />
    </AuthFrame>
  );
}
