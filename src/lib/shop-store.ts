"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { isStoreId, StoreId } from "@/data/stores";
import { useHydrated } from "@/lib/use-hydrated";
import { Product } from "@/types";

type ShopState = {
  storeId: StoreId | null;
  setStoreId: (id: StoreId) => void;
};

const useShopStore = create<ShopState>()(
  persist(
    (set) => ({ storeId: null, setStoreId: (storeId) => set({ storeId }) }),
    { name: "drugstore-local" }
  )
);

/** Local al que compra el cliente; null hasta que lo elige. */
export function useShop() {
  const hydrated = useHydrated();
  const { storeId, setStoreId } = useShopStore();
  return {
    storeId: hydrated && isStoreId(storeId) ? storeId : null,
    setStoreId,
    hydrated,
  };
}

/** Sin local elegido, un producto está agotado solo si no queda en ninguno. */
export function isSoldOut(
  product: Pick<Product, "soldOutAt">,
  storeId: StoreId | null,
  storeCount: number
): boolean {
  return storeId
    ? product.soldOutAt.includes(storeId)
    : product.soldOutAt.length === storeCount;
}
