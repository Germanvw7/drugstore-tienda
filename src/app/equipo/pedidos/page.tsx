import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import PaymentNotice from "@/components/equipo/PaymentNotice";
import PushToggle from "@/components/PushToggle";
import { formatDateTime, formatWanted } from "@/lib/business-day";
import { deliveryLabel } from "@/lib/order-labels";
import { listStaffOrders } from "@/lib/preparation";
import { vapidKeys } from "@/lib/push";
import { requireStaff } from "@/lib/staff";
import { StaffOrder } from "@/types";

export const dynamic = "force-dynamic";

const groups: { status: StaffOrder["status"]; title: string }[] = [
  { status: "nuevo", title: "Para armar" },
  { status: "en_preparacion", title: "Armándose" },
  { status: "listo", title: "Listos para entregar" },
  { status: "en_camino", title: "En camino" },
];

export default async function StaffOrdersPage() {
  const staff = await requireStaff();
  const orders = await listStaffOrders(staff.storeId);

  return (
    <>
      <AutoRefresh />
      <h1 className="font-display text-2xl font-extrabold text-brand-cream">
        Pedidos
      </h1>
      <PushToggle area="equipo" publicKey={(await vapidKeys()).publicKey} />
      {orders.length === 0 && (
        <p className="mt-6 text-brand-cream/60">
          No hay pedidos pendientes. Los nuevos aparecen acá solos.
        </p>
      )}
      {groups.map(({ status, title }) => {
        const inGroup = orders.filter((o) => o.status === status);
        if (inGroup.length === 0) return null;
        return (
          <section key={status} className="mt-6">
            <h2 className="font-display text-lg font-bold text-brand-yellow">
              {title} ({inGroup.length})
            </h2>
            <ul className="mt-2 flex flex-col gap-3">
              {inGroup.map((o) => {
                const done = o.items.filter((i) => i.mark).length;
                return (
                  <li key={o.id}>
                    <Link
                      href={`/equipo/pedidos/${o.id}`}
                      className="block rounded-2xl border border-brand-yellow/20 bg-brand-black-soft p-4 text-sm"
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <strong className="text-base text-brand-cream">
                          {o.customerName}
                        </strong>
                        <span className="shrink-0 text-brand-cream/60">
                          {formatDateTime(o.createdAt)}
                        </span>
                      </span>
                      <span className="mt-1 block text-brand-cream/70">
                        {deliveryLabel[o.deliveryMethod]} ·{" "}
                        {o.items.length === 1
                          ? "1 producto"
                          : `${o.items.length} productos`}
                        {status === "en_preparacion" &&
                          ` · ${done} de ${o.items.length} marcados`}
                      </span>
                      {o.wantedAt && (
                        <span className="mt-1 block font-semibold text-brand-cream">
                          🕒 Para {formatWanted(o.wantedAt)}
                        </span>
                      )}
                      <PaymentNotice order={o} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
