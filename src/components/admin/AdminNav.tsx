"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { stopPush } from "@/components/PushToggle";
import ThemeToggle from "@/components/ThemeToggle";

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/admin/login") return null;

  async function handleLogout() {
    // Al salir, este celular deja de recibir avisos.
    await stopPush("admin").catch(() => {});
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  // Los encargos son una parte de Control de stock.
  const section = pathname.startsWith("/admin/encargos")
    ? "/admin/stock"
    : pathname;

  const links = [
    { href: "/admin", label: "Hoy" },
    { href: "/admin/stock", label: "Control de stock" },
    { href: "/admin/descartables", label: "Descartables" },
    { href: "/admin/ventas", label: "Ventas" },
    { href: "/admin/productos", label: "Productos" },
    { href: "/admin/ofertas", label: "Ofertas" },
    { href: "/admin/pedidos", label: "Pedidos" },
    { href: "/admin/horarios", label: "Horarios" },
    { href: "/admin/envios", label: "Envíos" },
    { href: "/admin/empleados", label: "Accesos" },
  ];

  const current = links.findLast((l) => section.startsWith(l.href))?.href;

  return (
    <header className="print:hidden border-b border-brand-yellow/15 bg-brand-black-soft">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="font-display font-extrabold text-brand-yellow">
            Panel · Drugstore
          </span>
          <nav className="flex flex-wrap gap-x-4 gap-y-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-semibold transition-colors ${
                  link.href === current
                    ? "text-brand-yellow"
                    : "text-brand-cream/70 hover:text-brand-cream"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="text-sm text-brand-cream/60 hover:text-brand-cream"
          >
            Ver tienda ↗
          </Link>
          <ThemeToggle />
          <button
            onClick={handleLogout}
            className="rounded-full border border-brand-yellow/30 px-3 py-1.5 text-sm font-semibold text-brand-cream hover:border-brand-yellow hover:text-brand-yellow"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </header>
  );
}
