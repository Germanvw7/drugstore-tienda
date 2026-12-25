"use client";

import { useState } from "react";
import Link from "next/link";
import NotifyMe from "@/components/NotifyMe";
import QuantityStepper from "@/components/QuantityStepper";
import { stores } from "@/data/stores";
import { formatShortDay } from "@/lib/business-day";
import { useCartStore } from "@/lib/cart-store";
import {
  formatCurrency,
  priceLine,
  pricedProduct,
  shelfPrice,
} from "@/lib/price";
import { isSoldOut, useShop } from "@/lib/shop-store";
import { useHydrated } from "@/lib/use-hydrated";
import { useQuantityLimit } from "@/lib/use-quantity-limit";
import { Product } from "@/types";

/** Precio, cantidad y botón de agregar. Va en la tarjeta y en la página. */
export default function AddToCart({
  product,
  size = "sm",
}: {
  product: Product;
  size?: "sm" | "lg";
}) {
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((s) => s.addItem);
  const { storeId } = useShop();
  const inCart = useCartStore(
    (s) => s.items.find((i) => i.productId === product.id)?.quantity ?? 0
  );
  const hydrated = useHydrated();
  const [adding, setAdding] = useState(false);
  const { max, change, check } = useQuantityLimit({
    productId: product.id,
    storeId,
    quantity,
    onChange: setQuantity,
    inCart,
  });
  const soldOut = isSoldOut(product, storeId, stores.length);

  const shelf = shelfPrice(product);
  const { mode, unitPrice } = priceLine(pricedProduct(product, quantity));
  const showDiscount = mode !== "wholesale" && shelf.before !== undefined;
  const large = size === "lg";

  async function handleAdd() {
    setAdding(true);
    const total = await check(inCart + quantity);
    setAdding(false);
    if (total < inCart + quantity) {
      setQuantity(Math.max(1, total - inCart));
      return;
    }
    addItem(product, quantity);
    setQuantity(1);
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        {showDiscount && (
          <p className="text-sm text-brand-cream/40 line-through">
            {formatCurrency(shelf.before!)}
          </p>
        )}
        <p
          className={`font-display font-extrabold ${large ? "text-4xl" : "text-xl"} ${
            showDiscount ? "text-brand-red" : "text-brand-yellow"
          }`}
        >
          {formatCurrency(unitPrice)}
          <span className="ml-1 text-xs font-normal text-brand-cream/50">
            / {product.unit}
          </span>
        </p>
        {typeof product.promo === "string" && (
          <p className="text-xs font-bold text-brand-red">
            {product.promo === "3x2"
              ? "Llevás 3 y pagás 2"
              : "Llevás 2 y pagás 1"}
          </p>
        )}
        {product.promoUntil && (
          <p className="text-xs text-brand-cream/70">
            Hasta el {formatShortDay(product.promoUntil)}
          </p>
        )}
        {product.wholesalePrice && product.wholesaleMinQty && (
          <p className="text-xs text-brand-cream/50">
            Mayorista {formatCurrency(product.wholesalePrice)} desde{" "}
            {product.wholesaleMinQty} unidades
          </p>
        )}
      </div>

      {soldOut && large && (
        <>
          <p className="font-semibold text-brand-cream">Sin stock</p>
          <NotifyMe key={storeId} productId={product.id} />
        </>
      )}
      {soldOut && !large && (
        <Link
          href={`/productos/${product.slug}`}
          className="rounded-full border border-brand-yellow/40 py-2 text-center text-sm font-semibold text-brand-yellow"
        >
          Avisame cuando haya
        </Link>
      )}
      {!soldOut && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <QuantityStepper
            quantity={quantity}
            onChange={change}
            max={max}
            size={large ? "md" : "sm"}
          />
          <button
            onClick={handleAdd}
            disabled={adding || max === 0}
            className={`rounded-full bg-brand-red px-4 font-bold text-white transition-colors hover:bg-brand-red-dark disabled:opacity-50 ${
              large ? "py-3 text-lg sm:px-10" : "py-2 text-sm"
            }`}
          >
            Agregar
          </button>
        </div>
      )}
      {!soldOut && max !== null && quantity >= max && (
        <p role="status" className="text-xs text-brand-yellow">
          {max === 0 && hydrated && inCart > 0
            ? "Ya tenés en el carrito todas las que hay."
            : "No hay más unidades disponibles."}
        </p>
      )}
    </div>
  );
}
