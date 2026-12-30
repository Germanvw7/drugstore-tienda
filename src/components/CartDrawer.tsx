"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useCartStore } from "@/lib/cart-store";
import { formatCurrency } from "@/lib/price";
import CartLine from "@/components/CartLine";
import CartSuggestions from "@/components/CartSuggestions";
import { freeDeliveryNote } from "@/lib/delivery-fee";
import { DeliverySettings, Product } from "@/types";
import { useHydrated } from "@/lib/use-hydrated";

export default function CartDrawer({
  products,
  companions,
  delivery,
}: {
  products: Product[];
  companions: Record<string, string[]>;
  delivery: DeliverySettings;
}) {
  const isOpen = useCartStore((s) => s.isOpen);
  const close = useCartStore((s) => s.close);
  const items = useCartStore((s) => s.items);
  const subtotal = useCartStore((s) => s.subtotal());
  const notice = useCartStore((s) => s.notice);
  const deliveryNote = freeDeliveryNote(delivery, subtotal);
  const mounted = useHydrated();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        aria-label="Cerrar carrito"
        onClick={close}
        className="absolute inset-0 bg-black/70"
      />
      <div className="relative flex h-full w-full max-w-md flex-col bg-brand-black border-l border-brand-yellow/20 shadow-2xl">
        <div className="flex items-center justify-between border-b border-brand-yellow/10 px-4 py-4">
          <h2 className="font-display text-lg font-bold text-brand-yellow">
            Tu carrito
          </h2>
          <button
            onClick={close}
            className="flex h-8 w-8 items-center justify-center rounded-full text-brand-cream/70 hover:bg-brand-yellow/10"
          >
            ✕
          </button>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-4 py-4">
          {notice && (
            <p
              role="status"
              className="mb-4 rounded-lg bg-brand-yellow/10 px-3 py-2 text-sm text-brand-cream"
            >
              {notice}
            </p>
          )}
          {!mounted || items.length === 0 ? (
            <p className="mt-10 text-center text-brand-cream/60">
              Todavía no agregaste productos.
            </p>
          ) : (
            <>
              <ul className="flex flex-col gap-4">
                {items.map((item) => (
                  <CartLine key={item.productId} item={item} />
                ))}
              </ul>
              <CartSuggestions products={products} companions={companions} />
            </>
          )}
        </div>

        {mounted && items.length > 0 && (
          <div className="border-t border-brand-yellow/10 px-4 py-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-brand-cream/70">Subtotal</span>
              <span className="font-display text-xl font-extrabold text-brand-yellow">
                {formatCurrency(subtotal)}
              </span>
            </div>
            {deliveryNote && (
              <p className="mb-3 rounded-lg bg-brand-yellow/10 px-3 py-2 text-center text-sm font-semibold text-brand-cream">
                {deliveryNote}
              </p>
            )}
            <Link
              href="/checkout"
              onClick={close}
              className="block w-full rounded-full bg-brand-yellow py-3 text-center font-display font-bold text-brand-ink transition-transform hover:scale-[1.02]"
            >
              Finalizar pedido
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
