import { Order } from "@/types";

export const paymentStatusLabel: Record<string, string> = {
  paid: "Pagado",
  pending: "Pendiente de pago",
  failed: "Pago rechazado",
  refunded: "Reintegrado",
};

export const deliveryLabel: Record<string, string> = {
  retiro: "Retiro en el local",
  envio: "Envío a domicilio",
};

export const paymentMethodLabel: Record<string, string> = {
  mercadopago: "Mercado Pago",
  efectivo: "Efectivo al retirar/recibir",
  transferencia: "Transferencia bancaria",
};

export const orderStatusLabel: Record<string, string> = {
  nuevo: "Nuevo",
  en_preparacion: "En preparación",
  listo: "Listo",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export const orderStatusOrder = [
  "nuevo",
  "en_preparacion",
  "listo",
  "entregado",
  "cancelado",
] as const;

export const substitutionPolicyLabel: Record<string, string> = {
  reemplazar: "Reemplazar por uno similar (a criterio del local)",
  no_reemplazar: "No reemplazar (sacarlo del pedido)",
  consultar: "Consultarme por WhatsApp antes de reemplazar",
};

export const substitutionPolicyShortLabel: Record<string, string> = {
  reemplazar: "Reemplazar a criterio del local",
  no_reemplazar: "No reemplazar",
  consultar: "Consultar por WhatsApp",
};

export const AWAITING_PAYMENT = "Falta confirmar el pago";

/** Cómo le contamos al cliente en qué está su pedido. */
export function trackingLabel(
  order: Pick<
    Order,
    "status" | "deliveryMethod" | "paymentMethod" | "paymentStatus"
  >
): string {
  if (order.status === "nuevo") {
    const unpaid =
      order.paymentMethod === "mercadopago" &&
      (order.paymentStatus === "pending" || order.paymentStatus === "failed");
    return unpaid ? AWAITING_PAYMENT : "Recibido";
  }
  if (order.status === "listo") {
    return order.deliveryMethod === "retiro"
      ? "Listo para retirar"
      : "Listo para enviar";
  }
  return orderStatusLabel[order.status];
}
