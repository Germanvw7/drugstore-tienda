import { CartItem } from "@/types";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount);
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
