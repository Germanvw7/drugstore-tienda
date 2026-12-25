import { after } from "next/server";
import { transaction } from "@/lib/db";
import { getPayment, listPayments, PAY_WITHIN_MS } from "@/lib/mercadopago";
import {
  expireOrder,
  getOrder,
  listUnpaidOrders,
  setOrderPaid,
  setOrderPaymentStatus,
  setOrderStatus,
} from "@/lib/orders";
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

  const id = String(payment.id ?? paymentId);
  const revive = await transaction(async () => {
    const order = await getOrder(orderId);
    if (!order) return false;
    if (payment.status === "approved") {
      // Un pago ya reintegrado entero no vuelve a figurar como cobrado.
      if (order.paymentStatus === "refunded") return false;
      await setOrderPaid(orderId, id);
      return order.status === "cancelado" && Boolean(order.expiredAt);
    }
    if (order.paymentStatus === "paid") {
      // Otro intento, rechazado o pendiente, no deshace el que se cobró.
      if (order.mpPaymentId === id && payment.status === "refunded") {
        await setOrderPaymentStatus(orderId, "refunded");
      }
      return false;
    }
    if (order.paymentStatus !== "refunded") {
      const failed =
        payment.status === "rejected" || payment.status === "cancelled";
      await setOrderPaymentStatus(orderId, failed ? "failed" : "pending");
    }
    return false;
  });
  // Pagó justo cuando se cancelaba por falta de pago: el pedido sigue.
  if (revive) await setOrderStatus(orderId, "nuevo");
  after(() => notifyOrder(orderId));
}

// Un margen sobre el plazo para pagar, por si la confirmación se demora.
const RELEASE_AFTER_MS = PAY_WITHIN_MS + 10 * 60 * 1000;
const CHECK_EVERY_MS = 60 * 1000;
let lastCheck = 0;

/**
 * Cancela los pedidos de Mercado Pago que nadie pagó, y su mercadería vuelve
 * al stock. No hay un reloj aparte: se llama cuando alguien usa la tienda o el
 * panel. Antes de cancelar le pregunta a Mercado Pago, por si el pago entró y
 * el aviso no llegó; si no contesta, el pedido queda para la próxima.
 */
export async function releaseUnpaidOrders() {
  if (Date.now() - lastCheck < CHECK_EVERY_MS) return;
  lastCheck = Date.now();
  const before = new Date(Date.now() - RELEASE_AFTER_MS).toISOString();
  for (const order of await listUnpaidOrders(before)) {
    try {
      const payments = await listPayments(order.id);
      const approved = payments.find((p) => p.status === "approved");
      if (approved?.id) {
        await syncPayment(String(approved.id), order.id);
      } else if (
        !payments.some((p) =>
          ["pending", "in_process", "authorized"].includes(p.status ?? "")
        )
      ) {
        await expireOrder(order.id);
      }
    } catch (err) {
      console.error("No se pudo revisar un pedido sin pagar", order.id, err);
    }
  }
}
