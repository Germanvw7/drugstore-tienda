"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { categories } from "@/data/categories";
import { stores } from "@/data/stores";
import { isOnOffer, shelfPrice } from "@/lib/price";
import { searchProducts } from "@/lib/search";
import { trackSearch } from "@/lib/track";
import { isSoldOut, useShop } from "@/lib/shop-store";
import { Product } from "@/types";

type Sort = "" | "barato" | "caro" | "nombre";

const compare: Record<Exclude<Sort, "">, (a: Product, b: Product) => number> = {
  barato: (a, b) => shelfPrice(a).price - shelfPrice(b).price,
  caro: (a, b) => shelfPrice(b).price - shelfPrice(a).price,
  nombre: (a, b) => a.name.localeCompare(b.name, "es"),
};

function chipClass(selected: boolean): string {
  return `whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
    selected
      ? "bg-brand-yellow text-brand-ink"
      : "bg-brand-black-soft text-brand-cream/80"
  }`;
}

export default function ProductsBrowser({
  products,
  initialCategory = "todas",
  search = "",
}: {
  products: Product[];
  initialCategory?: string;
  search?: string;
}) {
  const { storeId } = useShop();
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState<Sort>("");
  const [onlyOnSale, setOnlyOnSale] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);

  const visible = useMemo(() => {
    const found = searchProducts(products, search).filter(
      (p) =>
        (category === "todas" || p.category === category) &&
        (!onlyOnSale || isOnOffer(p)) &&
        (!onlyInStock || !isSoldOut(p, storeId, stores.length))
    );
    return sort ? found.sort(compare[sort]) : found;
  }, [products, search, category, onlyOnSale, onlyInStock, storeId, sort]);

  useEffect(() => {
    if (search) {
      trackSearch(search, searchProducts(products, search).length > 0);
    }
  }, [products, search]);

  function clearFilters() {
    setCategory("todas");
    setOnlyOnSale(false);
    setOnlyInStock(false);
  }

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
      <div className="scrollbar-thin mt-6 flex gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          aria-pressed={category === "todas"}
          onClick={() => setCategory("todas")}
          className={chipClass(category === "todas")}
        >
          Todas
        </button>
        {categories
          .filter((c) => products.some((p) => p.category === c.slug))
          .map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={category === c.slug}
              onClick={() => setCategory(c.slug)}
              className={chipClass(category === c.slug)}
            >
              {c.emoji} {c.name}
            </button>
          ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-brand-cream/90">
        <label className="flex items-center gap-2">
          Ordenar
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-2 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
          >
            <option value="">{search ? "Más parecidos" : "Más nuevos"}</option>
            <option value="barato">Menor precio</option>
            <option value="caro">Mayor precio</option>
            <option value="nombre">De la A a la Z</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={onlyOnSale}
            onChange={(e) => setOnlyOnSale(e.target.checked)}
            className="h-5 w-5 accent-brand-yellow"
          />
          En oferta
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(e) => setOnlyInStock(e.target.checked)}
            className="h-5 w-5 accent-brand-yellow"
          />
          Con stock
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="mt-16 text-center text-brand-cream/60">
          <p>No encontramos productos con esa búsqueda.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 font-semibold text-brand-yellow hover:underline"
          >
            Quitar filtros
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
