"use client";

import { useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { categories } from "@/data/categories";
import { Product } from "@/types";

export default function ProductsBrowser({
  products,
  initialCategory = "todas",
  initialSearch = "",
}: {
  products: Product[];
  initialCategory?: string;
  initialSearch?: string;
}) {
  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState(initialSearch);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = category === "todas" || p.category === category;
      const matchesSearch = p.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, category, search]);

  return (
    <div>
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
          {categories.map((c) => (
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

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar producto..."
          className="w-full rounded-full border border-brand-yellow/20 bg-brand-black-soft px-4 py-2 text-sm text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none md:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="mt-16 text-center text-brand-cream/60">
          No encontramos productos con ese filtro.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
