"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useHydrated } from "@/lib/use-hydrated";

type FavoritesState = {
  ids: string[]; // el último que marcó, primero
  toggle: (id: string) => void;
  clear: () => void;
};

const NONE: string[] = [];

// Quedan en el teléfono del cliente, como sus pedidos.
const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set) => ({
      ids: NONE,
      toggle: (id) =>
        set(({ ids }) => ({
          ids: ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids],
        })),
      clear: () => set({ ids: NONE }),
    }),
    { name: "drugstore-favoritos" }
  )
);

export function useFavorites() {
  const hydrated = useHydrated();
  const state = useFavoritesStore();
  return { ...state, ids: hydrated ? state.ids : NONE, hydrated };
}
