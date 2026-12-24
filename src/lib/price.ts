import { CartItem } from "@/types";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Con cuánto paga en efectivo y el vuelto, descontando lo reintegrado. */
export function cashSummary(order: {
  total: number;
  refundedAmount?: number;
  cashWith?: number;
}): string {
  if (order.cashWith === undefined) return "No dijo con cuánto paga";
  const change = order.cashWith - (order.total - (order.refundedAmount ?? 0));
  return change < 1
    ? "Paga justo"
    : `Paga con ${formatCurrency(order.cashWith)} · Vuelto: ${formatCurrency(change)}`;
}

export function isWholesale(
  item: Pick<CartItem, "quantity" | "wholesaleMinQty" | "unitPriceWholesale">
): boolean {
  return Boolean(
    item.unitPriceWholesale &&
    item.wholesaleMinQty &&
    item.quantity >= item.wholesaleMinQty
  );
}

export function unitPriceFor(
  item: Pick<
    CartItem,
    "quantity" | "wholesaleMinQty" | "unitPriceWholesale" | "unitPriceRetail"
  >
): number {
  return isWholesale(item)
    ? (item.unitPriceWholesale as number)
    : item.unitPriceRetail;
}

export function lineTotalFor(item: CartItem): number {
  return unitPriceFor(item) * item.quantity;
}
