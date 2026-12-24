import type { Metadata } from "next";
import ProductsBrowser from "@/components/ProductsBrowser";
import { listActiveProducts } from "@/lib/products";

export const metadata: Metadata = { title: "Productos | Drugstore" };

export default async function ProductosPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string; buscar?: string }>;
}) {
  const { categoria, buscar } = await searchParams;
  const products = await listActiveProducts();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Productos
      </h1>
      <p className="mt-1 text-brand-cream/60">
        Filtrá por categoría o buscá lo que necesitás.
      </p>

      <ProductsBrowser
        key={`${categoria}|${buscar}`}
        products={products}
        initialCategory={categoria}
        search={buscar}
      />
    </div>
  );
}
