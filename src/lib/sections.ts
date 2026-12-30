import { StockSection, StoreProduct, Supplier } from "@/types";

export const sectionLabel: Record<StockSection, string> = {
  mercaderia: "Mercadería",
  descartables: "Descartables",
};

export const sections: StockSection[] = ["mercaderia", "descartables"];

/** Cada sección tiene sus propias pantallas en el panel. */
export const sectionLinks = {
  mercaderia: {
    products: "/admin/stock",
    expirations: "/admin/stock/vencimientos",
    purchases: "/admin/encargos",
    suppliers: "/admin/encargos/proveedores",
    waited: "/admin/stock/avisos",
  },
  descartables: {
    products: "/admin/descartables",
    expirations: "/admin/descartables/vencimientos",
    purchases: "/admin/descartables/encargos",
    suppliers: "/admin/descartables/proveedores",
    waited: "/admin/descartables/avisos",
  },
} satisfies Record<StockSection, Record<string, string>>;

export type SectionScreen = keyof (typeof sectionLinks)["mercaderia"];

/** A dónde lleva un aviso: a su parte, o a "Hoy" si hay de las dos. */
export function screenFor(
  items: { section: StockSection }[],
  screen: SectionScreen
): string {
  const [first] = items;
  return first && items.every((i) => i.section === first.section)
    ? sectionLinks[first.section][screen]
    : "/admin";
}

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
