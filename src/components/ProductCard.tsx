"use client";

import Link from "next/link";
import AddToCart from "@/components/AddToCart";
import FavoriteButton from "@/components/FavoriteButton";
import ProductImage from "@/components/ProductImage";
import { categories } from "@/data/categories";
import { stores } from "@/data/stores";
import { shelfPrice } from "@/lib/price";
import { isSoldOut, useShop } from "@/lib/shop-store";
import { Product } from "@/types";

export default function ProductCard({ product }: { product: Product }) {
  const { storeId } = useShop();
  const soldOut = isSoldOut(product, storeId, stores.length);
  const category = categories.find((c) => c.slug === product.category);
  const { label } = shelfPrice(product);
  const href = `/productos/${product.slug}`;

  return (
    <div className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-brand-yellow/15 bg-brand-black-soft transition-shadow hover:border-brand-yellow/40 hover:shadow-[0_0_0_1px_var(--color-brand-yellow)]">
      {label && (
        <span className="absolute left-2 top-2 z-10 rounded-full bg-brand-red px-2.5 py-1 text-xs font-extrabold text-white shadow">
          {label}
        </span>
      )}
      {soldOut && (
        <span className="absolute right-2 top-2 z-10 rounded-full bg-brand-ink px-2.5 py-1 text-xs font-extrabold text-white shadow">
          Sin stock
        </span>
      )}
      {/* El nombre ya es un enlace: este no se repite al leer la página. */}
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          <ProductImage product={product} className="aspect-square text-6xl" />
          {product.alcohol && (
            <span className="absolute bottom-2 left-2 rounded-full bg-brand-ink px-2 py-1 text-xs font-extrabold text-white shadow">
              +18
            </span>
          )}
        </Link>
        <div className="absolute bottom-2 right-2">
          <FavoriteButton product={product} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:gap-2 sm:p-4">
        {category && (
          <span className="hidden w-fit rounded-full sm:block bg-brand-yellow/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-yellow">
            {category.name}
          </span>
        )}
        <h3 className="font-display text-[15px] font-bold leading-snug sm:text-base text-brand-cream">
          <Link href={href} className="hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-[13px] text-brand-cream/60 sm:text-sm">
          {product.description}
        </p>

        <div className="mt-auto pt-2">
          <AddToCart product={product} />
        </div>
      </div>
    </div>
  );
}
