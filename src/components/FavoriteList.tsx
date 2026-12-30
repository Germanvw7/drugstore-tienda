"use client";

import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { useFavorites } from "@/lib/favorites";
import { Product } from "@/types";

export default function FavoriteList({ products }: { products: Product[] }) {
  const { ids, hydrated } = useFavorites();
  if (!hydrated) return null;

  // Uno que se dejó de vender no se muestra.
  const favorites = ids.flatMap(
    (id) => products.find((p) => p.id === id) ?? []
  );
  if (favorites.length === 0) {
    return (
      <div className="mt-6 text-brand-cream/70">
        <p>
          Tocá el corazón de un producto y lo vas a encontrar acá. Se guardan en
          este teléfono.
        </p>
        <Link
          href="/productos"
          className="mt-6 inline-block rounded-full bg-brand-yellow px-6 py-3 font-display font-bold text-brand-ink"
        >
          Ver productos
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {favorites.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
