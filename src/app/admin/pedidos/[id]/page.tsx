import { notFound } from "next/navigation";
import Link from "next/link";
import { formatDateTime, formatWanted } from "@/lib/business-day";
import { getOrder } from "@/lib/orders";
import { storeAddress } from "@/data/stores";
import { deliveryLabel, substitutionPolicyLabel } from "@/lib/order-labels";
import OrderStatusPanel from "@/components/admin/OrderStatusPanel";
import WhatsAppLink from "@/components/WhatsAppLink";
import { netTotal } from "@/lib/price";
import { readyMessage, whatsappLink } from "@/lib/whatsapp";
import AdminOrderItemsCard from "@/components/admin/AdminOrderItemsCard";

const substitutionBannerClass: Record<string, string> = {
  reemplazar:
    "border-blue-500/30 bg-blue-500/10 text-blue-300 light:text-blue-700",
  consultar:
    "border-yellow-500/30 bg-yellow-500/10 text-yellow-300 light:text-yellow-700",
  no_reemplazar:
    "border-red-500/30 bg-red-500/10 text-red-300 light:text-red-700",
};

const substitutionIcon: Record<string, string> = {
  reemplazar: "🔄",
  consultar: "💬",
  no_reemplazar: "🚫",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrder(id);

  if (!order) {
    notFound();
  }

  const readyLink =
    order.status === "listo" && order.storeId
      ? whatsappLink(
          order.customerPhone,
          readyMessage({ ...order, total: netTotal(order) }, order.storeId)
        )
      : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/admin/pedidos"
        className="text-sm text-brand-cream/60 hover:text-brand-cream"
      >
        ← Volver a pedidos
      </Link>

      <h1 className="mt-2 font-display text-2xl font-extrabold text-brand-yellow">
        Pedido #{order.id}
      </h1>
      <p className="text-sm text-brand-cream/60">
        {formatDateTime(order.createdAt)}
        {order.storeId && ` · 📍 ${storeAddress(order.storeId)}`}
      </p>
      <Link
        href={`/admin/pedidos/${order.id}/imprimir`}
        className="mt-2 inline-block text-sm font-semibold text-brand-yellow"
      >
        Imprimir el pedido →
      </Link>

      <div
        className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${substitutionBannerClass[order.substitutionPolicy]}`}
      >
        <span>{substitutionIcon[order.substitutionPolicy]}</span>
        <span>
          Si falta un producto:{" "}
          {substitutionPolicyLabel[order.substitutionPolicy]}
        </span>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5">
            <h2 className="font-display font-bold text-brand-cream">Cliente</h2>
            <p className="mt-2 text-brand-cream/80">{order.customerName}</p>
            <p className="text-brand-cream/60">{order.customerPhone}</p>
            {order.customerEmail && (
              <p className="text-brand-cream/60">{order.customerEmail}</p>
            )}
            {readyLink && (
              <div className="mt-3">
                <WhatsAppLink href={readyLink}>
                  Avisarle por WhatsApp que está listo
                </WhatsAppLink>
              </div>
            )}

            <div className="mt-4 border-t border-brand-yellow/10 pt-4">
              <p className="font-semibold text-brand-cream">
                {deliveryLabel[order.deliveryMethod]}
              </p>
              {order.wantedAt && (
                <p className="font-semibold text-brand-yellow">
                  Para {formatWanted(order.wantedAt)}
                </p>
              )}
              {order.address && (
                <p className="text-brand-cream/60">{order.address}</p>
              )}
            </div>

            {order.notes && (
              <div className="mt-4 border-t border-brand-yellow/10 pt-4">
                <p className="text-sm font-semibold text-brand-cream/80">
                  Notas
                </p>
                <p className="text-brand-cream/60">{order.notes}</p>
              </div>
            )}
          </div>

          <AdminOrderItemsCard order={order} />
        </div>

        <OrderStatusPanel order={order} />
      </div>
    </div>
  );
}
