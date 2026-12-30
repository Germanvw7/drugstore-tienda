import Link from "next/link";

const links = [
  { href: "/admin", label: "Panel" },
  { href: "/admin/stock", label: "Control de stock" },
  { href: "/admin/descartables", label: "Descartables" },
  { href: "/admin/pedidos", label: "Pedidos" },
];

/** Atajos al panel arriba de la tienda. La ve solo quien ya entró con su clave. */
export default function OwnerBar() {
  return (
    <nav
      aria-label="Atajos del panel"
      className="print:hidden bg-brand-yellow text-brand-ink"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap gap-x-4 gap-y-1 px-4 py-2 text-sm font-bold">
        {links.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className="hover:underline"
          >
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
