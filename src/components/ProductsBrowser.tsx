"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { categories } from "@/data/categories";
import { matchesSearch } from "@/lib/search";
import { Product } from "@/types";

export default function ProductsBrowser({
  products,
  initialCategory = "todas",
  search = "",
}: {
  products: Product[];
  initialCategory?: string;
  search?: string;
}) {
  const [category, setCategory] = useState(initialCategory);

  const filtered = useMemo(() => {
    const inName = (p: Product) => matchesSearch(p.name, search);
    const found = products.filter((p) => {
      if (category !== "todas" && p.category !== category) return false;
      const categoryName = categories.find((c) => c.slug === p.category)?.name;
      return (
        inName(p) ||
        matchesSearch(`${p.name} ${p.description} ${categoryName}`, search)
      );
    });
    // Primero los que lo tienen en el nombre.
    return [...found.filter(inName), ...found.filter((p) => !inName(p))];
  }, [products, category, search]);

  return (
    <div>
      {search && (
        <p className="mt-4 text-brand-cream/80">
          Resultados para <strong>“{search}”</strong>.{" "}
          <Link href="/productos" className="text-brand-yellow hover:underline">
            Ver todos los productos
          </Link>
        </p>
      )}
      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="scrollbar-thin flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setCategory("todas")}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              category === "todas"
                ? "bg-brand-yellow text-brand-ink"
                : "bg-brand-black-soft text-brand-cream/80"
            }`}
          >
            Todas
          </button>
          {categories
            .filter((c) => products.some((p) => p.category === c.slug))
            .map((c) => (
              <button
                key={c.slug}
                onClick={() => setCategory(c.slug)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  category === c.slug
                    ? "bg-brand-yellow text-brand-ink"
                    : "bg-brand-black-soft text-brand-cream/80"
                }`}
              >
                {c.emoji} {c.name}
              </button>
            ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-16 text-center text-brand-cream/60">
          No encontramos productos con ese filtro.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
