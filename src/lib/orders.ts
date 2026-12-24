import { nanoid } from "nanoid";
import { db, transaction } from "@/lib/db";
import { StoreId } from "@/data/stores";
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
};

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
    await deductStock("pedido", order.id, input.storeId, order.items, {
      allowNegative: false,
    });
    await db.run(
      `INSERT INTO orders (
      id, createdAt, customerName, customerPhone, customerEmail,
      deliveryMethod, address, notes, paymentMethod, paymentStatus, status,
      substitutionPolicy, itemsJson, subtotal, deliveryFee, total,
      mpPreferenceId, mpPaymentId, refundsJson, refundedAmount, storeId, cashWith
    ) VALUES (@id, @createdAt, @customerName, @customerPhone, @customerEmail,
      @deliveryMethod, @address, @notes, @paymentMethod, @paymentStatus, @status,
      @substitutionPolicy, @itemsJson, @subtotal, @deliveryFee, @total,
      @mpPreferenceId, @mpPaymentId, @refundsJson, @refundedAmount, @storeId, @cashWith)`,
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
        mpPreferenceId: null,
        mpPaymentId: null,
        refundsJson: JSON.stringify(order.refunds),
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
    `UPDATE orders SET paymentStatus = 'paid', mpPaymentId = ?, missingAmount = 0 WHERE id = ?`,
    [paymentId, orderId]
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

export async function setOrderPaymentStatus(
  orderId: string,
  status: PaymentStatus
) {
  await db.run(`UPDATE orders SET paymentStatus = ? WHERE id = ?`, [
    status,
    orderId,
  ]);
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  await transaction(async () => {
    const order = await getOrder(orderId);
    if (!order || order.status === status) return;
    await db.run(`UPDATE orders SET status = ? WHERE id = ?`, [
      status,
      orderId,
    ]);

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
  cashWith: number | null;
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
    cashWith: row.cashWith ?? undefined,
  };
}
