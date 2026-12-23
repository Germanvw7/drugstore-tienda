import { db } from "@/lib/db";
import { StoreId } from "@/data/stores";
import { businessDayRange } from "@/lib/business-day";
import { isWholesale, unitPriceFor } from "@/lib/price";
import { getAdminProduct } from "@/lib/products";
import { deductStock, restoreStock, StockError } from "@/lib/stock";
import { DayTotals, Sale, SaleItem } from "@/types";

type SaleRow = {
  id: string;
  storeId: StoreId;
  createdAt: string;
  itemsJson: string;
  total: number;
  voidedAt: string | null;
};

function rowToSale(row: SaleRow): Sale {
  return {
    id: row.id,
    storeId: row.storeId,
    createdAt: row.createdAt,
    items: JSON.parse(row.itemsJson),
    total: row.total,
    voidedAt: row.voidedAt ?? undefined,
  };
}

export function getSale(id: string): Sale | undefined {
  const row = db.prepare(`SELECT * FROM sales WHERE id = ?`).get(id) as
    | SaleRow
    | undefined;
  return row ? rowToSale(row) : undefined;
}

/**
 * Registra una venta de mostrador con los precios de la base. El id lo genera
 * la pantalla: si el mismo envío llega dos veces, no se registra de nuevo.
 */
export function createSale(
  id: string,
  storeId: StoreId,
  lines: { productId: string; quantity: number }[],
  allowNegative: boolean
): Sale {
  return db
    .transaction(() => {
      const existing = getSale(id);
      if (existing) return existing;

      const items: SaleItem[] = lines.map(({ productId, quantity }) => {
        const product = getAdminProduct(productId);
        if (!product) {
          throw new StockError("Uno de los productos ya no existe.");
        }
        if (product.retailPrice <= 0) {
          throw new StockError(
            `${product.name} no tiene precio. Cargalo en Productos antes de venderlo.`
          );
        }
        const priced = {
          quantity,
          unitPriceRetail: product.retailPrice,
          unitPriceWholesale: product.wholesalePrice,
          wholesaleMinQty: product.wholesaleMinQty,
        };
        const unitPrice = unitPriceFor(priced);
        return {
          productId,
          name: product.name,
          section: product.section,
          quantity,
          unitPrice,
          lineTotal: Math.round(unitPrice * quantity * 100) / 100,
          pricingMode: isWholesale(priced) ? "wholesale" : "retail",
        };
      });

      deductStock("venta", id, storeId, lines, { allowNegative });
      db.prepare(
        `INSERT INTO sales (id, storeId, createdAt, itemsJson, total) VALUES (?, ?, ?, ?, ?)`
      ).run(
        id,
        storeId,
        new Date().toISOString(),
        JSON.stringify(items),
        items.reduce((sum, i) => sum + i.lineTotal, 0)
      );
      return getSale(id) as Sale;
    })
    .immediate();
}

/** Anula la venta y devuelve su stock. Anular dos veces no hace nada más. */
export function voidSale(id: string): Sale | undefined {
  return db
    .transaction(() => {
      const { changes } = db
        .prepare(
          `UPDATE sales SET voidedAt = ? WHERE id = ? AND voidedAt IS NULL`
        )
        .run(new Date().toISOString(), id);
      if (changes > 0) restoreStock("venta_anulada", id);
      return getSale(id);
    })
    .immediate();
}

export function listSalesOfDay(storeId: StoreId, day: string): Sale[] {
  const rows = db
    .prepare(
      `SELECT * FROM sales WHERE storeId = ? AND createdAt >= ? AND createdAt < ?
       ORDER BY createdAt DESC`
    )
    .all(storeId, ...businessDayRange(day)) as SaleRow[];
  return rows.map(rowToSale);
}

export function dayTotals(sales: Sale[]): DayTotals {
  const totals: DayTotals = {
    mercaderia: 0,
    descartables: 0,
    total: 0,
    count: 0,
  };
  for (const sale of sales) {
    if (sale.voidedAt) continue;
    totals.count += 1;
    totals.total += sale.total;
    for (const item of sale.items) totals[item.section] += item.lineTotal;
  }
  return totals;
}
