import { StockSection, StoreProduct, Supplier } from "@/types";

export const sectionLabel: Record<StockSection, string> = {
  mercaderia: "Mercadería",
  descartables: "Descartables",
};

export const sections: StockSection[] = ["mercaderia", "descartables"];

export function sectionOf(category: string): StockSection {
  return category === "descartables" ? "descartables" : "mercaderia";
}

/** Si está por debajo del mínimo que le pusieron. */
export function isLow(p: StoreProduct): boolean {
  return p.stock !== null && p.minStock !== null && p.stock < p.minStock;
}

/** Los que traen alguno de esos productos, o todavía no se sabe qué traen. */
export function suppliersOf(
  suppliers: Supplier[],
  productIds: Set<string>
): Supplier[] {
  return suppliers.filter(
    (s) =>
      s.productIds.length === 0 || s.productIds.some((id) => productIds.has(id))
  );
}
