import { after } from "next/server";
import { getPayment } from "@/lib/mercadopago";
import { setOrderPaymentId, setOrderPaymentStatus } from "@/lib/orders";
import { notifyOrder } from "@/lib/push";

/**
 * Le pregunta a Mercado Pago por un pago y actualiza su pedido. El número de
 * pago puede venir de cualquiera, así que lo que vale es lo que contesta
 * Mercado Pago. Con `expectedOrderId`, ignora los pagos de otro pedido.
 */
export async function syncPayment(paymentId: string, expectedOrderId?: string) {
  const payment = await getPayment(paymentId);
  // Al crear la preferencia seteamos external_reference = id del pedido.
  const orderId = payment.external_reference;
  if (!orderId || (expectedOrderId && orderId !== expectedOrderId)) return;

  await setOrderPaymentStatus(
    orderId,
    payment.status === "approved"
      ? "paid"
      : payment.status === "rejected"
        ? "failed"
        : "pending"
  );
  if (payment.id) await setOrderPaymentId(orderId, String(payment.id));
  after(() => notifyOrder(orderId));
}
