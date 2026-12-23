"use client";

import { useCartStore } from "@/lib/cart-store";
import { CartIcon } from "@/components/icons";
import { useHydrated } from "@/lib/use-hydrated";

export default function CartButton() {
  const open = useCartStore((s) => s.open);
  const totalItems = useCartStore((s) => s.totalItems());
  const mounted = useHydrated();

  return (
    <button
      onClick={open}
      aria-label="Abrir carrito"
      className="relative flex h-10 w-10 items-center justify-center rounded-full border border-brand-yellow/30 text-brand-yellow transition-colors hover:bg-brand-yellow/10"
    >
      <CartIcon />
      {mounted && totalItems > 0 && (
        <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-red px-1 text-[11px] font-bold text-white">
          {totalItems}
        </span>
      )}
    </button>
  );
}
