import { StoreId } from "@/data/stores";
import { businessDayRange } from "@/lib/business-day";
import { db, transaction } from "@/lib/db";
import { listOrdersBetween, listOrdersCollected } from "@/lib/orders";
import { netTotal } from "@/lib/price";
import { listSalesOfDay } from "@/lib/sales";
import { CashClosing, CashClosingInput, CashDay } from "@/types";

export async function getCashDay(
  storeId: StoreId,
  day: string
): Promise<CashDay> {
  const range = businessDayRange(day);
  const result: CashDay = {
    counter: {
      efectivo: 0,
      mercadopago: 0,
      transferencia: 0,
      tarjeta: 0,
      sin_anotar: 0,
    },
    online: { efectivo: 0, mercadopago: 0, transferencia: 0 },
    pendingCount: 0,
    pendingTotal: 0,
  };
  for (const sale of await listSalesOfDay(storeId, day)) {
    if (sale.voidedAt) continue;
    result.counter[sale.paymentMethod ?? "sin_anotar"] += sale.total;
  }
  for (const order of await listOrdersCollected(storeId, ...range)) {
    result.online[order.paymentMethod] += netTotal(order);
  }
  for (const order of await listOrdersBetween(storeId, ...range)) {
    if (order.collectedAt || order.status === "cancelado") continue;
    result.pendingCount += 1;
    result.pendingTotal += netTotal(order);
  }
  return result;
}

/** Efectivo que entró en la jornada, de mostrador y de pedidos. */
export function cashIn(day: CashDay): number {
  return day.counter.efectivo + day.online.efectivo;
}

export async function getClosing(
  storeId: StoreId,
  day: string
): Promise<CashClosing | undefined> {
  const row = await db.get<Omit<CashClosing, "note"> & { note: string | null }>(
    `SELECT opening, withdrawn, counted, expected, note, closedAt
       FROM cash_closings WHERE storeId = ? AND day = ?`,
    [storeId, day]
  );
  return row && { ...row, note: row.note ?? undefined };
}

/** El cambio con el que se empezó la última vez, para no escribirlo siempre. */
export async function lastOpening(
  storeId: StoreId,
  before: string
): Promise<number> {
  const row = await db.get<{ opening: number }>(
    `SELECT opening FROM cash_closings WHERE storeId = ? AND day < ?
       ORDER BY day DESC LIMIT 1`,
    [storeId, before]
  );
  return row?.opening ?? 0;
}

/** Cierra la caja con las ventas de ese momento. */
export async function closeCash(
  storeId: StoreId,
  day: string,
  { opening, withdrawn, counted, note }: CashClosingInput
): Promise<CashClosing> {
  return transaction(async () => {
    const expected =
      opening + cashIn(await getCashDay(storeId, day)) - withdrawn;
    await db.run(
      `INSERT OR REPLACE INTO cash_closings
         (storeId, day, opening, withdrawn, counted, expected, note, closedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        storeId,
        day,
        opening,
        withdrawn,
        counted,
        expected,
        note ?? null,
        new Date().toISOString(),
      ]
    );
    return (await getClosing(storeId, day)) as CashClosing;
  });
}
