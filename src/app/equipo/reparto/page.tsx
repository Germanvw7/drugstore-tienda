import AutoRefresh from "@/components/AutoRefresh";
import DeliveryCard from "@/components/equipo/DeliveryCard";
import { listStaffOrders } from "@/lib/preparation";
import { requireStaff } from "@/lib/staff";
import { onTheWayMessage, whatsappLink } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function DeliveriesPage() {
  const staff = await requireStaff();
  const deliveries = (await listStaffOrders(staff.storeId)).filter(
    (o) => o.deliveryMethod === "envio"
  );
  const groups = [
    { status: "en_camino", title: "En camino" },
    { status: "listo", title: "Para llevar" },
  ].map((g) => ({
    ...g,
    orders: deliveries.filter((o) => o.status === g.status),
  }));
  const packing = deliveries.filter(
    (o) => o.status === "nuevo" || o.status === "en_preparacion"
  ).length;

  return (
    <>
      <AutoRefresh />
      <h1 className="font-display text-2xl font-extrabold text-brand-cream">
        Reparto
      </h1>
      {packing > 0 && (
        <p className="mt-1 text-sm text-brand-cream/70">
          {packing === 1
            ? "Hay 1 envío más que falta armar."
            : `Hay ${packing} envíos más que falta armar.`}
        </p>
      )}
      {groups.every((g) => g.orders.length === 0) && (
        <p className="mt-6 text-brand-cream/60">
          No hay envíos para llevar. Aparecen acá cuando el pedido está listo.
        </p>
      )}
      {groups
        .filter((g) => g.orders.length > 0)
        .map(({ status, title, orders }) => (
          <section key={status} className="mt-6">
            <h2 className="font-display text-lg font-bold text-brand-yellow">
              {title} ({orders.length})
            </h2>
            <ul className="mt-2 flex flex-col gap-3">
              {orders.map((order) => (
                <DeliveryCard
                  key={order.id}
                  order={order}
                  onTheWayLink={whatsappLink(
                    order.customerPhone,
                    onTheWayMessage(order)
                  )}
                />
              ))}
            </ul>
          </section>
        ))}
    </>
  );
}
