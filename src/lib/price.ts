import { CartItem } from "@/types";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Lo que se cobra: el total sin lo que faltó ni lo reintegrado. */
export function netTotal(order: {
  total: number;
  refundedAmount?: number;
  missingAmount?: number;
}): number {
  return order.total - (order.missingAmount ?? 0) - (order.refundedAmount ?? 0);
}

/** Con cuánto paga en efectivo y el vuelto, sobre lo que se cobra. */
export function cashSummary(order: {
  total: number;
  refundedAmount?: number;
  missingAmount?: number;
  cashWith?: number;
}): string {
  if (order.cashWith === undefined) return "No dijo con cuánto paga";
  const change = order.cashWith - netTotal(order);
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
