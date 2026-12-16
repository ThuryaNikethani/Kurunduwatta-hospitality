import type { Metadata } from "next";
import { getGuestCheckIn } from "@/lib/checkin-store";
import Container from "@/components/ui/Container";
import CheckInFormSheet from "@/components/admin/CheckInFormSheet";
import { getSiteT } from "@/lib/i18n/site-server";

// The secret link stays out of search engines and other sites' logs
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getSiteT())("Guest check-in"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

type Props = { params: Promise<{ token: string }> };

// A walk-in guest fills their part of the check-in form on their own phone, from the
// link (QR code) Reception gave them. The link works once, for a limited time.
export default async function GuestCheckInPage({ params }: Props) {
  const [form, t] = await Promise.all([getGuestCheckIn((await params).token), getSiteT()]);

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        {form ? (
          <CheckInFormSheet id={null} initial={form} mode="guest" token={(await params).token} />
        ) : (
          <div className="mx-auto max-w-xl border border-forest/10 bg-cream p-10 text-center">
            <p className="eyebrow">{t("Guest check-in")}</p>
            <p className="mt-3 font-display text-4xl">{t("This link can no longer be used")}</p>
            <p className="mt-4 text-muted">{t("It has expired, or the form was already sent. Please ask Reception for a new link.")}</p>
          </div>
        )}
      </Container>
    </section>
  );
}
