"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { categories } from "@/data/categories";
import { Product } from "@/types";

export default function CategoryMegaMenu({
  products,
}: {
  products: Product[];
}) {
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(
    categories[0]?.slug ?? ""
  );

  const productsByCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of products) {
      const list = map.get(p.category) ?? [];
      list.push(p);
      map.set(p.category, list);
    }
    return map;
  }, [products]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  const activeCategoryData = categories.find((c) => c.slug === activeCategory);
  const activeProducts = productsByCategory.get(activeCategory) ?? [];

  function close() {
    setOpen(false);
  }

  return (
    <div className="relative hidden md:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold uppercase tracking-wide transition-colors ${
          open
            ? "border-brand-yellow bg-brand-yellow/10 text-brand-yellow"
            : "border-brand-yellow/30 text-brand-cream/90 hover:text-brand-yellow"
        }`}
      >
        <span aria-hidden>☰</span>
        Categorías
      </button>

      {open && (
        <>
          <button
            aria-label="Cerrar menú de categorías"
            onClick={close}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="absolute left-0 top-full z-50 mt-2 flex w-[min(90vw,760px)] overflow-hidden rounded-2xl border border-brand-yellow/20 bg-brand-black-soft shadow-2xl">
            <div className="scrollbar-thin w-56 shrink-0 overflow-y-auto border-r border-brand-yellow/10 bg-brand-black py-2">
              <Link
                href="/ofertas"
                onClick={close}
                className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-bold text-brand-red hover:bg-brand-red/10"
              >
                🔥 Ofertas
                <span aria-hidden>›</span>
              </Link>
              <div className="my-1 border-t border-brand-yellow/10" />
              {categories
                .filter((c) => productsByCategory.has(c.slug))
                .map((c) => (
                  <Link
                    key={c.slug}
                    href={`/productos?categoria=${c.slug}`}
                    onMouseEnter={() => setActiveCategory(c.slug)}
                    onFocus={() => setActiveCategory(c.slug)}
                    onClick={close}
                    className={`flex items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                      activeCategory === c.slug
                        ? "bg-brand-yellow/10 text-brand-yellow"
                        : "text-brand-cream/80 hover:bg-brand-yellow/5 hover:text-brand-cream"
                    }`}
                  >
                    <span>
                      {c.emoji} {c.name}
                    </span>
                    <span aria-hidden>›</span>
                  </Link>
                ))}
            </div>

            <div className="flex-1 p-5">
              {activeCategoryData && (
                <>
                  <Link
                    href={`/productos?categoria=${activeCategoryData.slug}`}
                    onClick={close}
                    className="font-display text-lg font-bold text-brand-cream hover:text-brand-yellow"
                  >
                    {activeCategoryData.emoji} {activeCategoryData.name}
                  </Link>
                  <Link
                    href={`/productos?categoria=${activeCategoryData.slug}`}
                    onClick={close}
                    className="mt-1 block text-xs font-semibold uppercase tracking-wide text-brand-yellow hover:underline"
                  >
                    Ver todos los productos →
                  </Link>

                  {activeProducts.length > 0 ? (
                    <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2">
                      {activeProducts.map((p) => (
                        <li key={p.id}>
                          <Link
                            href={`/productos?categoria=${activeCategoryData.slug}&buscar=${encodeURIComponent(p.name)}`}
                            onClick={close}
                            className="text-sm text-brand-cream/70 hover:text-brand-yellow"
                          >
                            {p.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-brand-cream/50">
                      Todavía no hay productos cargados en esta categoría.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
