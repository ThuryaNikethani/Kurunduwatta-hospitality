import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import LogoMark from "@/components/ui/LogoMark";
import ForgotPasswordForm from "@/components/admin/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function AdminForgotPasswordPage() {
  return (
    <section className="min-h-svh bg-mist pt-36 pb-24">
      <Container className="max-w-md">
        <div className="border border-forest/10 bg-cream p-8">
          <LogoMark className="h-6" />
          <h1 className="mt-6 font-display text-4xl">Forgot password</h1>
          <p className="mt-2 text-sm text-muted">Enter your staff email and we&apos;ll send you a link to choose a new password.</p>
          <div className="mt-8">
            <ForgotPasswordForm />
          </div>
        </div>
      </Container>
    </section>
  );
}
