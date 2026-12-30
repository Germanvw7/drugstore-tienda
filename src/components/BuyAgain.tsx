"use client";

import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { stores } from "@/data/stores";
import { useMyOrders } from "@/lib/my-orders";
import { isSoldOut, useShop } from "@/lib/shop-store";
import { Product } from "@/types";

const MAX_PRODUCTS = 10;

/** Lo que más pidió desde este teléfono; nada si nunca compró. */
export default function BuyAgain({ products }: { products: Product[] }) {
  const { orders } = useMyOrders();
  const { storeId } = useShop();

  const times = new Map<string, number>();
  for (const item of orders.flatMap((o) => o.items)) {
    times.set(item.productId, (times.get(item.productId) ?? 0) + 1);
  }
  const usual = products
    .filter((p) => times.has(p.id) && !isSoldOut(p, storeId, stores.length))
    .sort((a, b) => times.get(b.id)! - times.get(a.id)!)
    .slice(0, MAX_PRODUCTS);
  if (usual.length === 0) return null;

  return (
    <section className="mx-auto w-full max-w-6xl pt-6">
      <div className="flex items-center justify-between px-4">
        <h2 className="font-display text-xl font-bold text-brand-cream md:text-2xl">
          Volver a pedir
        </h2>
        <Link
          href="/mis-pedidos"
          className="text-sm font-semibold text-brand-yellow hover:underline"
        >
          Mis pedidos →
        </Link>
      </div>
      <ul className="scrollbar-thin mt-3 flex snap-x scroll-pl-4 gap-3 overflow-x-auto px-4 pb-2">
        {usual.map((p) => (
          <li key={p.id} className="flex w-44 shrink-0 snap-start sm:w-64">
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}
