import { CartItem, Order, Product } from "@/types";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Descuento de una oferta con precio anterior; 0 si no corresponde. */
export function discountPercent(
  product: Pick<Product, "onSale" | "originalPrice" | "retailPrice">
): number {
  const { onSale, originalPrice, retailPrice } = product;
  if (!onSale || !originalPrice || originalPrice <= retailPrice) return 0;
  return Math.round((1 - retailPrice / originalPrice) * 100);
}

/** Lo que se cobra: el total sin lo que faltó ni lo reintegrado. */
export function netTotal(order: {
  total: number;
  refundedAmount?: number;
  missingAmount?: number;
}): number {
  return order.total - (order.missingAmount ?? 0) - (order.refundedAmount ?? 0);
}

/** Plata ya cobrada que hay que devolver: por lo que faltó o por cancelarse. */
export function refundDue(
  order: Pick<
    Order,
    | "status"
    | "paymentStatus"
    | "total"
    | "missingAmount"
    | "refundedAmount"
    | "items"
    | "preparation"
  >
): number {
  if (order.paymentStatus !== "paid") return 0;
  if (order.status === "cancelado") return netTotal(order);
  // Lo que faltó antes de cobrar ya se descontó.
  if (order.missingAmount > 0) return 0;
  return order.items
    .filter((i) => order.preparation[i.productId] === "falta" && !i.refunded)
    .reduce((sum, i) => sum + i.lineTotal, 0);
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
