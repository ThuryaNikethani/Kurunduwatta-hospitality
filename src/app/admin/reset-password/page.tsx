import type { Metadata } from "next";
import Link from "next/link";
import { verifyToken } from "@/lib/payments/token";
import { MIN_PASSWORD, getStaff } from "@/lib/staff";
import AuthFrame from "@/components/admin/AuthFrame";
import ResetPasswordForm from "@/components/admin/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Opened from the link in the password reset email.
export default async function AdminResetPasswordPage({ searchParams }: Props) {
  const t = (await searchParams).t;
  const token = (Array.isArray(t) ? t[0] : t) ?? "";
  const link = verifyToken<{ staffId: number; v: number }>(token, "reset");
  const staff = link ? await getStaff(link.staffId).catch(() => null) : null;
  const valid = Boolean(link && staff?.active && staff.sessionVersion === link.v);

  return valid ? (
    <AuthFrame title="Choose a new password" intro={<>For {staff!.email}</>}>
      <ResetPasswordForm token={token} minPassword={MIN_PASSWORD} />
    </AuthFrame>
  ) : (
    <AuthFrame title="Link expired">
      <div className="space-y-6 text-sm">
        <p className="text-muted">This reset link has expired or was already used. Links work once and only for 1 hour.</p>
        <Link href="/admin/forgot-password" className="inline-block text-leaf-deep underline">Ask for a new link</Link>
      </div>
    </AuthFrame>
  );
}
