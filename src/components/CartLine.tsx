"use client";

import { useEffect } from "react";
import QuantityStepper from "@/components/QuantityStepper";
import { useCartStore } from "@/lib/cart-store";
import { formatCurrency, isWholesale, unitPriceFor } from "@/lib/price";
import { useShop } from "@/lib/shop-store";
import { useQuantityLimit } from "@/lib/use-quantity-limit";
import { CartItem } from "@/types";

export default function CartLine({ item }: { item: CartItem }) {
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const { storeId } = useShop();
  const { max, change, check } = useQuantityLimit({
    productId: item.productId,
    storeId,
    quantity: item.quantity,
    onChange: (q) => setQuantity(item.productId, q),
  });

  // Al abrir el carrito o cambiar de local puede no alcanzar lo elegido.
  const { quantity } = item;
  useEffect(() => {
    check(quantity);
    // Los cambios de cantidad ya los controla `change`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [check]);

  return (
    <li className="border-b border-brand-yellow/10 pb-4">
      <p className="font-semibold text-brand-cream">{item.name}</p>
      <p className="text-xs text-brand-cream/50">
        {formatCurrency(unitPriceFor(item))} / {item.unit}
        {isWholesale(item) && (
          <span className="ml-1 text-brand-yellow">(precio mayorista)</span>
        )}
      </p>
      <div className="mt-2 flex items-center justify-between">
        <QuantityStepper
          quantity={quantity}
          onChange={change}
          max={max}
          size="sm"
        />
        <button
          onClick={() => removeItem(item.productId)}
          className="text-xs text-brand-red hover:underline"
        >
          Quitar
        </button>
      </div>
      {max !== null && (
        <p role="status" className="mt-2 text-sm text-brand-yellow">
          {max === 0
            ? "Se agotó en este local. Quitalo para seguir."
            : quantity > max
              ? "No hay tantas unidades en este local."
              : "No hay más unidades en este local."}
          {max > 0 && quantity > max && (
            <button
              type="button"
              onClick={() => setQuantity(item.productId, max)}
              className="ml-2 font-semibold underline"
            >
              Llevar las que hay
            </button>
          )}
        </p>
      )}
    </li>
  );
}
