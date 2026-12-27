import SectionTabs from "@/components/admin/SectionTabs";
import { sectionLinks } from "@/lib/sections";
import { StockSection } from "@/types";

/** Las pantallas de Control de stock o las de Descartables. */
export default function StockTabs({ section }: { section: StockSection }) {
  const links = sectionLinks[section];
  return (
    <SectionTabs
      label={
        section === "descartables"
          ? "Stock de descartables"
          : "Secciones de control de stock"
      }
      tabs={[
        { href: links.products, label: "Productos" },
        { href: links.expirations, label: "Vencimientos" },
        { href: links.purchases, label: "Encargos" },
        { href: links.suppliers, label: "Proveedores" },
        { href: links.waited, label: "Piden y no hay" },
      ]}
    />
  );
}
