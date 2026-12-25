import { nanoid } from "nanoid";
import { StoreId } from "@/data/stores";
import { db, transaction } from "@/lib/db";
import { sectionOf } from "@/lib/sections";
import { StockRequest, WaitedProduct } from "@/types";

const KEEP_MS = 90 * 24 * 60 * 60 * 1000;

/** Anota a quién avisarle. El mismo teléfono no se anota dos veces. */
export async function addStockRequest(
  productId: string,
  storeId: StoreId | null,
  phone: string
) {
  await transaction(async () => {
    const digits = phone.replace(/\D/g, "");
    const now = Date.now();
    // Un teléfono no se guarda para siempre.
    await db.run(`DELETE FROM stock_requests WHERE createdAt < ?`, [
      new Date(now - KEEP_MS).toISOString(),
    ]);
    await db.run(
      `DELETE FROM stock_requests
         WHERE productId = ? AND phone = ? AND storeId IS ?`,
      [productId, digits, storeId]
    );
    await db.run(
      `INSERT INTO stock_requests (id, productId, storeId, phone, createdAt)
         VALUES (?, ?, ?, ?, ?)`,
      [nanoid(10), productId, storeId, digits, new Date(now).toISOString()]
    );
  });
}

/** Primero los que ya volvieron y después los más pedidos. */
export async function listWaitedProducts(): Promise<WaitedProduct[]> {
  const rows = await db.all<
    Omit<StockRequest, "storeId"> & {
      storeId: StoreId | null;
      name: string;
      category: string;
      slug: string;
      available: number;
    }
  >(
    `SELECT r.*, p.name, p.category, p.slug, p.active = 1 AND EXISTS (
         SELECT 1 FROM product_stock s WHERE s.productId = r.productId
           AND s.stock > 0 AND (r.storeId IS NULL OR s.storeId = r.storeId)
       ) AS available
       FROM stock_requests r JOIN products p ON p.id = r.productId
       ORDER BY r.createdAt`
  );
  const products = new Map<string, WaitedProduct>();
  for (const { name, category, slug, available, storeId, ...request } of rows) {
    const product = products.get(request.productId) ?? {
      productId: request.productId,
      section: sectionOf(category),
      name,
      slug,
      requests: [],
    };
    product.requests.push({
      ...request,
      storeId: storeId ?? undefined,
      available: Boolean(available),
    });
    products.set(request.productId, product);
  }
  const back = (p: WaitedProduct) =>
    p.requests.some((r) => r.available) ? 1 : 0;
  return [...products.values()].sort(
    (a, b) => back(b) - back(a) || b.requests.length - a.requests.length
  );
}

export async function deleteStockRequest(id: string) {
  await db.run(`DELETE FROM stock_requests WHERE id = ?`, [id]);
}
