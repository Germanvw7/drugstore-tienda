import { nanoid } from "nanoid";
import { StoreId } from "@/data/stores";
import { addDays, businessDay, isValidDay } from "@/lib/business-day";
import { db } from "@/lib/db";
import { Expiration } from "@/types";

const SOON_DAYS = 15;

/** Lo que vence hasta este día se avisa en la pantalla "Hoy". */
export function soonLimit(): string {
  return addDays(businessDay(), SOON_DAYS);
}

/** Lee una fecha de vencimiento opcional; undefined si no sirve. */
export function parseExpirationDay(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  return typeof value === "string" && isValidDay(value) ? value : undefined;
}

export async function addExpiration(
  productId: string,
  storeId: StoreId,
  day: string,
  quantity: number | null
) {
  await db.run(
    `INSERT INTO expirations (id, productId, storeId, day, quantity)
       VALUES (?, ?, ?, ?, ?)`,
    [nanoid(10), productId, storeId, day, quantity]
  );
}

/** Primero lo que vence antes. Lo que ya no tiene stock no se muestra. */
export async function listExpirations(): Promise<Expiration[]> {
  return db.all<Expiration>(
    `SELECT e.*, p.name FROM expirations e
       JOIN products p ON p.id = e.productId
       LEFT JOIN product_stock s
         ON s.productId = e.productId AND s.storeId = e.storeId
       WHERE s.stock IS NULL OR s.stock > 0
       ORDER BY e.day, p.name COLLATE NOCASE`
  );
}

export async function deleteExpiration(id: string) {
  await db.run(`DELETE FROM expirations WHERE id = ?`, [id]);
}
