"use client";

import { useEffect } from "react";
import { useCartStore } from "@/lib/cart-store";
import { Product } from "@/types";

/** Pone al día el carrito guardado con el catálogo que llega en cada página. */
export default function CartSync({ products }: { products: Product[] }) {
  const sync = useCartStore((s) => s.sync);
  useEffect(() => sync(products), [sync, products]);
  return null;
}
