"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useSyncExternalStore,
} from "react";
import { StoreId } from "@/data/stores";
import { storeStatus, StoreStatus } from "@/lib/hours";
import { Schedules } from "@/types";

const MINUTE_MS = 60_000;
const HoursContext = createContext<Schedules | null>(null);

/** Comparte los horarios con la barra del local y el checkout. */
export default function HoursProvider({
  schedules,
  children,
}: {
  schedules: Schedules;
  children: ReactNode;
}) {
  return (
    <HoursContext.Provider value={schedules}>{children}</HoursContext.Provider>
  );
}

function subscribe(onTick: () => void) {
  const timer = setInterval(onTick, 10_000);
  return () => clearInterval(timer);
}

/**
 * Estado del local, al día aunque la página quede abierta. Null hasta que
 * carga en el teléfono, que es el que sabe la hora.
 */
export function useStoreStatus(storeId: StoreId | null): StoreStatus | null {
  const schedules = useContext(HoursContext);
  const minute = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / MINUTE_MS),
    () => null
  );
  if (!schedules || !storeId || minute === null) return null;
  return storeStatus(schedules[storeId], minute * MINUTE_MS);
}
