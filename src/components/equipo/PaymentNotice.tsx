import { formatCurrency } from "@/lib/price";
import { StaffOrder } from "@/types";

/** Si ya está pago, si hay que cobrar o si conviene esperar. */
export default function PaymentNotice({ order }: { order: StaffOrder }) {
  if (order.paymentStatus === "paid") {
    return (
      <p className="font-semibold text-green-400 light:text-green-700">
        Ya está pago
      </p>
    );
  }
  if (order.paymentStatus === "refunded") {
    return (
      <p className="font-semibold text-brand-red">
        Se devolvió la plata: consultá antes de entregar
      </p>
    );
  }
  if (order.paymentMethod === "mercadopago") {
    return (
      <p className="font-semibold text-brand-red">
        Pago de Mercado Pago sin confirmar: esperá para armarlo
      </p>
    );
  }
  return (
    <p className="font-semibold text-brand-yellow">
      {order.paymentMethod === "efectivo"
        ? `Cobrar ${formatCurrency(order.total)} en efectivo`
        : `Transferencia de ${formatCurrency(order.total)}: confirmá que llegó`}
    </p>
  );
}
