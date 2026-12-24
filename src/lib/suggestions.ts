import { shelfPrice } from "@/lib/price";
import { Product } from "@/types";

// Mientras no haya ventas para aprender, qué suele acompañar a cada categoría.
const GOES_WITH: Record<string, string[]> = {
  combos: ["bebidas", "descartables"],
  comida: ["bebidas", "descartables", "helados"],
  bebidas: ["snacks", "descartables", "golosinas"],
  snacks: ["bebidas", "golosinas"],
  golosinas: ["bebidas", "galletitas"],
  galletitas: ["bebidas", "golosinas"],
  helados: ["golosinas", "descartables"],
  almacen: ["limpieza", "galletitas"],
  limpieza: ["perfumeria", "almacen"],
  perfumeria: ["limpieza"],
  descartables: ["bebidas", "snacks"],
};

/**
 * Qué ofrecer con lo que ya está en el carrito: primero lo que otros llevaron
 * junto y después lo que acompaña a esas categorías. Nunca ofrece alcohol.
 */
export function suggestFor(
  inCart: string[],
  available: Product[],
  companions: Record<string, string[]>,
  max: number
): Product[] {
  const candidates = available.filter(
    (p) => !p.alcohol && p.retailPrice > 0 && !inCart.includes(p.id)
  );
  const categories = new Set(
    available
      .filter((p) => inCart.includes(p.id))
      .flatMap((p) => GOES_WITH[p.category] ?? [])
  );
  const together = new Set(inCart.flatMap((id) => companions[id] ?? []));
  return [
    ...new Set([
      ...[...together].flatMap(
        (id) => candidates.find((p) => p.id === id) ?? []
      ),
      // Uno por categoría, el más económico: suma sin cambiar la compra.
      ...[...categories].flatMap(
        (category) =>
          candidates
            .filter((p) => p.category === category)
            .sort((a, b) => shelfPrice(a).price - shelfPrice(b).price)[0] ?? []
      ),
    ]),
  ].slice(0, max);
}
