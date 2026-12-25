import SectionTabs from "@/components/admin/SectionTabs";

const tabs = [
  { href: "/admin/stock", label: "Productos" },
  { href: "/admin/stock/vencimientos", label: "Vencimientos" },
  { href: "/admin/encargos", label: "Encargos" },
  { href: "/admin/encargos/proveedores", label: "Proveedores" },
  { href: "/admin/stock/avisos", label: "Piden y no hay" },
];

export default function StockTabs() {
  return <SectionTabs label="Secciones de control de stock" tabs={tabs} />;
}
