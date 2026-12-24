"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/admin/ventas", label: "Vender" },
  { href: "/admin/ventas/caja", label: "Caja" },
  { href: "/admin/ventas/reportes", label: "Reportes" },
];

export default function SalesTabs() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Secciones de ventas"
      className="mt-4 flex gap-6 border-b border-brand-yellow/15"
    >
      {tabs.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`-mb-px border-b-2 pb-2 font-semibold ${
            pathname === href
              ? "border-brand-yellow text-brand-yellow"
              : "border-transparent text-brand-cream/70 hover:text-brand-cream"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
