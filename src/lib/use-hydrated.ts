"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** true solo después de que el cliente hidrató: evita mismatches con estado persistido (carrito). */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
