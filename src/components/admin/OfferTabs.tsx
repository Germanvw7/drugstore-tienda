import SectionTabs from "@/components/admin/SectionTabs";

const tabs = [
  { href: "/admin/ofertas", label: "Ofertas" },
  { href: "/admin/ofertas/cupones", label: "Cupones" },
  { href: "/admin/ofertas/carteles", label: "Carteles" },
];

export default function OfferTabs() {
  return <SectionTabs label="Secciones de ofertas" tabs={tabs} />;
}
