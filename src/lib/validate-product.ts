import { ProductInput } from "@/types";

export function parseProductInput(body: unknown): ProductInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;

  if (typeof b.name !== "string" || !b.name.trim()) return null;
  if (typeof b.category !== "string" || !b.category.trim()) return null;
  const retailPrice = Number(b.retailPrice);
  if (!Number.isFinite(retailPrice) || retailPrice < 0) return null;

  let wholesalePrice: number | undefined;
  let wholesaleMinQty: number | undefined;
  if (
    b.wholesalePrice !== undefined &&
    b.wholesalePrice !== null &&
    b.wholesalePrice !== ""
  ) {
    const wp = Number(b.wholesalePrice);
    if (!Number.isFinite(wp) || wp < 0) return null;
    wholesalePrice = wp;
  }
  if (
    b.wholesaleMinQty !== undefined &&
    b.wholesaleMinQty !== null &&
    b.wholesaleMinQty !== ""
  ) {
    const wq = Number(b.wholesaleMinQty);
    if (!Number.isFinite(wq) || wq < 1) return null;
    wholesaleMinQty = wq;
  }

  let originalPrice: number | undefined;
  if (
    b.originalPrice !== undefined &&
    b.originalPrice !== null &&
    b.originalPrice !== ""
  ) {
    const op = Number(b.originalPrice);
    if (!Number.isFinite(op) || op < 0) return null;
    originalPrice = op;
  }

  // Sin precio se puede controlar el stock, pero no publicarlo en la tienda.
  const active = b.active === undefined ? true : Boolean(b.active);
  if (active && retailPrice === 0) return null;

  return {
    name: b.name.trim(),
    category: b.category.trim(),
    description: typeof b.description === "string" ? b.description.trim() : "",
    unit:
      typeof b.unit === "string" && b.unit.trim() ? b.unit.trim() : "unidad",
    retailPrice,
    wholesalePrice,
    wholesaleMinQty,
    featured: Boolean(b.featured),
    onSale: Boolean(b.onSale),
    originalPrice,
    active,
    alcohol: Boolean(b.alcohol),
  };
}
