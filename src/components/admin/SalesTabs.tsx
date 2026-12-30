import SectionTabs from "@/components/admin/SectionTabs";

const tabs = [
  { href: "/admin/ventas", label: "Vender" },
  { href: "/admin/ventas/caja", label: "Caja" },
  { href: "/admin/ventas/reportes", label: "Reportes" },
  { href: "/admin/ventas/visitas", label: "Visitas" },
];

export default function SalesTabs() {
  return <SectionTabs label="Secciones de ventas" tabs={tabs} />;
}
