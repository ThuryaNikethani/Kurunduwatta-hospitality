import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { boardOrders, getPosSettings, posSettingsChange } from "@/lib/folio";
import { getStays } from "@/lib/cms";
import Container from "@/components/ui/Container";
import AdminNav from "@/components/admin/AdminNav";
import OrdersBoard from "@/components/pos/OrdersBoard";
import ServiceChargeSetting from "@/components/pos/ServiceChargeSetting";

export const metadata: Metadata = { title: "Guest orders", robots: { index: false } };

// Staff: orders from guests' QR codes and the cashier. Accept to add them to the room bill.
export default async function OrdersPage() {
  if (!(await getAdmin())) redirect("/admin/login");
  const [orders, stays, settings, change] = await Promise.all([boardOrders(), getStays(), getPosSettings(), posSettingsChange()]);
  const changed = change
    ? `Last changed by ${change.updatedBy} on ${new Date(change.updatedAt).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" })}.`
    : null;

  return (
    <section className="min-h-svh bg-mist pt-32 pb-24">
      <Container>
        <h1 className="font-display text-5xl">Guest orders</h1>
        <p className="mt-2 mb-8 text-sm text-muted">
          Orders from guests&apos; QR codes appear here. Accept an order to add it to the guest&apos;s room bill - the guest is emailed. To add something for a
          guest at the cashier, open their bill from{" "}
          <Link href="/admin/pos/guests" className="text-leaf-deep underline">
            Guests staying now
          </Link>
          .
        </p>
        <AdminNav />
        <ServiceChargeSetting initial={settings} changed={changed} />
        <OrdersBoard initial={orders} stayNames={Object.fromEntries(stays.map((s) => [s.slug, s.name]))} />
      </Container>
    </section>
  );
}
