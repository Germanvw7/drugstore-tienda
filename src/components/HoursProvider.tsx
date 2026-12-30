"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useSyncExternalStore,
} from "react";
import { StoreId } from "@/data/stores";
import { storeStatus, StoreStatus, timeSlots } from "@/lib/hours";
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
 * El horario del local y la hora, al día aunque la página quede abierta. Null
 * hasta que carga en el teléfono, que es el que sabe la hora.
 */
function useScheduleNow(storeId: StoreId | null) {
  const schedules = useContext(HoursContext);
  const minute = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / MINUTE_MS),
    () => null
  );
  if (!schedules || !storeId || minute === null) return null;
  return { schedule: schedules[storeId], now: minute * MINUTE_MS };
}

export function useStoreStatus(storeId: StoreId | null): StoreStatus | null {
  const current = useScheduleNow(storeId);
  return current && storeStatus(current.schedule, current.now);
}

/** Las horas que se pueden elegir para un pedido en ese local. */
export function useTimeSlots(storeId: StoreId | null) {
  const current = useScheduleNow(storeId);
  return current ? timeSlots(current.schedule, current.now) : [];
}
