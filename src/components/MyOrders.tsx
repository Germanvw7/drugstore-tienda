"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { storeAddress, stores } from "@/data/stores";
import { formatDateTime } from "@/lib/business-day";
import { useCartStore } from "@/lib/cart-store";
import { useFavorites } from "@/lib/favorites";
import { SavedOrder, useMyOrders } from "@/lib/my-orders";
import { formatCurrency } from "@/lib/price";
import { isSoldOut, useShop } from "@/lib/shop-store";
import { Product } from "@/types";

/** Pedidos hechos desde este teléfono, con su estado de ahora. */
export default function MyOrders({ products }: { products: Product[] }) {
  const { orders, forget, hydrated } = useMyOrders();
  const { clear: clearFavorites } = useFavorites();
  const { storeId, setStoreId } = useShop();
  const addAgain = useCartStore((s) => s.addAgain);
  const [status, setStatus] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);

  const ids = orders.map((o) => o.id).join(",");
  useEffect(() => {
    if (!ids) return;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch(`/api/pedidos/estado?ids=${encodeURIComponent(ids)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => data && setStatus(data.status))
        // Sin conexión, la lista se muestra igual, sin el estado.
        .catch(() => {});
    };
    load();
    document.addEventListener("visibilitychange", load);
    return () => document.removeEventListener("visibilitychange", load);
  }, [ids]);

  function orderAgain(order: SavedOrder) {
    const shop = storeId ?? order.storeId;
    if (!storeId) setStoreId(shop);
    const lines: { product: Product; quantity: number }[] = [];
    const missing: string[] = [];
    for (const item of order.items) {
      const product = products.find((p) => p.id === item.productId);
      if (product && !isSoldOut(product, shop, stores.length)) {
        lines.push({ product, quantity: item.quantity });
      } else {
        missing.push(item.name);
      }
    }
    addAgain(
      lines,
      missing.length > 0 ? `Ahora no tenemos: ${missing.join(", ")}.` : null
    );
  }

  if (!hydrated) return null;
  if (orders.length === 0) {
    return (
      <div className="mt-6 text-brand-cream/70">
        <p>
          Acá van a aparecer los pedidos que hagas desde este teléfono, para
          seguirlos y volver a pedir.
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
    <>
      <ul className="mt-6 flex flex-col gap-4">
        {orders.map((order) => (
          <li
            key={order.id}
            className="rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-display text-lg font-bold text-brand-cream">
                {status[order.id] ?? "Pedido"}
              </p>
              <p className="font-display text-lg font-extrabold text-brand-yellow">
                {formatCurrency(order.total)}
              </p>
            </div>
            <p className="text-sm text-brand-cream/60">
              {formatDateTime(order.createdAt)} · {storeAddress(order.storeId)}
            </p>
            <p className="mt-2 text-sm text-brand-cream/80">
              {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => orderAgain(order)}
                className="flex-1 rounded-full bg-brand-red py-2.5 text-sm font-bold text-white hover:bg-brand-red-dark"
              >
                Volver a pedir
              </button>
              <Link
                href={`/pedido/${order.id}`}
                className="flex-1 rounded-full border border-brand-yellow/30 py-2.5 text-center text-sm font-bold text-brand-cream hover:border-brand-yellow"
              >
                Ver pedido
              </Link>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 text-sm text-brand-cream/60">
        <p>Esta lista y tus datos se guardan solo en este teléfono.</p>
        <button
          type="button"
          onClick={() => {
            if (!confirming) return setConfirming(true);
            forget();
            clearFavorites();
          }}
          className="mt-2 font-semibold text-brand-red"
        >
          {confirming
            ? "Sí, borrar mis pedidos, favoritos y datos de este teléfono"
            : "Borrar mis datos"}
        </button>
      </div>
    </>
  );
}
