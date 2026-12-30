"use client";

import { HeartIcon } from "@/components/icons";
import { useFavorites } from "@/lib/favorites";
import { Product } from "@/types";

export default function FavoriteButton({
  product,
}: {
  product: Pick<Product, "id" | "name">;
}) {
  const { ids, toggle } = useFavorites();
  const marked = ids.includes(product.id);

  return (
    <button
      type="button"
      aria-pressed={marked}
      aria-label={`${product.name} en favoritos`}
      onClick={() => toggle(product.id)}
      className={`flex h-10 w-10 items-center justify-center rounded-full bg-white shadow ${
        marked ? "text-brand-red" : "text-brand-ink/70"
      }`}
    >
      <HeartIcon filled={marked} />
    </button>
  );
}
