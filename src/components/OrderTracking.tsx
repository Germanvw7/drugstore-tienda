import { awaitsPayment, trackingLabel } from "@/lib/order-labels";
import { Order } from "@/types";

const ALL_STEPS = [
  "nuevo",
  "en_preparacion",
  "listo",
  "en_camino",
  "entregado",
] as const;

/** Los pasos del pedido, a medida que el local los marca. */
export default function OrderTracking({ order }: { order: Order }) {
  if (order.status === "cancelado") {
    return (
      <p className="mt-6 rounded-xl border border-brand-red/40 bg-brand-red/10 p-4 font-semibold text-brand-cream">
        {order.expiredAt
          ? "Este pedido se canceló porque no recibimos el pago a tiempo. Podés volver a pedirlo desde Mis pedidos."
          : "Este pedido se canceló. Si tenés dudas, escribinos por WhatsApp."}
      </p>
    );
  }

  const steps = ALL_STEPS.filter(
    (s) => s !== "en_camino" || order.deliveryMethod === "envio"
  );
  const current = steps.indexOf(order.status);
  const awaitingPayment = awaitsPayment(order);
  return (
    <ol aria-label="Seguimiento del pedido" className="mt-6">
      {steps.map((status, i) => {
        const reached = i <= current && !awaitingPayment;
        return (
          <li
            key={status}
            aria-current={i === current ? "step" : undefined}
            className="relative flex items-center gap-3 pb-4 last:pb-0"
          >
            {i < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 ${
                  i < current ? "bg-brand-yellow" : "bg-brand-cream/20"
                }`}
              />
            )}
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                reached
                  ? "border-brand-yellow bg-brand-yellow text-brand-ink"
                  : "border-brand-cream/20"
              }`}
            >
              {reached && "✓"}
            </span>
            <span
              className={
                i === current
                  ? "font-display text-lg font-bold text-brand-cream"
                  : reached
                    ? "text-brand-cream/80"
                    : "text-brand-cream/50"
              }
            >
              {/* Pasado el primer paso, ya no importa si faltaba el pago. */}
              {i < current && status === "nuevo"
                ? "Recibido"
                : trackingLabel({ ...order, status })}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
