import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import OrderTracking from "@/components/OrderTracking";
import { notFound } from "next/navigation";
import { getOrder } from "@/lib/orders";
import { syncPayment } from "@/lib/payments";
import {
  cashSummary,
  formatCurrency,
  pricingNote,
  netTotal,
} from "@/lib/price";
import { formatWanted } from "@/lib/business-day";
import { storeAddress } from "@/data/stores";
import { storeInfo } from "@/data/store-info";
import {
  substitutionPolicyLabel,
  substitutionPolicyShortLabel,
} from "@/lib/order-labels";

const paymentStatusLabel: Record<string, string> = {
  paid: "Pagado ✅",
  pending: "Pendiente de pago ⏳",
  failed: "Pago rechazado ❌",
  refunded: "Reintegrado 💸",
};

const deliveryLabel: Record<string, string> = {
  retiro: "Retiro en el local",
  envio: "Envío a domicilio",
};

const paymentMethodLabel: Record<string, string> = {
  mercadopago: "Mercado Pago",
  efectivo: "Efectivo al retirar/recibir",
  transferencia: "Transferencia bancaria",
};

const preparationNote: Record<string, string> = {
  falta: "no había",
  reemplazado: "va uno similar",
};

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    payment_id?: string;
    collection_id?: string;
  }>;
}) {
  const { id } = await params;
  let order = await getOrder(id);

  if (!order) {
    notFound();
  }

  // Respaldo para cuando el webhook de Mercado Pago no llega (por ejemplo,
  // en desarrollo local, donde MP no puede alcanzar localhost): al volver
  // de pagar, la propia URL de redirección trae el payment_id.
  if (order.paymentMethod === "mercadopago" && !order.mpPaymentId) {
    const sp = await searchParams;
    const paymentId = sp.payment_id ?? sp.collection_id;
    if (paymentId) {
      // La dirección la puede escribir cualquiera: el estado se le pregunta a
      // Mercado Pago, nunca se toma de ahí.
      await syncPayment(paymentId, order.id).catch((err) =>
        console.error("No se pudo consultar el pago", err)
      );
      order = await getOrder(id);
      if (!order) notFound();
    }
  }

  // Mientras se arma, lo que falta todavía puede cambiar.
  const prepared = ["listo", "en_camino", "entregado"].includes(order.status);
  const missing = prepared ? order.missingAmount : 0;

  const { preparation } = order;
  const mark = (productId: string) => preparation[productId] ?? "";

  const whatsappMessage = encodeURIComponent(
    `Hola! Quería confirmar mi pedido #${order.id}.`
  );

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-3xl border border-brand-yellow/15 bg-brand-black-soft p-6 md:p-8">
        <p className="text-sm text-brand-cream/60">Pedido</p>
        <h1 className="font-display text-2xl font-extrabold text-brand-yellow">
          #{order.id}
        </h1>
        <p className="mt-1 text-sm text-brand-cream/70">
          {paymentStatusLabel[order.paymentStatus]} ·{" "}
          {paymentMethodLabel[order.paymentMethod]}
        </p>

        {order.status !== "entregado" && order.status !== "cancelado" && (
          <AutoRefresh />
        )}
        <OrderTracking order={order} />

        <div className="mt-6 border-t border-brand-yellow/10 pt-4">
          <h2 className="font-display font-bold text-brand-cream">
            {deliveryLabel[order.deliveryMethod]}
          </h2>
          {order.wantedAt && (
            <p className="text-sm font-semibold text-brand-yellow">
              Para {formatWanted(order.wantedAt)}
            </p>
          )}
          {order.address && (
            <p className="text-sm text-brand-cream/70">{order.address}</p>
          )}
          {order.storeId && (
            <p className="text-sm text-brand-cream/70">
              {order.deliveryMethod === "retiro" ? "" : "Sale del local de "}
              {storeAddress(order.storeId)}
            </p>
          )}
        </div>

        <div className="mt-6 border-t border-brand-yellow/10 pt-4">
          <h2 className="font-display font-bold text-brand-cream">Detalle</h2>
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {order.items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-2">
                <span
                  className={
                    item.refunded
                      ? "text-brand-cream/40 line-through"
                      : "text-brand-cream/80"
                  }
                >
                  {item.quantity}× {item.name}
                  {pricingNote(item) && (
                    <span className="ml-1 text-xs text-brand-yellow">
                      ({pricingNote(item)})
                    </span>
                  )}
                  {prepared && preparationNote[mark(item.productId)] && (
                    <span className="ml-1 text-xs text-brand-yellow">
                      ({preparationNote[mark(item.productId)]})
                    </span>
                  )}
                  {item.ifMissing && (
                    <span className="block text-xs text-brand-cream/60">
                      Si falta: {substitutionPolicyShortLabel[item.ifMissing]}
                    </span>
                  )}
                  {item.refunded && (
                    <span className="ml-1 text-xs text-green-400 light:text-green-700">
                      (reintegrado)
                    </span>
                  )}
                </span>
                <span className="text-brand-cream/60">
                  {formatCurrency(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t border-brand-yellow/10 pt-3 text-sm">
            <div className="flex justify-between text-brand-cream/70">
              <span>Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discount && (
              <p className="text-green-400 light:text-green-700">
                Cupón {order.couponCode}: {formatCurrency(order.discount)}{" "}
                menos, ya descontado.
              </p>
            )}
            <div className="flex justify-between text-brand-cream/70">
              <span>Envío</span>
              <span>
                {order.deliveryFee === 0
                  ? "Gratis"
                  : formatCurrency(order.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between pt-2 font-display text-lg font-extrabold text-brand-yellow">
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
            {missing > 0 && (
              <>
                <div className="flex justify-between text-brand-cream/80">
                  <span>No había</span>
                  <span>−{formatCurrency(missing)}</span>
                </div>
                <div className="flex justify-between font-semibold text-brand-cream">
                  <span>Vas a pagar</span>
                  <span>{formatCurrency(netTotal(order))}</span>
                </div>
              </>
            )}
            {order.cashWith !== undefined && (
              <p className="text-brand-cream/80">
                {cashSummary({ ...order, missingAmount: missing })}
              </p>
            )}
            {order.refundedAmount > 0 && (
              <>
                <div className="flex justify-between text-green-400 light:text-green-700">
                  <span>Reintegrado</span>
                  <span>−{formatCurrency(order.refundedAmount)}</span>
                </div>
                <div className="flex justify-between font-semibold text-brand-cream">
                  <span>Total pagado</span>
                  <span>{formatCurrency(netTotal(order))}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 border-t border-brand-yellow/10 pt-4">
          <h2 className="font-display font-bold text-brand-cream">
            Si falta algún producto
          </h2>
          <p className="text-sm text-brand-cream/70">
            {substitutionPolicyLabel[order.substitutionPolicy]}
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href={`https://wa.me/${storeInfo.whatsappNumber}?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 rounded-full bg-[#25D366] py-3 text-center font-display font-bold text-brand-ink"
          >
            Avisar por WhatsApp
          </a>
          <Link
            href="/mis-pedidos"
            className="flex-1 rounded-full border border-brand-yellow/30 py-3 text-center font-display font-bold text-brand-cream hover:border-brand-yellow"
          >
            Ver mis pedidos
          </Link>
        </div>
      </div>
    </div>
  );
}
