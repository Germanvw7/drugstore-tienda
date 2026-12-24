import { cache } from "react";
import { storeInfo } from "@/data/store-info";
import { isStoreId, StoreId, stores } from "@/data/stores";
import { addDays, businessDay } from "@/lib/business-day";
import { db, transaction } from "@/lib/db";
import { DayHours, Schedules } from "@/types";

/** Horario de cada local, con los días puntuales de ayer en adelante. */
export const getSchedules = cache(async (): Promise<Schedules> => {
  // `day` es el día de la semana ("0" a "6") o una fecha.
  const rows = await db.all<{
    storeId: string;
    day: string;
    open: string | null;
    close: string | null;
  }>(
    `SELECT storeId, day, open, close FROM store_hours
       WHERE length(day) = 1 OR day >= ? ORDER BY day`,
    [addDays(businessDay(), -1)]
  );
  const schedules = Object.fromEntries(
    stores.map((s) => [s.id, { week: [...storeInfo.usualWeek], days: {} }])
  ) as Schedules;
  for (const { storeId, day, open, close } of rows) {
    if (!isStoreId(storeId)) continue;
    const hours = open && close ? { open, close } : null;
    if (day.length === 1) schedules[storeId].week[Number(day)] = hours;
    else schedules[storeId].days[day] = hours;
  }
  return schedules;
});

async function save(storeId: StoreId, day: string, hours: DayHours) {
  await db.run(
    `INSERT INTO store_hours (storeId, day, open, close) VALUES (?, ?, ?, ?)
       ON CONFLICT (storeId, day)
       DO UPDATE SET open = excluded.open, close = excluded.close`,
    [storeId, day, hours?.open ?? null, hours?.close ?? null]
  );
}

/** El horario de todas las semanas, de domingo a sábado. */
export async function saveWeek(storeIds: StoreId[], week: DayHours[]) {
  await transaction(async () => {
    for (const storeId of storeIds) {
      for (const [i, hours] of week.entries()) {
        await save(storeId, String(i), hours);
      }
    }
  });
}

/** El horario de una sola fecha, sin tocar el resto. */
export async function saveDay(
  storeIds: StoreId[],
  day: string,
  hours: DayHours
) {
  await transaction(async () => {
    for (const storeId of storeIds) await save(storeId, day, hours);
  });
}

/** Esa fecha vuelve al horario de todas las semanas. */
export async function clearDay(storeIds: StoreId[], day: string) {
  await transaction(async () => {
    for (const storeId of storeIds) {
      await db.run(`DELETE FROM store_hours WHERE storeId = ? AND day = ?`, [
        storeId,
        day,
      ]);
    }
  });
}
