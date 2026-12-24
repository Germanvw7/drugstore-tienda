"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CartItem, Product } from "@/types";
import { priceLine } from "@/lib/price";

type CartState = {
  items: CartItem[];
  isOpen: boolean;
  notice: string | null; // qué no se pudo volver a pedir
  open: () => void;
  close: () => void;
  addItem: (product: Product, quantity?: number) => void;
  addAgain: (
    lines: { product: Product; quantity: number }[],
    notice: string | null
  ) => void;
  sync: (products: Product[]) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  totalItems: () => number;
  subtotal: () => number;
};

function toCartItem(product: Product, quantity: number): CartItem {
  return {
    productId: product.id,
    name: product.name,
    slug: product.slug,
    unit: product.unit,
    unitPriceRetail: product.retailPrice,
    unitPriceWholesale: product.wholesalePrice,
    wholesaleMinQty: product.wholesaleMinQty,
    promo: product.promo,
    alcohol: product.alcohol,
    onSale: product.onSale,
    quantity,
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      notice: null,
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false, notice: null }),
      addItem: (product, quantity = 1) => {
        set({ isOpen: true });
        set((state) => {
          const existing = state.items.find((i) => i.productId === product.id);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.productId === product.id
                  ? { ...i, quantity: i.quantity + quantity }
                  : i
              ),
            };
          }
          return { items: [...state.items, toCartItem(product, quantity)] };
        });
      },
      // Con los precios de hoy. Lo que ya estaba no se suma: tocar dos veces
      // no pide el doble.
      addAgain: (lines, notice) => {
        set((state) => {
          const again = new Map(
            lines.map((l) => [l.product.id, toCartItem(l.product, l.quantity)])
          );
          for (const item of state.items) {
            const line = again.get(item.productId);
            if (line) line.quantity = Math.max(line.quantity, item.quantity);
          }
          return {
            isOpen: true,
            notice,
            items: [
              ...state.items.filter((i) => !again.has(i.productId)),
              ...again.values(),
            ],
          };
        });
      },
      // Precios de hoy, y afuera lo que ya no se vende.
      sync: (products) => {
        const { items } = get();
        const byId = new Map(products.map((p) => [p.id, p]));
        const next = items.flatMap((i) => {
          const product = byId.get(i.productId);
          return product ? [toCartItem(product, i.quantity)] : [];
        });
        const gone = items.filter((i) => !byId.has(i.productId));
        const repriced = next.filter((n) => {
          const before = items.find((i) => i.productId === n.productId)!;
          return priceLine(before).total !== priceLine(n).total;
        });
        const notes = [
          repriced.length > 0 &&
            `Cambió el precio de: ${repriced.map((i) => i.name).join(", ")}.`,
          gone.length > 0 &&
            `Ya no está disponible: ${gone.map((i) => i.name).join(", ")}.`,
        ].filter(Boolean);
        set(
          notes.length > 0
            ? { items: next, notice: notes.join(" ") }
            : { items: next }
        );
      },
      removeItem: (productId) => {
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        }));
      },
      setQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.productId === productId ? { ...i, quantity } : i
          ),
        }));
      },
      clear: () => set({ items: [] }),
      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: () =>
        get().items.reduce((sum, i) => sum + priceLine(i).total, 0),
    }),
    { name: "drugstore-cart", partialize: (state) => ({ items: state.items }) }
  )
);
