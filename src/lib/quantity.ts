/** Hasta 3 decimales, para productos por kilo, sin restos de coma flotante. */
export function roundQty(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function formatQty(value: number): string {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 }).format(
    value
  );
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
