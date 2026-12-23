import { nanoid } from "nanoid";
import { StoreId } from "@/data/stores";
import { db } from "@/lib/db";
import { getProductById } from "@/lib/products";
import { receiveStock, StockError } from "@/lib/stock";
import { Purchase } from "@/types";

type PurchaseRow = Omit<Purchase, "items" | "note" | "closedAt"> & {
  itemsJson: string;
  note: string | null;
  closedAt: string | null;
};

function rowToPurchase({ itemsJson, ...row }: PurchaseRow): Purchase {
  return {
    ...row,
    note: row.note ?? undefined,
    closedAt: row.closedAt ?? undefined,
    items: JSON.parse(itemsJson),
  };
}

export function getPurchase(id: string): Purchase | undefined {
  const row = db.prepare(`SELECT * FROM purchases WHERE id = ?`).get(id) as
    | PurchaseRow
    | undefined;
  return row ? rowToPurchase(row) : undefined;
}

/** Los pendientes primero, y después los últimos cerrados. */
export function listPurchases(storeId: StoreId): Purchase[] {
  const rows = db
    .prepare(
      `SELECT * FROM purchases WHERE storeId = ?
       ORDER BY status = 'pendiente' DESC, createdAt DESC LIMIT 100`
    )
    .all(storeId) as PurchaseRow[];
  return rows.map(rowToPurchase);
}

export function listSuppliers(): string[] {
  return db
    .prepare(
      `SELECT DISTINCT supplier FROM purchases ORDER BY supplier COLLATE NOCASE`
    )
    .pluck()
    .all() as string[];
}

export function createPurchase(input: {
  storeId: StoreId;
  supplier: string;
  note?: string;
  lines: { productId: string; quantity: number }[];
}): Purchase {
  const id = nanoid(10);
  const items = input.lines.map(({ productId, quantity }) => {
    const product = getProductById(productId);
    if (!product) throw new StockError("Uno de los productos ya no existe.");
    return { productId, name: product.name, quantity };
  });
  db.prepare(
    `INSERT INTO purchases (id, createdAt, storeId, supplier, note, status, itemsJson)
     VALUES (?, ?, ?, ?, ?, 'pendiente', ?)`
  ).run(
    id,
    new Date().toISOString(),
    input.storeId,
    input.supplier,
    input.note ?? null,
    JSON.stringify(items)
  );
  return getPurchase(id) as Purchase;
}

/**
 * Cierra el encargo con lo que llegó de verdad y lo suma al stock. Si ya
 * estaba cerrado no hace nada, así recibirlo dos veces no suma dos veces.
 */
export function receivePurchase(
  id: string,
  received: Map<string, number>
): { purchase: Purchase; uncounted: string[] } | undefined {
  return db
    .transaction(() => {
      const purchase = getPurchase(id);
      if (!purchase) return undefined;
      if (purchase.status !== "pendiente") return { purchase, uncounted: [] };

      const items = purchase.items.map((i) => ({
        ...i,
        received: received.get(i.productId) ?? 0,
      }));
      db.prepare(
        `UPDATE purchases SET status = 'recibido', closedAt = ?, itemsJson = ? WHERE id = ?`
      ).run(new Date().toISOString(), JSON.stringify(items), id);
      const uncounted = receiveStock(
        id,
        purchase.storeId,
        items.map((i) => ({ productId: i.productId, quantity: i.received }))
      );
      return { purchase: getPurchase(id) as Purchase, uncounted };
    })
    .immediate();
}

export function cancelPurchase(id: string): Purchase | undefined {
  db.prepare(
    `UPDATE purchases SET status = 'cancelado', closedAt = ?
     WHERE id = ? AND status = 'pendiente'`
  ).run(new Date().toISOString(), id);
  return getPurchase(id);
}
