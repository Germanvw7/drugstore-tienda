import { db } from "@/lib/db";
import { StoreId } from "@/data/stores";
import { formatQty, roundQty } from "@/lib/quantity";
import { sectionOf } from "@/lib/sections";
import { StockAlert, StockMovement, StockMovementType } from "@/types";

/** Error con un mensaje pensado para mostrarle a la persona. */
export class StockError extends Error {}

/** No alcanza el stock: en el mostrador se puede confirmar igual. */
export class ShortStockError extends StockError {}

type StockRow = { name: string; stock: number | null };
type Line = { productId: string; quantity: number };

function getStockRow(
  productId: string,
  storeId: StoreId
): StockRow | undefined {
  return db
    .prepare(
      `SELECT p.name, s.stock FROM products p
       LEFT JOIN product_stock s ON s.productId = p.id AND s.storeId = ?
       WHERE p.id = ?`
    )
    .get(storeId, productId) as StockRow | undefined;
}

function applyMovement(
  productId: string,
  storeId: StoreId,
  type: StockMovementType,
  previous: number,
  next: number,
  extra: { note?: string; refId?: string } = {}
) {
  db.prepare(
    `INSERT INTO product_stock (productId, storeId, stock) VALUES (?, ?, ?)
     ON CONFLICT (productId, storeId) DO UPDATE SET stock = excluded.stock`
  ).run(productId, storeId, next);
  db.prepare(
    `INSERT INTO stock_movements
       (productId, storeId, createdAt, type, delta, stockAfter, note, refId)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    productId,
    storeId,
    new Date().toISOString(),
    type,
    roundQty(next - previous),
    next,
    extra.note ?? null,
    extra.refId ?? null
  );
}

/** Lo que una venta o pedido tiene descontado hoy, por producto (negativo). */
function netMovements(refId: string) {
  const rows = db
    .prepare(
      `SELECT productId, storeId, SUM(delta) AS net FROM stock_movements
       WHERE refId = ? GROUP BY productId, storeId`
    )
    .all(refId) as { productId: string; storeId: StoreId; net: number }[];
  return rows.map((r) => ({ ...r, net: roundQty(r.net) }));
}

/**
 * Descuenta el stock de una venta o un pedido. Los productos "sin contar" no
 * se tocan, y lo que esa venta o pedido ya tenga descontado no se repite.
 * Llamar dentro de una transacción.
 */
export function deductStock(
  type: "venta" | "pedido",
  refId: string,
  storeId: StoreId,
  lines: Line[],
  { allowNegative }: { allowNegative: boolean }
) {
  const wanted = new Map<string, number>();
  for (const { productId, quantity } of lines) {
    wanted.set(productId, roundQty((wanted.get(productId) ?? 0) + quantity));
  }

  const net = new Map(
    netMovements(refId)
      .filter((m) => m.storeId === storeId)
      .map((m) => [m.productId, m.net])
  );
  const missing: string[] = [];
  for (const [productId, quantity] of wanted) {
    const row = getStockRow(productId, storeId);
    if (!row || row.stock === null) continue;
    const pending = roundQty(quantity + (net.get(productId) ?? 0));
    if (pending <= 0) continue;
    const next = roundQty(row.stock - pending);
    if (next < 0 && !allowNegative) {
      missing.push(
        row.stock <= 0
          ? `${row.name}: sin stock`
          : `${row.name}: ${row.stock === 1 ? "queda" : "quedan"} ${formatQty(row.stock)}`
      );
      continue;
    }
    applyMovement(productId, storeId, type, row.stock, next, { refId });
  }

  if (missing.length > 0) {
    throw new ShortStockError(`No alcanza el stock. ${missing.join(". ")}.`);
  }
}

/**
 * Devuelve exactamente lo que esa venta o pedido había descontado. Repetir la
 * llamada no suma de nuevo. Llamar dentro de una transacción.
 */
export function restoreStock(
  type: "venta_anulada" | "pedido_cancelado",
  refId: string
) {
  for (const { productId, storeId, net } of netMovements(refId)) {
    if (net >= 0) continue;
    const row = getStockRow(productId, storeId);
    if (!row || row.stock === null) continue;
    applyMovement(
      productId,
      storeId,
      type,
      row.stock,
      roundQty(row.stock - net),
      {
        refId,
      }
    );
  }
}

export function addIncoming(
  productId: string,
  storeId: StoreId,
  quantity: number,
  note?: string
) {
  db.transaction(() => {
    const row = getStockRow(productId, storeId);
    if (!row) throw new StockError("Producto no encontrado.");
    if (row.stock === null) {
      throw new StockError(
        "Este producto está sin contar. Hacé primero un conteo y después cargá los ingresos."
      );
    }
    applyMovement(
      productId,
      storeId,
      "ingreso",
      row.stock,
      roundQty(row.stock + quantity),
      {
        note,
      }
    );
  }).immediate();
}

/** Fija la cantidad que se contó en el local, haya o no un conteo anterior. */
export function setCount(
  productId: string,
  storeId: StoreId,
  counted: number,
  note?: string
) {
  db.transaction(() => {
    const row = getStockRow(productId, storeId);
    if (!row) throw new StockError("Producto no encontrado.");
    applyMovement(productId, storeId, "conteo", row.stock ?? 0, counted, {
      note,
    });
  }).immediate();
}

/**
 * Suma lo recibido de un encargo. Devuelve los productos "sin contar", que no
 * se pueden sumar porque no se sabe cuántos había.
 * Llamar dentro de una transacción.
 */
export function receiveStock(
  refId: string,
  storeId: StoreId,
  lines: Line[]
): string[] {
  const uncounted: string[] = [];
  for (const { productId, quantity } of lines) {
    if (quantity <= 0) continue;
    const row = getStockRow(productId, storeId);
    if (!row) continue;
    if (row.stock === null) {
      uncounted.push(row.name);
      continue;
    }
    applyMovement(
      productId,
      storeId,
      "encargo",
      row.stock,
      roundQty(row.stock + quantity),
      { refId }
    );
  }
  return uncounted;
}

/** El mínimo es de cada local; el nombre en el aviso, del producto. */
export function setStockAlert(
  productId: string,
  storeId: StoreId,
  minStock: number | null,
  alertName: string | null
) {
  db.transaction(() => {
    db.prepare(
      `INSERT INTO product_stock (productId, storeId, minStock) VALUES (?, ?, ?)
       ON CONFLICT (productId, storeId) DO UPDATE SET minStock = excluded.minStock`
    ).run(productId, storeId, minStock);
    db.prepare(`UPDATE products SET alertName = ? WHERE id = ?`).run(
      alertName,
      productId
    );
  }).immediate();
}

export function listMovements(
  productId: string,
  storeId: StoreId,
  limit = 200
): StockMovement[] {
  const rows = db
    .prepare(
      `SELECT * FROM stock_movements WHERE productId = ? AND storeId = ?
       ORDER BY id DESC LIMIT ?`
    )
    .all(productId, storeId, limit) as (Omit<
    StockMovement,
    "note" | "refId"
  > & {
    note: string | null;
    refId: string | null;
  })[];
  return rows.map((r) => ({
    ...r,
    note: r.note ?? undefined,
    refId: r.refId ?? undefined,
  }));
}

/** Productos contados que quedaron por debajo del mínimo de su local. */
export function listStockAlerts(): StockAlert[] {
  const rows = db
    .prepare(
      `SELECT p.id, p.name, p.category, p.alertName, s.storeId, s.stock, s.minStock
       FROM product_stock s JOIN products p ON p.id = s.productId
       WHERE s.stock < s.minStock
       ORDER BY s.stock / s.minStock, p.name COLLATE NOCASE`
    )
    .all() as {
    id: string;
    name: string;
    category: string;
    alertName: string | null;
    storeId: StoreId;
    stock: number;
    minStock: number;
  }[];
  return rows.map((r) => ({
    productId: r.id,
    storeId: r.storeId,
    message: `Hay menos de ${formatQty(r.minStock)} ${
      r.alertName ?? `de "${r.name}"`
    }`,
    stock: r.stock,
    section: sectionOf(r.category),
  }));
}
