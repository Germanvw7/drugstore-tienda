import { nanoid } from "nanoid";
import { StoreId } from "@/data/stores";
import {
  addDays,
  businessDay,
  daysUntil,
  isValidDay,
  SOON_DAYS,
  timeLeft,
} from "@/lib/business-day";
import { db } from "@/lib/db";
import { Expiration, ExpirationAlert } from "@/types";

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
  const rows = await db.all<
    Omit<Expiration, "countByBox"> & { countByBox: number }
  >(
    `SELECT e.id, e.productId, e.storeId, e.day, e.quantity, p.name,
         p.countByBox, p.unitsPerBox FROM expirations e
       JOIN products p ON p.id = e.productId
       LEFT JOIN product_stock s
         ON s.productId = e.productId AND s.storeId = e.storeId
       WHERE s.stock IS NULL OR s.stock > 0
       ORDER BY e.day, p.name COLLATE NOCASE`
  );
  return rows.map((r) => ({ ...r, countByBox: Boolean(r.countByBox) }));
}

/** Lo vencido y lo que vence pronto, con el texto del aviso. */
export async function listExpirationAlerts(): Promise<ExpirationAlert[]> {
  const limit = soonLimit();
  return (await listExpirations())
    .filter((e) => e.day <= limit)
    .map((e) => ({
      id: e.id,
      storeId: e.storeId,
      message: `${e.name}: ${timeLeft(daysUntil(e.day)).toLowerCase()}`,
    }));
}

export async function deleteExpiration(id: string) {
  await db.run(`DELETE FROM expirations WHERE id = ?`, [id]);
}
