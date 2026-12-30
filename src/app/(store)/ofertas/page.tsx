import type { Metadata } from "next";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { isOnOffer } from "@/lib/price";
import { listActiveProducts } from "@/lib/products";

export const metadata: Metadata = { title: "Ofertas | Drugstore" };

export const dynamic = "force-dynamic";

export default async function OfertasPage() {
  const products = (await listActiveProducts()).filter(isOnOffer);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="rounded-2xl border border-brand-red/30 bg-brand-red/5 p-6">
        <span className="rounded-full bg-brand-red px-3 py-1 text-xs font-bold uppercase tracking-widest text-white">
          🔥 Ofertas
        </span>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-brand-cream">
          Lo mejor en descuentos
        </h1>
        <p className="mt-1 text-brand-cream/60">
          Precios especiales por tiempo limitado, mientras dure el stock.
        </p>
      </div>

      {products.length === 0 ? (
        <p className="mt-16 text-center text-brand-cream/60">
          Por ahora no hay ofertas activas. Volvé a pasar pronto o mirá el{" "}
          <Link href="/productos" className="text-brand-yellow hover:underline">
            catálogo completo
          </Link>
          .
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
