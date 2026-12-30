import {
  CartItem,
  CouponTerms,
  Order,
  OrderItem,
  PricingMode,
  Product,
  Promo,
} from "@/types";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Cuántas unidades iguales hay que llevar para que una salga gratis. */
const FREE_EVERY = { "3x2": 3, "2x1": 2 };

export function promoLabel(promo: Promo): string {
  return typeof promo === "number" ? `${promo}% OFF` : promo;
}

type Priced = Pick<
  CartItem,
  | "quantity"
  | "unitPriceRetail"
  | "unitPriceWholesale"
  | "wholesaleMinQty"
  | "promo"
>;

/**
 * Precio de una cantidad de un producto. La oferta y el mayorista no se suman:
 * se cobra lo que más le conviene al cliente. Con 3x2 y 2x1 el precio por
 * unidad es el de lista y la rebaja está en el total.
 */
export function priceLine(item: Priced): {
  unitPrice: number;
  total: number;
  mode: PricingMode;
} {
  const { quantity, unitPriceRetail, unitPriceWholesale, promo } = item;
  const at = (mode: PricingMode, unitPrice: number, charged = quantity) => ({
    unitPrice,
    total: Math.round(unitPrice * charged * 100) / 100,
    mode,
  });

  const options = [at("retail", unitPriceRetail)];
  if (
    unitPriceWholesale &&
    item.wholesaleMinQty &&
    quantity >= item.wholesaleMinQty
  ) {
    options.push(at("wholesale", unitPriceWholesale));
  }
  if (typeof promo === "number") {
    const discounted = Math.round(unitPriceRetail * (1 - promo / 100));
    options.push(at("promo", Math.max(1, discounted)));
  } else if (promo) {
    const free = Math.floor(quantity / FREE_EVERY[promo]);
    options.push(at("promo", unitPriceRetail, quantity - free));
  }
  return options.reduce((best, o) => (o.total < best.total ? o : best));
}

/** Los datos de precio de un producto, para una cantidad. */
export function pricedProduct(product: Product, quantity: number): Priced {
  return {
    quantity,
    unitPriceRetail: product.retailPrice,
    unitPriceWholesale: product.wholesalePrice,
    wholesaleMinQty: product.wholesaleMinQty,
    promo: product.promo,
  };
}

/** Lo que rebaja un cupón, para mostrarlo. */
export function couponLabel({ percent, amount }: CouponTerms): string {
  return percent
    ? `${percent}% de descuento`
    : `${formatCurrency(amount!)} menos`;
}

/**
 * Reparte lo que rebaja un cupón entre los productos, para que un faltante o
 * una devolución usen lo que de verdad se cobró. No se suma con ofertas ni con
 * el mayorista. `missing` es lo que falta para la compra mínima.
 */
export function applyCoupon(
  coupon: CouponTerms,
  lines: { total: number; mode: PricingMode; onSale?: boolean }[]
): { discounts: number[]; discount: number; missing: number } {
  const base = lines.map((l) =>
    l.mode === "retail" && !l.onSale ? l.total : 0
  );
  const eligible = base.reduce((sum, total) => sum + total, 0);
  const missing = Math.max(0, coupon.minTotal - eligible);
  if (missing > 0 || eligible === 0) {
    return { discounts: lines.map(() => 0), discount: 0, missing };
  }
  const discount = Math.floor(
    coupon.percent ? (eligible * coupon.percent) / 100 : coupon.amount!
  );
  const discounts = base.map((total) =>
    Math.floor((discount * total) / eligible)
  );
  // Los pesos que se pierden al redondear van al producto más caro.
  discounts[base.indexOf(Math.max(...base))] +=
    discount - discounts.reduce((sum, d) => sum + d, 0);
  return { discounts, discount, missing };
}

/** Precio de una unidad en la tienda, el de antes y el cartel de la oferta. */
export function shelfPrice(product: Product): {
  price: number;
  before?: number;
  label?: string;
} {
  const { promo, retailPrice, onSale, originalPrice } = product;
  const price =
    typeof promo === "number"
      ? priceLine({ quantity: 1, unitPriceRetail: retailPrice, promo })
          .unitPrice
      : retailPrice;
  const before = Math.max(retailPrice, (onSale && originalPrice) || 0);
  const isLower = before > price;
  return {
    price,
    before: isLower ? before : undefined,
    label:
      typeof promo === "string"
        ? promo
        : isLower
          ? `-${Math.round((1 - price / before) * 100)}% OFF`
          : undefined,
  };
}

export function isOnOffer(product: Product): boolean {
  return product.onSale || product.promo !== undefined;
}

/** Por qué un producto se cobró distinto del precio de lista. */
export function pricingNote(
  item: Pick<OrderItem, "pricingMode" | "promo">
): string | null {
  if (item.pricingMode === "wholesale") return "mayorista";
  if (item.pricingMode === "promo" && item.promo) return promoLabel(item.promo);
  return null;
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
