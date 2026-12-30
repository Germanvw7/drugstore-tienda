"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ProductImage from "@/components/ProductImage";
import { SearchIcon } from "@/components/icons";
import { stores } from "@/data/stores";
import { formatCurrency, shelfPrice } from "@/lib/price";
import { searchProducts } from "@/lib/search";
import { isSoldOut, useShop } from "@/lib/shop-store";
import { Product } from "@/types";

const MAX_SUGGESTIONS = 5;

/** Buscador con productos sugeridos mientras se escribe. */
export default function SearchForm({ products }: { products: Product[] }) {
  const router = useRouter();
  const { storeId } = useShop();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);

  const term = text.trim();
  const found =
    open && term.length >= 2 ? searchProducts(products, term) : null;
  const resultsHref = `/productos?buscar=${encodeURIComponent(term)}`;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    router.push(term ? resultsHref : "/productos");
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      onBlur={(e) => {
        // Se cierra al salir del buscador, no al pasar a una sugerencia.
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      className="mx-auto max-w-6xl px-4 pb-2.5"
    >
      <div className="relative">
        <input
          type="search"
          name="buscar"
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="¿Qué estás buscando?"
          aria-label="Buscar productos"
          className="w-full rounded-full border border-brand-yellow/30 bg-brand-black-soft py-2.5 pl-4 pr-14 text-brand-cream placeholder:text-brand-cream/50 focus:border-brand-yellow focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Buscar"
          className="absolute inset-y-1 right-1 flex w-11 items-center justify-center rounded-full bg-brand-yellow text-brand-ink"
        >
          <SearchIcon />
        </button>

        {found && (
          <div
            // Safari no enfoca los enlaces al tocarlos: sin esto, el buscador
            // se cerraría antes de abrir la sugerencia.
            onMouseDown={(e) => e.preventDefault()}
            className="absolute inset-x-0 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-brand-yellow/30 bg-brand-black-soft shadow-2xl"
          >
            <p role="status" className="sr-only">
              {found.length === 0
                ? "Sin sugerencias"
                : `Sugerencias: ${Math.min(found.length, MAX_SUGGESTIONS)}`}
            </p>
            {found.length === 0 ? (
              <p className="px-4 py-4 text-sm text-brand-cream/70">
                No encontramos “{term}”.
              </p>
            ) : (
              <>
                <ul aria-label="Productos sugeridos">
                  {found.slice(0, MAX_SUGGESTIONS).map((p) => (
                    <li key={p.id} className="border-b border-brand-yellow/10">
                      <Link
                        href={`/productos/${p.slug}`}
                        onClick={() => {
                          setOpen(false);
                          setText("");
                        }}
                        className="flex items-center gap-3 px-3 py-2 hover:bg-brand-yellow/10"
                      >
                        <ProductImage
                          product={p}
                          className="h-11 w-11 shrink-0 rounded-lg text-2xl"
                        />
                        <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-brand-cream">
                          {p.name}
                        </span>
                        <span className="shrink-0 text-sm font-bold text-brand-yellow">
                          {isSoldOut(p, storeId, stores.length)
                            ? "Sin stock"
                            : formatCurrency(shelfPrice(p).price)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href={resultsHref}
                  onClick={() => setOpen(false)}
                  className="block px-4 py-3 text-center text-sm font-bold text-brand-yellow hover:underline"
                >
                  Ver todos los resultados ({found.length})
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
