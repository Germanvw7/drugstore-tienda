import { cache } from "react";
import { storeInfo } from "@/data/store-info";
import { db } from "@/lib/db";
import { DeliverySettings } from "@/types";

const KEY = "envios";
const MAX_ZONES = 60;

export const getDeliverySettings = cache(
  async (): Promise<DeliverySettings> => {
    const row = await db.get<{ value: string }>(
      `SELECT value FROM settings WHERE key = ?`,
      [KEY]
    );
    return row ? JSON.parse(row.value) : storeInfo.usualDelivery;
  }
);

export async function saveDeliverySettings(settings: DeliverySettings) {
  await db.run(
    `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    [KEY, JSON.stringify(settings)]
  );
}

/** Lee lo que manda el panel; null si algo no sirve. */
export function parseDeliverySettings(body: unknown): DeliverySettings | null {
  const { enabled, fee, freeFrom, minTotal, zones } = (body ?? {}) as Record<
    string,
    unknown
  >;
  const isPrice = (value: unknown): value is number =>
    Number.isInteger(value) &&
    Number(value) >= 0 &&
    Number(value) <= 10_000_000;
  if (
    typeof enabled !== "boolean" ||
    !isPrice(fee) ||
    !(freeFrom === null || (isPrice(freeFrom) && freeFrom > 0)) ||
    !isPrice(minTotal) ||
    !Array.isArray(zones) ||
    zones.length > MAX_ZONES ||
    !zones.every(
      (z) =>
        typeof z?.name === "string" &&
        z.name.trim() &&
        z.name.length <= 60 &&
        isPrice(z.fee)
    )
  ) {
    return null;
  }
  const clean = zones.map((z) => ({ name: z.name.trim(), fee: z.fee }));
  const names = new Set(clean.map((z) => z.name.toLowerCase()));
  if (names.size < clean.length) return null;
  return { enabled, fee, freeFrom, minTotal, zones: clean };
}
