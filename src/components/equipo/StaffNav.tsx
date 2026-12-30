"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";

const links = [
  { href: "/equipo/pedidos", label: "Pedidos" },
  { href: "/equipo/reparto", label: "Reparto" },
  { href: "/equipo/mercaderia", label: "Mercadería" },
];

export default function StaffNav({
  name,
  address,
}: {
  name: string;
  address: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/equipo/logout", { method: "POST" });
    router.push("/equipo/entrar");
    router.refresh();
  }

  return (
    <header className="print:hidden border-b border-brand-yellow/15 bg-brand-black-soft">
      <div className="mx-auto max-w-2xl px-4 pt-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display font-extrabold text-brand-yellow">
              Hola, {name}
            </p>
            <p className="text-xs text-brand-cream/60">{address}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="rounded-full border border-brand-yellow/30 px-3 py-1.5 text-sm font-semibold text-brand-cream"
            >
              Salir
            </button>
          </div>
        </div>
        <nav className="mt-2 flex gap-2">
          {links.map((link) => {
            const current = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`flex-1 border-b-2 py-3 text-center text-sm font-bold ${
                  current
                    ? "border-brand-yellow text-brand-yellow"
                    : "border-transparent text-brand-cream/70"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
