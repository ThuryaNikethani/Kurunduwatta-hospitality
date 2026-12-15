import type { Metadata } from "next";
import { getAdminI18n, getAdminT } from "@/lib/i18n/admin-server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { boardOrders, getPosSettings, posSettingsChange } from "@/lib/folio";
import { getStays } from "@/lib/cms";
import Container from "@/components/ui/Container";
import OrdersBoard from "@/components/pos/OrdersBoard";
import ServiceChargeSetting from "@/components/pos/ServiceChargeSetting";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAdminT())("Guest orders"), robots: { index: false } };
}

// Staff: orders from guests' QR codes and the cashier. Accept to add them to the room bill.
export default async function OrdersPage() {
  if (!(await getAdmin())) redirect("/admin/login");
  const { t, locale } = await getAdminI18n();
  const [orders, stays, settings, change] = await Promise.all([boardOrders(), getStays(), getPosSettings(), posSettingsChange()]);
  const changed = change
    ? t("Last changed by {name} on {date}.", {
        name: change.updatedBy,
        date: new Date(change.updatedAt).toLocaleString(locale, { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" }),
      })
    : null;

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">{t("Guest orders")}</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          {t("Orders from guests' QR codes appear here. Accept an order to add it to the guest's room bill - the guest is emailed. To add something for a guest at the cashier, open their bill from")}{" "}
          <Link href="/admin/pos/guests" className="text-leaf-deep underline">
            {t("Guests staying now")}
          </Link>
          .
        </p>
        <ServiceChargeSetting initial={settings} changed={changed} />
        <OrdersBoard initial={orders} stayNames={Object.fromEntries(stays.map((s) => [s.slug, s.name]))} />
      </Container>
    </section>
  );
}
