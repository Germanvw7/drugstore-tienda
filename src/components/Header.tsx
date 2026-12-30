"use client";

import Link from "next/link";
import { useState } from "react";
import Logo from "@/components/Logo";
import CartButton from "@/components/CartButton";
import ThemeToggle from "@/components/ThemeToggle";
import CategoryMegaMenu from "@/components/CategoryMegaMenu";
import SearchForm from "@/components/SearchForm";
import { CloseIcon, HeartIcon, MenuIcon, UserIcon } from "@/components/icons";
import ShopPicker from "@/components/ShopPicker";
import { categories } from "@/data/categories";
import { Product } from "@/types";

const navLinks = [
  { href: "/", label: "Inicio" },
  { href: "/productos", label: "Productos" },
  { href: "/mis-pedidos", label: "Mis pedidos" },
  { href: "/#mayoristas", label: "Mayoristas" },
  { href: "/#contacto", label: "Contacto" },
];

// En la computadora, Favoritos es un botón al lado del carrito.
const menuLinks = [
  ...navLinks.slice(0, 3),
  { href: "/favoritos", label: "Favoritos" },
  ...navLinks.slice(3),
  { href: "/ayuda", label: "Ayuda" },
];

export default function Header({ products }: { products: Product[] }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-brand-yellow/20 bg-brand-black/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
        <Logo />

        <nav className="hidden items-center gap-3 whitespace-nowrap xl:flex">
          <CategoryMegaMenu products={products} />
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold uppercase text-brand-cream/90 transition-colors hover:text-brand-yellow"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/ofertas"
            className="text-sm font-extrabold uppercase text-brand-red transition-colors hover:text-brand-red-dark"
          >
            🔥 Ofertas
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/favoritos"
            aria-label="Favoritos"
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-brand-yellow/30 text-brand-yellow hover:bg-brand-yellow/10 xl:flex"
          >
            <HeartIcon />
          </Link>
          <Link
            href="/admin"
            prefetch={false}
            aria-label="Acceso del local"
            title="Acceso del local"
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-brand-yellow/30 text-brand-yellow hover:bg-brand-yellow/10 xl:flex"
          >
            <UserIcon />
          </Link>
          <CartButton />
          <button
            aria-label="Abrir menú"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-yellow/30 text-brand-yellow xl:hidden"
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      <SearchForm products={products} />
      <ShopPicker />

      {menuOpen && (
        <div className="border-t border-brand-yellow/20 bg-brand-black xl:hidden">
          <nav className="flex flex-col gap-1 px-4 py-3">
            <Link
              href="/ofertas"
              onClick={() => setMenuOpen(false)}
              className="rounded px-2 py-2 text-sm font-extrabold uppercase tracking-wide text-brand-red hover:bg-brand-red/10"
            >
              🔥 Ofertas
            </Link>
            {menuLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded px-2 py-2 text-sm font-semibold uppercase tracking-wide text-brand-cream/90 hover:bg-brand-yellow/10 hover:text-brand-yellow"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/admin"
              prefetch={false}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded px-2 py-2 text-sm font-semibold uppercase tracking-wide text-brand-yellow hover:bg-brand-yellow/10"
            >
              <UserIcon />
              Acceso del local
            </Link>
            <div className="mt-2 flex flex-wrap gap-2 border-t border-brand-yellow/10 pt-3">
              {categories
                .filter((c) => products.some((p) => p.category === c.slug))
                .map((c) => (
                  <Link
                    key={c.slug}
                    href={`/productos?categoria=${c.slug}`}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-full bg-brand-black-soft px-3 py-1 text-xs text-brand-cream/80"
                  >
                    {c.emoji} {c.name}
                  </Link>
                ))}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
