import { db, transaction } from "@/lib/db";
import { storeAddress, StoreId, stores } from "@/data/stores";
import { addExpiration } from "@/lib/expirations";
import { currentOwner } from "@/lib/owners";
import {
  formatQty,
  lowStockMessage,
  roundQty,
  stockLabel,
} from "@/lib/quantity";
import { setCounting } from "@/lib/products";
import { sectionOf } from "@/lib/sections";
import {
  StaffLoad,
  StockAlert,
  StockMovement,
  StockMovementType,
} from "@/types";

/** Error con un mensaje pensado para mostrarle a la persona. */
export class StockError extends Error {}

/** No alcanza el stock: en el mostrador se puede confirmar igual. */
export class ShortStockError extends StockError {
  /** `products` va sin cantidades: es lo único que puede ver un cliente. */
  constructor(
    message: string,
    readonly products: string[]
  ) {
    super(message);
  }
}

type StockRow = { name: string; stock: number | null };
type Line = { productId: string; quantity: number };

async function getStockRow(
  productId: string,
  storeId: StoreId
): Promise<StockRow | undefined> {
  return (await db.get(
    `SELECT p.name, s.stock FROM products p
       LEFT JOIN product_stock s ON s.productId = p.id AND s.storeId = ?
       WHERE p.id = ?`,
    [storeId, productId]
  )) as StockRow | undefined;
}

async function applyMovement(
  productId: string,
  storeId: StoreId,
  type: StockMovementType,
  previous: number,
  next: number,
  extra: { note?: string; refId?: string; staffName?: string } = {}
) {
  // Un pedido lo hace el cliente, aunque ese teléfono sea el de un dueño.
  const byCustomer = type === "pedido" || type === "pedido_cancelado";
  const author =
    extra.staffName ?? (byCustomer ? null : (await currentOwner())?.name);
  await db.run(
    `INSERT INTO product_stock (productId, storeId, stock) VALUES (?, ?, ?)
     ON CONFLICT (productId, storeId) DO UPDATE SET stock = excluded.stock`,
    [productId, storeId, next]
  );
  await db.run(
    `INSERT INTO stock_movements
       (productId, storeId, createdAt, type, delta, stockAfter, note, refId, staffName)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      productId,
      storeId,
      new Date().toISOString(),
      type,
      roundQty(next - previous),
      next,
      extra.note ?? null,
      extra.refId ?? null,
      author ?? null,
    ]
  );
}

/** Lo que una venta o pedido tiene descontado hoy, por producto (negativo). */
async function netMovements(refId: string) {
  const rows = (await db.all(
    `SELECT productId, storeId, SUM(delta) AS net FROM stock_movements
       WHERE refId = ? GROUP BY productId, storeId`,
    [refId]
  )) as { productId: string; storeId: StoreId; net: number }[];
  return rows.map((r) => ({ ...r, net: roundQty(r.net) }));
}

/**
 * Descuenta el stock de una venta o un pedido. Los productos "sin contar" no
 * se tocan, y lo que esa venta o pedido ya tenga descontado no se repite.
 * Llamar dentro de una transacción.
 */
export async function deductStock(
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
    (await netMovements(refId))
      .filter((m) => m.storeId === storeId)
      .map((m) => [m.productId, m.net])
  );
  const missing: { name: string; detail: string }[] = [];
  for (const [productId, quantity] of wanted) {
    const row = await getStockRow(productId, storeId);
    if (!row || row.stock === null) continue;
    const pending = roundQty(quantity + (net.get(productId) ?? 0));
    if (pending <= 0) continue;
    const next = roundQty(row.stock - pending);
    if (next < 0 && !allowNegative) {
      missing.push({
        name: row.name,
        detail:
          row.stock <= 0
            ? "sin stock"
            : `${row.stock === 1 ? "queda" : "quedan"} ${formatQty(row.stock)}`,
      });
      continue;
    }
    await applyMovement(productId, storeId, type, row.stock, next, { refId });
  }

  if (missing.length > 0) {
    throw new ShortStockError(
      `No alcanza el stock. ${missing.map((m) => `${m.name}: ${m.detail}`).join(". ")}.`,
      missing.map((m) => m.name)
    );
  }
}

/**
 * Devuelve exactamente lo que esa venta o pedido había descontado. Repetir la
 * llamada no suma de nuevo. Llamar dentro de una transacción.
 */
export async function restoreStock(
  type: "venta_anulada" | "pedido_cancelado",
  refId: string
) {
  for (const { productId, storeId, net } of await netMovements(refId)) {
    if (net >= 0) continue;
    const row = await getStockRow(productId, storeId);
    if (!row || row.stock === null) continue;
    await applyMovement(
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

/**
 * Si un cliente puede pedir esa cantidad. "Sin contar" no pone límite. Sin
 * local elegido, alcanza con que se pueda en alguno.
 */
export async function hasStock(
  productId: string,
  storeId: StoreId | null,
  quantity: number
): Promise<boolean> {
  const active = await db.get(
    `SELECT 1 FROM products WHERE id = ? AND active = 1`,
    [productId]
  );
  if (!active) return false;
  const rows = await db.all<{ storeId: string; stock: number | null }>(
    `SELECT storeId, stock FROM product_stock WHERE productId = ?`,
    [productId]
  );
  const stock = new Map(rows.map((r) => [r.storeId, r.stock ?? Infinity]));
  return stores
    .filter((s) => storeId === null || s.id === storeId)
    .some((s) => (stock.get(s.id) ?? Infinity) >= quantity);
}

/** Cuántas cajas llegaron y cuántas unidades trae cada una. */
export type Boxes = { count: number; units: number };

function boxesLabel({ count, units }: Boxes): string {
  return `${formatQty(count)} ${count === 1 ? "caja" : "cajas"} de ${formatQty(units)}`;
}

/**
 * Suma mercadería que llegó, en unidades o por caja. Con `refId`, repetir el
 * mismo envío no suma de nuevo.
 */
export async function addIncoming(
  productId: string,
  storeId: StoreId,
  amount: number | Boxes,
  {
    expiresOn,
    ...extra
  }: {
    note?: string;
    refId?: string;
    staffName?: string;
    expiresOn?: string | null;
  } = {}
) {
  await transaction(async () => {
    const row = await getStockRow(productId, storeId);
    if (!row) throw new StockError("Producto no encontrado.");
    if (row.stock === null) {
      throw new StockError(
        extra.staffName
          ? "Este producto todavía no se contó en tu local. Avisale al dueño para que lo cuente primero."
          : "Este producto está sin contar. Hacé primero un conteo y después cargá los ingresos."
      );
    }
    if (
      extra.refId &&
      (await db.get(`SELECT 1 FROM stock_movements WHERE refId = ?`, [
        extra.refId,
      ]))
    ) {
      return;
    }

    let quantity: number;
    let note = extra.note;
    if (typeof amount === "number") {
      quantity = amount;
    } else {
      quantity = roundQty(amount.count * amount.units);
      const detail = boxesLabel(amount);
      note = note ? `${detail}. ${note}` : detail;
      await db.run(`UPDATE products SET unitsPerBox = ? WHERE id = ?`, [
        amount.units,
        productId,
      ]);
    }
    await applyMovement(
      productId,
      storeId,
      "ingreso",
      row.stock,
      roundQty(row.stock + quantity),
      { ...extra, note }
    );
    if (expiresOn) {
      await addExpiration(productId, storeId, expiresOn, quantity);
    }
  });
}

/** Descuenta lo que se tiró o se perdió. No puede ser más de lo que hay. */
export async function writeOff(
  productId: string,
  storeId: StoreId,
  quantity: number,
  reason: string,
  note?: string
) {
  await transaction(async () => {
    const row = await getStockRow(productId, storeId);
    if (!row) throw new StockError("Producto no encontrado.");
    if (row.stock === null) {
      throw new StockError("Este producto está sin contar. Contalo primero.");
    }
    if (quantity > row.stock) {
      throw new StockError(
        `El sistema marca ${formatQty(Math.max(0, row.stock))}. Si hay más, contalo primero.`
      );
    }
    await applyMovement(
      productId,
      storeId,
      "baja",
      row.stock,
      roundQty(row.stock - quantity),
      { note: note ? `${reason}. ${note}` : reason }
    );
  });
}

/**
 * Pasa mercadería de un local al otro: sale de uno y entra en el otro, o no
 * pasa nada. Repetir el mismo `refId` no la mueve de nuevo.
 */
export async function transferStock(
  productId: string,
  from: StoreId,
  to: StoreId,
  amount: number | Boxes,
  refId: string,
  note?: string
) {
  await transaction(async () => {
    const [origin, target] = [
      await getStockRow(productId, from),
      await getStockRow(productId, to),
    ];
    if (!origin || !target) throw new StockError("Producto no encontrado.");
    if (
      await db.get(`SELECT 1 FROM stock_movements WHERE refId = ?`, [refId])
    ) {
      return;
    }
    for (const [row, storeId] of [
      [origin, from],
      [target, to],
    ] as const) {
      if (row.stock === null) {
        throw new StockError(
          `En ${storeAddress(storeId)} este producto está sin contar. Contalo primero ahí.`
        );
      }
    }
    const [here, there] = [origin.stock!, target.stock!];
    const quantity =
      typeof amount === "number"
        ? amount
        : roundQty(amount.count * amount.units);
    if (quantity > here) {
      throw new StockError(
        `El sistema marca ${formatQty(Math.max(0, here))}. Si hay más, contalo primero.`
      );
    }
    const details = (direction: string) =>
      [direction, typeof amount !== "number" && boxesLabel(amount), note]
        .filter(Boolean)
        .join(". ");
    await applyMovement(
      productId,
      from,
      "pase",
      here,
      roundQty(here - quantity),
      { refId, note: details(`A ${storeAddress(to)}`) }
    );
    await applyMovement(
      productId,
      to,
      "pase",
      there,
      roundQty(there + quantity),
      { refId, note: details(`Desde ${storeAddress(from)}`) }
    );
  });
}

/** Lo último que cargó un empleado en su local, para que pueda revisarlo. */
export async function listStaffLoads(
  staffName: string,
  storeId: StoreId
): Promise<StaffLoad[]> {
  return db.all<StaffLoad>(
    `SELECT m.id, p.name, m.delta AS quantity, m.note, m.createdAt
       FROM stock_movements m JOIN products p ON p.id = m.productId
       WHERE m.staffName = ? AND m.storeId = ? AND m.type = 'ingreso'
       ORDER BY m.id DESC LIMIT 15`,
    [staffName, storeId]
  );
}

/** Fija la cantidad que se contó en el local, haya o no un conteo anterior. */
export async function setCount(
  productId: string,
  storeId: StoreId,
  counted: number,
  note?: string,
  /** Cómo se contó: en cajas de tantas unidades, o por unidad (null). */
  unitsPerBox?: number | null
) {
  await transaction(async () => {
    const row = await getStockRow(productId, storeId);
    if (!row) throw new StockError("Producto no encontrado.");
    if (unitsPerBox !== undefined) await setCounting(productId, unitsPerBox);
    await applyMovement(productId, storeId, "conteo", row.stock ?? 0, counted, {
      note,
    });
  });
}

/**
 * Suma lo recibido de un encargo. Devuelve los productos "sin contar", que no
 * se pueden sumar porque no se sabe cuántos había.
 * Llamar dentro de una transacción.
 */
export async function receiveStock(
  refId: string,
  storeId: StoreId,
  lines: (Line & { unitsPerBox?: number; expiresOn?: string | null })[]
): Promise<string[]> {
  const uncounted: string[] = [];
  for (const { productId, quantity, unitsPerBox, expiresOn } of lines) {
    if (quantity <= 0) continue;
    const row = await getStockRow(productId, storeId);
    if (!row) continue;
    if (unitsPerBox) {
      await db.run(`UPDATE products SET unitsPerBox = ? WHERE id = ?`, [
        unitsPerBox,
        productId,
      ]);
    }
    if (expiresOn) {
      await addExpiration(productId, storeId, expiresOn, quantity);
    }
    if (row.stock === null) {
      uncounted.push(row.name);
      continue;
    }
    await applyMovement(
      productId,
      storeId,
      "encargo",
      row.stock,
      roundQty(row.stock + quantity),
      {
        refId,
        note: unitsPerBox
          ? boxesLabel({
              count: roundQty(quantity / unitsPerBox),
              units: unitsPerBox,
            })
          : undefined,
      }
    );
  }
  return uncounted;
}

/** El mínimo es de cada local; el nombre en el aviso, del producto. */
export async function setStockAlert(
  productId: string,
  storeId: StoreId,
  minStock: number | null,
  alertName: string | null
) {
  await transaction(async () => {
    await db.run(
      `INSERT INTO product_stock (productId, storeId, minStock) VALUES (?, ?, ?)
       ON CONFLICT (productId, storeId) DO UPDATE SET minStock = excluded.minStock`,
      [productId, storeId, minStock]
    );
    await db.run(`UPDATE products SET alertName = ? WHERE id = ?`, [
      alertName,
      productId,
    ]);
  });
}

export async function listMovements(
  productId: string,
  storeId: StoreId,
  limit = 200
): Promise<StockMovement[]> {
  const rows = (await db.all(
    `SELECT * FROM stock_movements WHERE productId = ? AND storeId = ?
       ORDER BY id DESC LIMIT ?`,
    [productId, storeId, limit]
  )) as (Omit<StockMovement, "note" | "refId" | "staffName"> & {
    note: string | null;
    refId: string | null;
    staffName: string | null;
  })[];
  return rows.map((r) => ({
    ...r,
    note: r.note ?? undefined,
    refId: r.refId ?? undefined,
    staffName: r.staffName ?? undefined,
  }));
}

/** Productos contados que quedaron por debajo del mínimo de su local. */
export async function listStockAlerts(): Promise<StockAlert[]> {
  const rows =
    (await db.all(`SELECT p.id, p.name, p.category, p.alertName, p.countByBox, p.unitsPerBox,
         s.storeId, s.stock, s.minStock
       FROM product_stock s JOIN products p ON p.id = s.productId
       WHERE s.stock < s.minStock
       ORDER BY s.stock / s.minStock, p.name COLLATE NOCASE`)) as {
      id: string;
      name: string;
      category: string;
      alertName: string | null;
      countByBox: number;
      unitsPerBox: number | null;
      storeId: StoreId;
      stock: number;
      minStock: number;
    }[];
  return rows.map((r) => {
    const product = { ...r, countByBox: Boolean(r.countByBox) };
    return {
      productId: r.id,
      storeId: r.storeId,
      message: lowStockMessage(r.minStock, product),
      stock: r.stock,
      left: stockLabel(r.stock, product),
      section: sectionOf(r.category),
    };
  });
}
