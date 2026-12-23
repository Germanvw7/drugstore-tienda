import { db, transaction } from "@/lib/db";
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

export async function getSale(id: string): Promise<Sale | undefined> {
  const row = (await db.get(`SELECT * FROM sales WHERE id = ?`, [id])) as
    | SaleRow
    | undefined;
  return row ? rowToSale(row) : undefined;
}

/**
 * Registra una venta de mostrador con los precios de la base. El id lo genera
 * la pantalla: si el mismo envío llega dos veces, no se registra de nuevo.
 */
export async function createSale(
  id: string,
  storeId: StoreId,
  lines: { productId: string; quantity: number }[],
  allowNegative: boolean
): Promise<Sale> {
  return transaction(async () => {
    const existing = await getSale(id);
    if (existing) return existing;

    const items: SaleItem[] = [];
    for (const { productId, quantity } of lines) {
      const product = await getAdminProduct(productId);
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
      items.push({
        productId,
        name: product.name,
        section: product.section,
        quantity,
        unitPrice,
        lineTotal: Math.round(unitPrice * quantity * 100) / 100,
        pricingMode: isWholesale(priced) ? "wholesale" : "retail",
      });
    }

    await deductStock("venta", id, storeId, lines, { allowNegative });
    await db.run(
      `INSERT INTO sales (id, storeId, createdAt, itemsJson, total) VALUES (?, ?, ?, ?, ?)`,
      [
        id,
        storeId,
        new Date().toISOString(),
        JSON.stringify(items),
        items.reduce((sum, i) => sum + i.lineTotal, 0),
      ]
    );
    return (await getSale(id)) as Sale;
  });
}

/** Anula la venta y devuelve su stock. Anular dos veces no hace nada más. */
export async function voidSale(id: string): Promise<Sale | undefined> {
  return transaction(async () => {
    const changes = await db.run(
      `UPDATE sales SET voidedAt = ? WHERE id = ? AND voidedAt IS NULL`,
      [new Date().toISOString(), id]
    );
    if (changes > 0) await restoreStock("venta_anulada", id);
    return await getSale(id);
  });
}

export async function listSalesOfDay(
  storeId: StoreId,
  day: string
): Promise<Sale[]> {
  const rows = (await db.all(
    `SELECT * FROM sales WHERE storeId = ? AND createdAt >= ? AND createdAt < ?
       ORDER BY createdAt DESC`,
    [storeId, ...businessDayRange(day)]
  )) as SaleRow[];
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
