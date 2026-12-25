import SectionTabs from "@/components/admin/SectionTabs";
import { StockSection } from "@/types";

const all = [
  { href: "/admin/stock", label: "Productos" },
  { href: "/admin/stock/vencimientos", label: "Vencimientos" },
  { href: "/admin/encargos", label: "Encargos" },
  { href: "/admin/encargos/proveedores", label: "Proveedores" },
  { href: "/admin/stock/avisos", label: "Piden y no hay" },
];

const descartables = [
  { href: "/admin/descartables", label: "Productos" },
  { href: "/admin/descartables/vencimientos", label: "Vencimientos" },
  { href: "/admin/descartables/encargos", label: "Encargos" },
  { href: "/admin/descartables/proveedores", label: "Proveedores" },
  { href: "/admin/descartables/avisos", label: "Piden y no hay" },
];

/** Las pantallas de Control de stock, o las de la parte de descartables. */
export default function StockTabs({ only }: { only?: StockSection }) {
  return (
    <SectionTabs
      label={only ? "Stock de descartables" : "Secciones de control de stock"}
      tabs={only ? descartables : all}
    />
  );
}
