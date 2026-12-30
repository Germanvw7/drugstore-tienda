/** Hasta 3 decimales, para productos por kilo, sin restos de coma flotante. */
export function roundQty(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function formatQty(value: number): string {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 }).format(
    value
  );
}

type Counting = { countByBox: boolean; unitsPerBox?: number | null };

/** El stock como lo cuentan: "12", o "20 cajas y 3 unidades". */
export function stockLabel(
  quantity: number,
  { countByBox, unitsPerBox }: Counting
): string {
  if (!countByBox || !unitsPerBox) return formatQty(quantity);
  const total = Math.abs(quantity);
  // El margen es por los restos de coma flotante de los productos por kilo.
  const boxes = Math.floor(total / unitsPerBox + 1e-9);
  const loose = roundQty(total - boxes * unitsPerBox);
  const looseLabel = `${formatQty(loose)} ${loose === 1 ? "unidad" : "unidades"}`;
  const boxLabel = `${formatQty(boxes)} ${boxes === 1 ? "caja" : "cajas"}`;
  const label =
    loose <= 0
      ? boxLabel
      : boxes === 0
        ? looseLabel
        : `${boxLabel} y ${looseLabel}`;
  return quantity < 0 ? `-${label}` : label;
}

/** Lo encargado, delante del nombre: "10 cajas de 24 de" o "240 ×". */
export function orderedLabel(item: {
  quantity: number;
  unitsPerBox?: number;
}): string {
  if (!item.unitsPerBox) return `${formatQty(item.quantity)} ×`;
  const count = roundQty(item.quantity / item.unitsPerBox);
  const size =
    item.unitsPerBox === 1 ? "" : ` de ${formatQty(item.unitsPerBox)}`;
  return `${formatQty(count)} ${count === 1 ? "caja" : "cajas"}${size} de`;
}

/** Lo que dice el aviso de mínimo: "Hay menos de 5 cajas de pizza". */
export function lowStockMessage(
  minStock: number,
  product: Counting & { name: string; alertName?: string | null }
): string {
  const name = product.alertName || `de "${product.name}"`;
  const label = stockLabel(minStock, product);
  // "5 cajas de alfajores", y "5 cajas de pizza" si el nombre ya decía cajas.
  return product.countByBox && product.unitsPerBox && product.alertName
    ? `Hay menos de ${label} de ${name.replace(/^cajas? de /i, "")}`
    : `Hay menos de ${label} ${name}`;
}

/** Lee "10 cajas de 24" de la API; null si alguno de los dos no sirve. */
export function parseBoxes(
  value: unknown
): { count: number; units: number } | null {
  const boxes = value as { count?: unknown; units?: unknown } | null;
  const count = parseQty(boxes?.count, "positive");
  const units = parseQty(boxes?.units, "positive");
  if (count === null || units === null || count * units > 1_000_000)
    return null;
  return { count, units };
}

/** Lee una cantidad que llega por la API; null si no es un número válido. */
export function parseQty(
  value: unknown,
  min: "zero" | "positive"
): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const qty = roundQty(value);
  if (qty > 1_000_000) return null;
  return (min === "zero" ? qty >= 0 : qty > 0) ? qty : null;
}

/** "1 pedido", "3 pedidos". */
export function countLabel(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
