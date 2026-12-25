import { nanoid } from "nanoid";
import { StoreId } from "@/data/stores";
import { db, transaction } from "@/lib/db";
import { getProductById } from "@/lib/products";
import { receiveStock, StockError } from "@/lib/stock";
import { learnSupplier } from "@/lib/suppliers";
import { Purchase, PurchaseItem } from "@/types";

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

export async function getPurchase(id: string): Promise<Purchase | undefined> {
  const row = (await db.get(`SELECT * FROM purchases WHERE id = ?`, [id])) as
    | PurchaseRow
    | undefined;
  return row ? rowToPurchase(row) : undefined;
}

/** Los pendientes primero, y después los últimos cerrados. */
export async function listPurchases(storeId: StoreId): Promise<Purchase[]> {
  const rows = (await db.all(
    `SELECT * FROM purchases WHERE storeId = ?
       ORDER BY status = 'pendiente' DESC, createdAt DESC LIMIT 100`,
    [storeId]
  )) as PurchaseRow[];
  return rows.map(rowToPurchase);
}

export async function createPurchase(input: {
  storeId: StoreId;
  supplier: string;
  note?: string;
  lines: { productId: string; quantity: number; unitsPerBox?: number }[];
}): Promise<Purchase> {
  const id = nanoid(10);
  await transaction(async () => {
    const items: PurchaseItem[] = [];
    for (const { productId, quantity, unitsPerBox } of input.lines) {
      const product = await getProductById(productId);
      if (!product) throw new StockError("Uno de los productos ya no existe.");
      items.push({ productId, name: product.name, quantity, unitsPerBox });
    }
    const supplier = await learnSupplier(
      input.supplier,
      items.map((i) => i.productId)
    );
    await db.run(
      `INSERT INTO purchases (id, createdAt, storeId, supplier, note, status, itemsJson)
       VALUES (?, ?, ?, ?, ?, 'pendiente', ?)`,
      [
        id,
        new Date().toISOString(),
        input.storeId,
        supplier,
        input.note ?? null,
        JSON.stringify(items),
      ]
    );
  });
  return (await getPurchase(id)) as Purchase;
}

/** Cuánto llegó de un producto, en unidades. */
export type Received = {
  quantity: number;
  unitsPerBox?: number;
  expiresOn: string | null;
};

/**
 * Cierra el encargo con lo que llegó de verdad y lo suma al stock. Si ya
 * estaba cerrado no hace nada, así recibirlo dos veces no suma dos veces.
 */
export async function receivePurchase(
  id: string,
  received: Map<string, Received>
): Promise<{ purchase: Purchase; uncounted: string[] } | undefined> {
  return transaction(async () => {
    const purchase = await getPurchase(id);
    if (!purchase) return undefined;
    if (purchase.status !== "pendiente") return { purchase, uncounted: [] };

    const items = purchase.items.map((i) => ({
      ...i,
      received: received.get(i.productId)?.quantity ?? 0,
    }));
    await db.run(
      `UPDATE purchases SET status = 'recibido', closedAt = ?, itemsJson = ? WHERE id = ?`,
      [new Date().toISOString(), JSON.stringify(items), id]
    );
    const uncounted = await receiveStock(
      id,
      purchase.storeId,
      items.map((i) => ({
        ...received.get(i.productId),
        productId: i.productId,
        quantity: i.received,
      }))
    );
    return { purchase: (await getPurchase(id)) as Purchase, uncounted };
  });
}

export async function cancelPurchase(
  id: string
): Promise<Purchase | undefined> {
  await db.run(
    `UPDATE purchases SET status = 'cancelado', closedAt = ?
     WHERE id = ? AND status = 'pendiente'`,
    [new Date().toISOString(), id]
  );
  return await getPurchase(id);
}
