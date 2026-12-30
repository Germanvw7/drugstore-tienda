import { db, transaction } from "@/lib/db";
import { StoreId } from "@/data/stores";
import { businessDayRange } from "@/lib/business-day";
import { listOrdersBetween } from "@/lib/orders";
import { netTotal, pricedProduct, priceLine } from "@/lib/price";
import { getAdminProduct } from "@/lib/products";
import { deductStock, restoreStock, StockError } from "@/lib/stock";
import { sectionOf } from "@/lib/sections";
import { DayTotals, Order, Sale, SaleItem, SalePayment } from "@/types";

type SaleRow = {
  id: string;
  storeId: StoreId;
  createdAt: string;
  itemsJson: string;
  total: number;
  voidedAt: string | null;
  paymentMethod: SalePayment | null;
};

function rowToSale(row: SaleRow): Sale {
  return {
    id: row.id,
    storeId: row.storeId,
    createdAt: row.createdAt,
    items: JSON.parse(row.itemsJson),
    total: row.total,
    paymentMethod: row.paymentMethod ?? undefined,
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
  allowNegative: boolean,
  paymentMethod: SalePayment | null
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
      const price = priceLine(pricedProduct(product, quantity));
      items.push({
        productId,
        name: product.name,
        section: product.section,
        quantity,
        unitPrice: price.unitPrice,
        lineTotal: price.total,
        pricingMode: price.mode,
        promo: price.mode === "promo" ? product.promo : undefined,
        cost: product.cost,
      });
    }

    await deductStock("venta", id, storeId, lines, { allowNegative });
    await db.run(
      `INSERT INTO sales (id, storeId, createdAt, itemsJson, total, paymentMethod)
         VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        storeId,
        new Date().toISOString(),
        JSON.stringify(items),
        items.reduce((sum, i) => sum + i.lineTotal, 0),
        paymentMethod,
      ]
    );
    return (await getSale(id)) as Sale;
  });
}

/** Corrige cómo se cobró. Devuelve si la venta existe. */
export async function setSalePayment(
  id: string,
  paymentMethod: SalePayment
): Promise<boolean> {
  const changes = await db.run(
    `UPDATE sales SET paymentMethod = ? WHERE id = ?`,
    [paymentMethod, id]
  );
  return changes > 0;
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

/** Ventas de mostrador entre dos momentos, también las anuladas. */
export async function listSalesBetween(
  storeId: StoreId,
  range: [from: string, to: string]
): Promise<Sale[]> {
  const rows = (await db.all(
    `SELECT * FROM sales WHERE storeId = ? AND createdAt >= ? AND createdAt < ?
       ORDER BY createdAt DESC`,
    [storeId, ...range]
  )) as SaleRow[];
  return rows.map(rowToSale);
}

export function listSalesOfDay(storeId: StoreId, day: string): Promise<Sale[]> {
  return listSalesBetween(storeId, businessDayRange(day));
}

/** Un pedido es una venta si no se canceló ni se espera su pago online. */
export function isOnlineSale(order: Order): boolean {
  return (
    order.status !== "cancelado" &&
    order.paymentStatus !== "refunded" &&
    (order.paymentMethod !== "mercadopago" || order.paymentStatus === "paid")
  );
}

/** Lo que se le cobró de un pedido, sin lo que faltó ni lo reintegrado. */
export function chargedItems(order: Order): Order["items"] {
  return order.items.filter(
    (item) =>
      !item.refunded &&
      !(
        order.missingAmount > 0 && order.preparation[item.productId] === "falta"
      )
  );
}

/** Mostrador y página juntos, según el día en que se hizo cada venta. */
export async function dayTotals(
  storeId: StoreId,
  day: string
): Promise<DayTotals> {
  const totals: DayTotals = {
    mercaderia: 0,
    descartables: 0,
    counter: 0,
    counterCount: 0,
    online: 0,
    onlineCount: 0,
    delivery: 0,
    total: 0,
  };

  for (const sale of await listSalesOfDay(storeId, day)) {
    if (sale.voidedAt) continue;
    totals.counterCount += 1;
    totals.counter += sale.total;
    for (const item of sale.items) totals[item.section] += item.lineTotal;
  }

  const orders = (
    await listOrdersBetween(storeId, ...businessDayRange(day))
  ).filter(isOnlineSale);
  const categories = new Map(
    orders.length > 0
      ? (
          await db.all<{ id: string; category: string }>(
            `SELECT id, category FROM products`
          )
        ).map((p) => [p.id, p.category])
      : []
  );
  for (const order of orders) {
    const amount = netTotal(order);
    if (amount <= 0) continue;
    totals.onlineCount += 1;
    totals.online += amount;
    totals.delivery += order.deliveryFee;
    for (const item of chargedItems(order)) {
      totals[sectionOf(categories.get(item.productId) ?? "")] += item.lineTotal;
    }
  }

  totals.total = totals.counter + totals.online;
  return totals;
}
