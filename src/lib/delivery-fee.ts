import { formatCurrency } from "@/lib/price";
import { DeliverySettings } from "@/types";

/** Lo que cuesta el envío; null si falta elegir el barrio. */
export function deliveryFeeFor(
  { fee, freeFrom, zones }: DeliverySettings,
  subtotal: number,
  zone?: string
): number | null {
  const chosen = zones.find((z) => z.name === zone);
  if (zones.length > 0 && !chosen) return null;
  if (freeFrom !== null && subtotal >= freeFrom) return 0;
  return chosen ? chosen.fee : fee;
}

/** "$ 1.500 · gratis desde $ 20.000 · mínimo $ 3.000". */
export function deliverySummary({
  fee,
  freeFrom,
  minTotal,
  zones,
}: DeliverySettings): string {
  const cheapest = Math.min(...zones.map((z) => z.fee));
  const price = zones.length > 0 ? cheapest : fee;
  const varies = zones.some((z) => z.fee !== cheapest);
  return [
    price === 0 && !varies
      ? "Gratis"
      : `${varies ? "Desde " : ""}${formatCurrency(price)}`,
    freeFrom !== null && `gratis desde ${formatCurrency(freeFrom)}`,
    minTotal > 0 && `mínimo ${formatCurrency(minTotal)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Cuánto le falta al carrito para el envío gratis; null si no aplica. */
export function freeDeliveryNote(
  { enabled, freeFrom }: DeliverySettings,
  subtotal: number
): string | null {
  if (!enabled || freeFrom === null || subtotal === 0) return null;
  return subtotal >= freeFrom
    ? "¡Tenés envío gratis!"
    : `Te faltan ${formatCurrency(freeFrom - subtotal)} para el envío gratis`;
}
