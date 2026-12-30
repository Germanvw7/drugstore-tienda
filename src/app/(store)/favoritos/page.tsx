import type { Metadata } from "next";
import FavoriteList from "@/components/FavoriteList";
import { listActiveProducts } from "@/lib/products";

export const metadata: Metadata = { title: "Favoritos | Drugstore" };

export default async function FavoritosPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Favoritos
      </h1>
      <FavoriteList products={await listActiveProducts()} />
    </div>
  );
}
