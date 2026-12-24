import Link from "next/link";
import { notFound } from "next/navigation";
import AutoRefresh from "@/components/AutoRefresh";
import OrderChecklist from "@/components/equipo/OrderChecklist";
import PaymentNotice from "@/components/equipo/PaymentNotice";
import { formatDateTime, formatWanted } from "@/lib/business-day";
import { deliveryLabel } from "@/lib/order-labels";
import { getStaffOrder } from "@/lib/preparation";
import { requireStaff } from "@/lib/staff";
import { missingMessage, readyMessage, whatsappLink } from "@/lib/whatsapp";

export default async function StaffOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const staff = await requireStaff();
  const order = await getStaffOrder((await params).id, staff.storeId);
  if (!order) notFound();
  const toAsk = order.items.filter(
    (i) => i.mark === "falta" && i.ifMissing === "consultar"
  );

  return (
    <>
      <AutoRefresh />
      <Link href="/equipo/pedidos" className="text-sm text-brand-cream/60">
        ← Volver a pedidos
      </Link>
      <h1 className="mt-2 font-display text-2xl font-extrabold text-brand-cream">
        {order.customerName}
      </h1>
      <p className="text-sm text-brand-cream/60">
        Pedido #{order.id} · {formatDateTime(order.createdAt)}
        {order.preparedBy && ` · Lo arma ${order.preparedBy}`}
      </p>
      <div className="mt-3 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-4 text-sm">
        {order.wantedAt && (
          <p className="mb-1 font-semibold text-brand-cream">
            🕒 Para {formatWanted(order.wantedAt)}
          </p>
        )}
        <PaymentNotice order={order} />
        {order.hasAlcohol && (
          <p className="mt-2 rounded-lg bg-brand-red/15 px-3 py-2 font-semibold text-brand-cream">
            Lleva alcohol: pedí el DNI al entregar. Solo a mayores de 18 años.
          </p>
        )}
        <p className="mt-1 text-brand-cream/80">
          {deliveryLabel[order.deliveryMethod]}
          {order.address && `: ${order.address}`}
        </p>
        <p className="mt-1 text-brand-cream/80">
          Teléfono:{" "}
          <a
            href={`tel:${order.customerPhone.replace(/[^\d+]/g, "")}`}
            className="font-semibold text-brand-yellow underline"
          >
            {order.customerPhone}
          </a>
        </p>
        {order.notes && (
          <p className="mt-2 rounded-lg bg-brand-yellow/10 px-3 py-2 text-brand-cream">
            Nota del cliente: {order.notes}
          </p>
        )}
      </div>
      <Link
        href={`/equipo/pedidos/${order.id}/imprimir`}
        className="mt-3 inline-block text-sm font-semibold text-brand-yellow"
      >
        Imprimir el pedido →
      </Link>
      <OrderChecklist
        order={order}
        readyLink={whatsappLink(
          order.customerPhone,
          readyMessage(order, staff.storeId)
        )}
        missingLink={
          toAsk.length > 0
            ? whatsappLink(
                order.customerPhone,
                missingMessage(
                  order,
                  toAsk.map((i) => i.name)
                )
              )
            : null
        }
      />
    </>
  );
}
