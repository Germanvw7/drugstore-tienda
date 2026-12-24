import { nanoid } from "nanoid";
import { db, transaction } from "@/lib/db";
import { StoreId } from "@/data/stores";
import { findCoupon } from "@/lib/coupons";
import { refundDue } from "@/lib/price";
import { matchesSearch } from "@/lib/search";
import { deductStock, restoreStock } from "@/lib/stock";
import {
  Order,
  OrderItem,
  OrderRefund,
  DeliveryMethod,
  PaymentMethod,
  PaymentStatus,
  OrderStatus,
  SubstitutionPolicy,
} from "@/types";

type CreateOrderInput = {
  storeId: StoreId;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryMethod: DeliveryMethod;
  address?: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  cashWith?: number;
  substitutionPolicy: SubstitutionPolicy;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  couponCode?: string;
  discount?: number;
  wantedAt?: string;
};

/** Costo de una unidad de cada producto que lo tiene cargado. */
async function productCosts(ids: string[]): Promise<Record<string, number>> {
  const rows = await db.all<{ id: string; cost: number }>(
    `SELECT id, cost FROM products WHERE cost IS NOT NULL
       AND id IN (${ids.map(() => "?").join(", ")})`,
    ids
  );
  return Object.fromEntries(rows.map((r) => [r.id, r.cost]));
}

/**
 * Los costos del día en que se hizo cada pedido. Van aparte porque el pedido
 * lo ve el cliente.
 */
export async function listOrderCosts(
  from: string,
  to: string
): Promise<Map<string, Record<string, number>>> {
  const rows = await db.all<{ id: string; costsJson: string }>(
    `SELECT id, costsJson FROM orders
       WHERE createdAt >= ? AND createdAt < ? AND costsJson IS NOT NULL`,
    [from, to]
  );
  return new Map(rows.map((r) => [r.id, JSON.parse(r.costsJson)]));
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const order: Order = {
    id: nanoid(10),
    createdAt: new Date().toISOString(),
    paymentStatus: "pending",
    status: "nuevo",
    refunds: [],
    preparation: {},
    refundedAmount: 0,
    missingAmount: 0,
    ...input,
  };

  // El pedido y el descuento de stock entran juntos o no entra ninguno.
  await transaction(async () => {
    if (order.couponCode) {
      await findCoupon(order.couponCode, order.customerPhone);
    }
    await deductStock("pedido", order.id, input.storeId, order.items, {
      allowNegative: false,
    });
    await db.run(
      `INSERT INTO orders (
      id, createdAt, customerName, customerPhone, customerEmail,
      deliveryMethod, address, notes, paymentMethod, paymentStatus, status,
      substitutionPolicy, itemsJson, subtotal, deliveryFee, total,
      mpPreferenceId, mpPaymentId, refundsJson, refundedAmount, storeId, cashWith,
      costsJson, couponCode, discount, wantedAt
    ) VALUES (@id, @createdAt, @customerName, @customerPhone, @customerEmail,
      @deliveryMethod, @address, @notes, @paymentMethod, @paymentStatus, @status,
      @substitutionPolicy, @itemsJson, @subtotal, @deliveryFee, @total,
      @mpPreferenceId, @mpPaymentId, @refundsJson, @refundedAmount, @storeId, @cashWith,
      @costsJson, @couponCode, @discount, @wantedAt)`,
      {
        id: order.id,
        createdAt: order.createdAt,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryMethod: order.deliveryMethod,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        status: order.status,
        substitutionPolicy: order.substitutionPolicy,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        total: order.total,
        refundedAmount: order.refundedAmount,
        storeId: input.storeId,
        customerEmail: order.customerEmail ?? null,
        address: order.address ?? null,
        notes: order.notes ?? null,
        itemsJson: JSON.stringify(order.items),
        cashWith: order.cashWith ?? null,
        couponCode: order.couponCode ?? null,
        discount: order.discount ?? null,
        wantedAt: order.wantedAt ?? null,
        mpPreferenceId: null,
        mpPaymentId: null,
        refundsJson: JSON.stringify(order.refunds),
        costsJson: JSON.stringify(
          await productCosts(order.items.map((i) => i.productId))
        ),
      }
    );
  });

  return order;
}

export async function setOrderPreference(
  orderId: string,
  preferenceId: string
) {
  await db.run(`UPDATE orders SET mpPreferenceId = ? WHERE id = ?`, [
    preferenceId,
    orderId,
  ]);
}

/** Se cobró el pedido entero por Mercado Pago con ese pago. */
export async function setOrderPaid(orderId: string, paymentId: string) {
  await db.run(
    `UPDATE orders SET paymentStatus = 'paid', mpPaymentId = ?, missingAmount = 0,
       collectedAt = COALESCE(collectedAt, ?) WHERE id = ?`,
    [paymentId, new Date().toISOString(), orderId]
  );
}

/** Pedidos de Mercado Pago sin pagar, creados antes de esa fecha. */
export async function listUnpaidOrders(before: string): Promise<Order[]> {
  const rows = (await db.all(
    `SELECT * FROM orders WHERE status = 'nuevo' AND paymentMethod = 'mercadopago'
       AND paymentStatus IN ('pending', 'failed') AND createdAt < ?
       ORDER BY createdAt LIMIT 20`,
    [before]
  )) as RawOrderRow[];
  return rows.map(rowToOrder);
}

/** Cancela un pedido que nadie pagó, si sigue sin pagar. */
export async function expireOrder(orderId: string) {
  await transaction(async () => {
    const changed = await db.run(
      `UPDATE orders SET expiredAt = ? WHERE id = ? AND status = 'nuevo'
         AND paymentStatus IN ('pending', 'failed')`,
      [new Date().toISOString(), orderId]
    );
    if (changed > 0) await setOrderStatus(orderId, "cancelado");
  });
}

/** Pedidos sin empezar a armar que ya tiene ese teléfono. */
export async function countWaitingOrders(phone: string): Promise<number> {
  const digits = (text: string) => text.replace(/\D/g, "");
  const rows = await db.all<{ customerPhone: string }>(
    `SELECT customerPhone FROM orders WHERE status = 'nuevo'`
  );
  return rows.filter((r) => digits(r.customerPhone) === digits(phone)).length;
}

/**
 * Guarda cuándo entró la plata, para la caja: al confirmarse el pago o, en
 * efectivo, al entregar. Conserva la primera fecha.
 */
async function updateCollectedAt(orderId: string) {
  await db.run(
    `UPDATE orders SET collectedAt = CASE
       WHEN paymentStatus IN ('paid', 'refunded')
         OR (paymentMethod = 'efectivo' AND status = 'entregado')
       THEN COALESCE(collectedAt, ?) END
     WHERE id = ?`,
    [new Date().toISOString(), orderId]
  );
}

export async function setOrderPaymentStatus(
  orderId: string,
  status: PaymentStatus
) {
  await transaction(async () => {
    await db.run(`UPDATE orders SET paymentStatus = ? WHERE id = ?`, [
      status,
      orderId,
    ]);
    await updateCollectedAt(orderId);
  });
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  await transaction(async () => {
    const order = await getOrder(orderId);
    if (!order || order.status === status) return;
    await db.run(`UPDATE orders SET status = ? WHERE id = ?`, [
      status,
      orderId,
    ]);
    await updateCollectedAt(orderId);

    if (status === "cancelado") {
      await restoreStock("pedido_cancelado", orderId);
    } else if (order.status === "cancelado" && order.storeId) {
      // Se reactivó un pedido cancelado: la mercadería vuelve a salir. Lo
      // decide el local, así que no se frena aunque el sistema marque menos.
      await deductStock("pedido", orderId, order.storeId, order.items, {
        allowNegative: true,
      });
    }
  });
}

/**
 * Registra un reintegro parcial sobre un ítem del pedido: lo marca como
 * reintegrado, suma el monto al acumulado y, si ya se reintegró todo el
 * total, pasa el pago a "refunded". No llama a Mercado Pago — eso lo hace
 * quien invoca esta función antes de registrar el resultado.
 */
export async function addOrderRefund(
  orderId: string,
  refund: {
    itemProductId: string;
    itemName: string;
    amount: number;
    mpRefundId?: string;
  }
): Promise<Order> {
  const order = await getOrder(orderId);
  if (!order) throw new Error("Pedido no encontrado.");

  const items = order.items.map((item) =>
    item.productId === refund.itemProductId ? { ...item, refunded: true } : item
  );
  const refundRecord: OrderRefund = {
    itemProductId: refund.itemProductId,
    itemName: refund.itemName,
    amount: refund.amount,
    mpRefundId: refund.mpRefundId,
    createdAt: new Date().toISOString(),
  };
  const refunds = [...order.refunds, refundRecord];
  const refundedAmount = order.refundedAmount + refund.amount;
  const paymentStatus: PaymentStatus =
    refundedAmount >= order.total - 0.01 ? "refunded" : order.paymentStatus;

  await db.run(
    `UPDATE orders SET itemsJson = ?, refundsJson = ?, refundedAmount = ?, paymentStatus = ? WHERE id = ?`,
    [
      JSON.stringify(items),
      JSON.stringify(refunds),
      refundedAmount,
      paymentStatus,
      orderId,
    ]
  );

  return (await getOrder(orderId)) as Order;
}

export async function getOrderByPreferenceId(
  preferenceId: string
): Promise<Order | undefined> {
  const row = (await db.get(`SELECT * FROM orders WHERE mpPreferenceId = ?`, [
    preferenceId,
  ])) as RawOrderRow | undefined;
  return row ? rowToOrder(row) : undefined;
}

export async function getOrder(id: string): Promise<Order | undefined> {
  const row = (await db.get(`SELECT * FROM orders WHERE id = ?`, [id])) as
    | RawOrderRow
    | undefined;
  return row ? rowToOrder(row) : undefined;
}

export async function listOrdersByIds(ids: string[]): Promise<Order[]> {
  if (ids.length === 0) return [];
  const rows = (await db.all(
    `SELECT * FROM orders WHERE id IN (${ids.map(() => "?").join(", ")})`,
    ids
  )) as RawOrderRow[];
  return rows.map(rowToOrder);
}

export async function listOrdersBetween(
  storeId: StoreId,
  from: string,
  to: string
): Promise<Order[]> {
  const rows = (await db.all(
    `SELECT * FROM orders WHERE storeId = ? AND createdAt >= ? AND createdAt < ?`,
    [storeId, from, to]
  )) as RawOrderRow[];
  return rows.map(rowToOrder);
}

/** Pedidos cuya plata entró entre dos momentos, sin los cancelados. */
export async function listOrdersCollected(
  storeId: StoreId,
  from: string,
  to: string
): Promise<Order[]> {
  const rows = (await db.all(
    `SELECT * FROM orders WHERE storeId = ? AND collectedAt >= ? AND collectedAt < ?
       AND status != 'cancelado' AND paymentStatus != 'refunded'`,
    [storeId, from, to]
  )) as RawOrderRow[];
  return rows.map(rowToOrder);
}

/** Pedidos que faltan entregar, primero los que más esperan. */
export async function listOpenOrders(): Promise<Order[]> {
  const rows = (await db.all(
    `SELECT * FROM orders WHERE status IN ('nuevo', 'en_preparacion', 'listo', 'en_camino')
       ORDER BY createdAt`
  )) as RawOrderRow[];
  return rows.map(rowToOrder);
}

/** Pedidos ya cobrados en los que hay que devolver plata. */
export async function listOrdersToRefund(): Promise<Order[]> {
  const rows = (await db.all(
    `SELECT * FROM orders WHERE paymentStatus = 'paid'
       AND (status = 'cancelado' OR preparationJson LIKE '%"falta"%')
       ORDER BY createdAt`
  )) as RawOrderRow[];
  return rows.map(rowToOrder).filter((o) => refundDue(o) > 0);
}

export type OrderFilters = {
  text: string;
  storeId?: StoreId;
  status?: OrderStatus;
  range?: [from: string, to: string];
};

/** Una página de pedidos, del más nuevo al más viejo. */
export async function searchOrders(
  { text, storeId, status, range }: OrderFilters,
  page: number,
  pageSize: number
): Promise<{ orders: Order[]; count: number }> {
  const where = ["1 = 1"];
  const args: string[] = [];
  if (storeId) {
    where.push("storeId = ?");
    args.push(storeId);
  }
  if (status) {
    where.push("status = ?");
    args.push(status);
  }
  if (range) {
    where.push("createdAt >= ? AND createdAt < ?");
    args.push(...range);
  }
  const rows = await db.all<{
    id: string;
    customerName: string;
    customerPhone: string;
  }>(
    `SELECT id, customerName, customerPhone FROM orders
       WHERE ${where.join(" AND ")} ORDER BY createdAt DESC, id`,
    args
  );
  // SQLite no compara sin acentos, así que el texto se busca acá.
  const term = text.trim().replace(/^#/, "");
  const digits = term.replace(/\D/g, "");
  const found = rows.filter(
    (r) =>
      r.id === term ||
      matchesSearch(r.customerName, term) ||
      (digits.length >= 4 &&
        r.customerPhone.replace(/\D/g, "").includes(digits))
  );
  const ids = found
    .slice((page - 1) * pageSize, page * pageSize)
    .map((r) => r.id);
  const byId = new Map((await listOrdersByIds(ids)).map((o) => [o.id, o]));
  return { orders: ids.map((id) => byId.get(id)!), count: found.length };
}

export async function listOrders(): Promise<Order[]> {
  const rows = (await db.all(
    `SELECT * FROM orders ORDER BY createdAt DESC`
  )) as RawOrderRow[];
  return rows.map(rowToOrder);
}

type RawOrderRow = {
  id: string;
  storeId: StoreId | null;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryMethod: DeliveryMethod;
  address: string | null;
  notes: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  substitutionPolicy: SubstitutionPolicy;
  itemsJson: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  mpPreferenceId: string | null;
  mpPaymentId: string | null;
  refundsJson: string;
  refundedAmount: number;
  missingAmount: number;
  expiredAt: string | null;
  preparationJson: string;
  preparedBy: string | null;
  deliveredBy: string | null;
  cashWith: number | null;
  collectedAt: string | null;
  couponCode: string | null;
  discount: number | null;
  wantedAt: string | null;
};

function rowToOrder(row: RawOrderRow): Order {
  return {
    id: row.id,
    storeId: row.storeId ?? undefined,
    createdAt: row.createdAt,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    customerEmail: row.customerEmail ?? undefined,
    deliveryMethod: row.deliveryMethod,
    address: row.address ?? undefined,
    notes: row.notes ?? undefined,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    status: row.status,
    substitutionPolicy: row.substitutionPolicy,
    items: JSON.parse(row.itemsJson),
    subtotal: row.subtotal,
    deliveryFee: row.deliveryFee,
    total: row.total,
    mpPreferenceId: row.mpPreferenceId ?? undefined,
    mpPaymentId: row.mpPaymentId ?? undefined,
    refunds: JSON.parse(row.refundsJson),
    refundedAmount: row.refundedAmount,
    missingAmount: row.missingAmount,
    expiredAt: row.expiredAt ?? undefined,
    preparation: JSON.parse(row.preparationJson),
    preparedBy: row.preparedBy ?? undefined,
    deliveredBy: row.deliveredBy ?? undefined,
    cashWith: row.cashWith ?? undefined,
    collectedAt: row.collectedAt ?? undefined,
    couponCode: row.couponCode ?? undefined,
    discount: row.discount ?? undefined,
    wantedAt: row.wantedAt ?? undefined,
  };
}
