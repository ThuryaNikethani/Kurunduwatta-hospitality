import Image from "next/image";
import { site } from "@/lib/site";
import { getAdminT } from "@/lib/i18n/admin-server";
import { AdminLanguageSwitch } from "./AdminLanguage";

// The frame for the staff sign-in pages (sign in, forgot password, new password): the villa
// photo with the logo on the left (computers), the form in a card on the right.
// title and intro arrive already translated.
export default async function AuthFrame({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  const t = await getAdminT();
  return (
    <section className="min-h-svh bg-mist lg:grid lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <Image src="/images/stays/full-villa-exterior-night.jpg" alt="" fill priority sizes="55vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/55 to-forest/20" />
        <div className="theme-dark relative flex h-full flex-col justify-between p-12 text-cream">
          <Image src="/images/logo-light.png" alt={site.name} width={160} height={84} className="h-16 w-auto self-start drop-shadow-[0_1px_3px_rgba(0,0,0,0.5)]" />
          <div className="max-w-md">
            <p className="eyebrow">{t("Staff area")}</p>
            <p className="mt-4 font-display text-5xl leading-tight">{t("Welcome back to {name}", { name: site.name })}</p>
            <p className="mt-4 text-cream/75">{t("Bookings, guests, orders and reports, all in one place.")}</p>
          </div>
        </div>
      </div>

      <div className="flex min-h-svh items-center justify-center px-4 py-12 lg:min-h-0">
        <div className="w-full max-w-md">
          <AdminLanguageSwitch className="mb-6 justify-end" />
          <Image src="/images/logo.png" alt={site.name} width={160} height={84} priority className="mx-auto mb-8 h-16 w-auto lg:hidden" />
          <div className="admin-main rounded-3xl border border-forest/10 bg-cream p-8 shadow-[0_1px_2px_rgb(19_40_27/0.04),0_24px_48px_-24px_rgb(19_40_27/0.3)] md:p-10">
            <h1 className="font-display text-4xl">{title}</h1>
            {intro && <div className="mt-2 text-sm text-muted">{intro}</div>}
            <div className="mt-8">{children}</div>
          </div>
          <p className="mt-6 text-center text-xs text-muted">
            © {new Date().getFullYear()} {site.name}
          </p>
        </div>
      </div>
    </section>
  );
}
