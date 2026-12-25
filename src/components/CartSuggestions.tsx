"use client";

import ProductImage from "@/components/ProductImage";
import { stores } from "@/data/stores";
import { useCartStore } from "@/lib/cart-store";
import { formatCurrency, shelfPrice } from "@/lib/price";
import { isSoldOut, useShop } from "@/lib/shop-store";
import { suggestFor } from "@/lib/suggestions";
import { Product } from "@/types";

const MAX_SUGGESTIONS = 3;

export default function CartSuggestions({
  products,
  companions,
}: {
  products: Product[];
  companions: Record<string, string[]>;
}) {
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const { storeId } = useShop();

  const inCart = items.map((i) => i.productId);
  const suggestions = suggestFor(
    inCart,
    products.filter(
      (p) => inCart.includes(p.id) || !isSoldOut(p, storeId, stores.length)
    ),
    companions,
    MAX_SUGGESTIONS
  );
  if (suggestions.length === 0) return null;

  return (
    <section className="mt-6">
      <h3 className="font-display font-bold text-brand-cream">
        ¿Le sumás algo?
      </h3>
      <ul className="mt-2 flex flex-col gap-2">
        {suggestions.map((p) => (
          <li
            key={p.id}
            className="flex items-center gap-3 rounded-xl bg-brand-black-soft p-2"
          >
            <ProductImage
              product={p}
              className="h-11 w-11 shrink-0 rounded-lg text-2xl"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug text-brand-cream">
                {p.name}
              </p>
              <p className="text-sm font-bold text-brand-yellow">
                {formatCurrency(shelfPrice(p).price)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => addItem(p)}
              aria-label={`Sumar ${p.name}`}
              className="shrink-0 rounded-full border border-brand-yellow/40 px-4 py-2 text-sm font-bold text-brand-yellow hover:bg-brand-yellow/10"
            >
              Sumar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
