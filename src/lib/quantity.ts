/** Hasta 3 decimales, para productos por kilo, sin restos de coma flotante. */
export function roundQty(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function formatQty(value: number): string {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 }).format(
    value
  );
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
