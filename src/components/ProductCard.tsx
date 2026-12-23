"use client";

import { useState } from "react";
import { Product } from "@/types";
import { formatCurrency } from "@/lib/price";
import { stores } from "@/data/stores";
import { isSoldOut, useShop } from "@/lib/shop-store";
import { useCartStore } from "@/lib/cart-store";
import QuantityStepper from "@/components/QuantityStepper";
import { categories } from "@/data/categories";

export default function ProductCard({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((s) => s.addItem);
  const { storeId } = useShop();
  const soldOut = isSoldOut(product, storeId, stores.length);
  const category = categories.find((c) => c.slug === product.category);

  const willBeWholesale =
    product.wholesalePrice && product.wholesaleMinQty
      ? quantity >= product.wholesaleMinQty
      : false;

  const showDiscount =
    product.onSale &&
    !willBeWholesale &&
    product.originalPrice !== undefined &&
    product.originalPrice > product.retailPrice;
  const discountPercent = showDiscount
    ? Math.round((1 - product.retailPrice / product.originalPrice!) * 100)
    : 0;

  return (
    <div className="relative flex flex-col overflow-hidden rounded-2xl border border-brand-yellow/15 bg-brand-black-soft transition-shadow hover:border-brand-yellow/40 hover:shadow-[0_0_0_1px_var(--color-brand-yellow)]">
      {showDiscount && (
        <span className="absolute left-3 top-3 z-10 rounded-full bg-brand-red px-2.5 py-1 text-xs font-extrabold text-white shadow">
          -{discountPercent}% OFF
        </span>
      )}
      {soldOut && (
        <span className="absolute right-3 top-3 z-10 rounded-full bg-brand-ink px-2.5 py-1 text-xs font-extrabold text-white shadow">
          Sin stock
        </span>
      )}
      <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-brand-red/20 via-brand-black-soft to-brand-yellow/10 text-5xl">
        {category?.emoji ?? "🛍️"}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {category && (
          <span className="w-fit rounded-full bg-brand-yellow/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand-yellow">
            {category.name}
          </span>
        )}
        <h3 className="font-display text-base font-bold leading-snug text-brand-cream">
          {product.name}
        </h3>
        <p className="text-sm text-brand-cream/60 line-clamp-2">
          {product.description}
        </p>

        <div className="mt-auto flex flex-col gap-3 pt-2">
          <div>
            {showDiscount && (
              <p className="text-sm text-brand-cream/40 line-through">
                {formatCurrency(product.originalPrice!)}
              </p>
            )}
            <p
              className={`font-display text-xl font-extrabold ${
                showDiscount ? "text-brand-red" : "text-brand-yellow"
              }`}
            >
              {formatCurrency(
                willBeWholesale ? product.wholesalePrice! : product.retailPrice
              )}
              <span className="ml-1 text-xs font-normal text-brand-cream/50">
                / {product.unit}
              </span>
            </p>
            {product.wholesalePrice && product.wholesaleMinQty && (
              <p className="text-xs text-brand-cream/50">
                Mayorista {formatCurrency(product.wholesalePrice)} desde{" "}
                {product.wholesaleMinQty} unidades
              </p>
            )}
          </div>

          {soldOut ? (
            <p className="rounded-full border border-brand-cream/20 py-2 text-center text-sm font-semibold text-brand-cream/60">
              Sin stock
            </p>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <QuantityStepper
                quantity={quantity}
                onChange={setQuantity}
                size="sm"
              />
              <button
                onClick={() => {
                  addItem(product, quantity);
                  setQuantity(1);
                }}
                className="rounded-full bg-brand-red px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-red-dark"
              >
                Agregar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
