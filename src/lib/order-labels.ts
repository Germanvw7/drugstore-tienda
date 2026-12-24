import { Order, SalePayment } from "@/types";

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

/** Cómo se cobra en el mostrador, primero lo más usado. */
export const salePayments: { id: SalePayment; label: string }[] = [
  { id: "efectivo", label: "Efectivo" },
  { id: "mercadopago", label: "Mercado Pago" },
  { id: "transferencia", label: "Transferencia" },
  { id: "tarjeta", label: "Tarjeta" },
];

export function isSalePayment(value: unknown): value is SalePayment {
  return salePayments.some((p) => p.id === value);
}

export const orderStatusLabel: Record<string, string> = {
  nuevo: "Nuevo",
  en_preparacion: "En preparación",
  listo: "Listo",
  en_camino: "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export const orderStatusOrder = [
  "nuevo",
  "en_preparacion",
  "listo",
  "en_camino",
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

type Tracked = Pick<
  Order,
  "status" | "deliveryMethod" | "paymentMethod" | "paymentStatus"
>;

/** Eligió Mercado Pago y todavía no se confirmó el pago. */
export function awaitsPayment(order: Tracked): boolean {
  return (
    order.status === "nuevo" &&
    order.paymentMethod === "mercadopago" &&
    (order.paymentStatus === "pending" || order.paymentStatus === "failed")
  );
}

/** Lo pidió para una hora a la que todavía falta: no está esperando. */
export function isForLater(order: Pick<Order, "wantedAt">): boolean {
  return Boolean(order.wantedAt && Date.parse(order.wantedAt) > Date.now());
}

/** Cómo le contamos al cliente en qué está su pedido. */
export function trackingLabel(order: Tracked): string {
  if (awaitsPayment(order)) return "Falta confirmar el pago";
  if (order.status === "nuevo") return "Recibido";
  if (order.status === "listo") {
    return order.deliveryMethod === "retiro"
      ? "Listo para retirar"
      : "Listo para enviar";
  }
  return orderStatusLabel[order.status];
}
