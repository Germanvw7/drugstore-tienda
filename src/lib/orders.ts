import { nanoid } from "nanoid";
import { db } from "@/lib/db";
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
  substitutionPolicy: SubstitutionPolicy;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

export function createOrder(input: CreateOrderInput): Order {
  const order: Order = {
    id: nanoid(10),
    createdAt: new Date().toISOString(),
    paymentStatus: "pending",
    status: "nuevo",
    refunds: [],
    refundedAmount: 0,
    ...input,
  };

  const insert = db.prepare(
    `INSERT INTO orders (
      id, createdAt, customerName, customerPhone, customerEmail,
      deliveryMethod, address, notes, paymentMethod, paymentStatus, status,
      substitutionPolicy, itemsJson, subtotal, deliveryFee, total,
      mpPreferenceId, mpPaymentId, refundsJson, refundedAmount, storeId
    ) VALUES (@id, @createdAt, @customerName, @customerPhone, @customerEmail,
      @deliveryMethod, @address, @notes, @paymentMethod, @paymentStatus, @status,
      @substitutionPolicy, @itemsJson, @subtotal, @deliveryFee, @total,
      @mpPreferenceId, @mpPaymentId, @refundsJson, @refundedAmount, @storeId)`
  );

  // El pedido y el descuento de stock entran juntos o no entra ninguno.
  db.transaction(() => {
    deductStock("pedido", order.id, input.storeId, order.items, {
      allowNegative: false,
    });
    insert.run({
      ...order,
      customerEmail: order.customerEmail ?? null,
      address: order.address ?? null,
      notes: order.notes ?? null,
      itemsJson: JSON.stringify(order.items),
      mpPreferenceId: null,
      mpPaymentId: null,
      refundsJson: JSON.stringify(order.refunds),
    });
  }).immediate();

  return order;
}

export function setOrderPreference(orderId: string, preferenceId: string) {
  db.prepare(`UPDATE orders SET mpPreferenceId = ? WHERE id = ?`).run(
    preferenceId,
    orderId
  );
}

export function setOrderPaymentId(orderId: string, paymentId: string) {
  db.prepare(
    `UPDATE orders SET mpPaymentId = ? WHERE id = ? AND mpPaymentId IS NULL`
  ).run(paymentId, orderId);
}

export function setOrderPaymentStatus(orderId: string, status: PaymentStatus) {
  db.prepare(`UPDATE orders SET paymentStatus = ? WHERE id = ?`).run(
    status,
    orderId
  );
}

export function setOrderStatus(orderId: string, status: OrderStatus) {
  db.transaction(() => {
    const order = getOrder(orderId);
    if (!order || order.status === status) return;
    db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).run(
      status,
      orderId
    );

    if (status === "cancelado") {
      restoreStock("pedido_cancelado", orderId);
    } else if (order.status === "cancelado" && order.storeId) {
      // Se reactivó un pedido cancelado: la mercadería vuelve a salir. Lo
      // decide el local, así que no se frena aunque el sistema marque menos.
      deductStock("pedido", orderId, order.storeId, order.items, {
        allowNegative: true,
      });
    }
  }).immediate();
}

/**
 * Registra un reintegro parcial sobre un ítem del pedido: lo marca como
 * reintegrado, suma el monto al acumulado y, si ya se reintegró todo el
 * total, pasa el pago a "refunded". No llama a Mercado Pago — eso lo hace
 * quien invoca esta función antes de registrar el resultado.
 */
export function addOrderRefund(
  orderId: string,
  refund: {
    itemProductId: string;
    itemName: string;
    amount: number;
    mpRefundId?: string;
  }
): Order {
  const order = getOrder(orderId);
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

  db.prepare(
    `UPDATE orders SET itemsJson = ?, refundsJson = ?, refundedAmount = ?, paymentStatus = ? WHERE id = ?`
  ).run(
    JSON.stringify(items),
    JSON.stringify(refunds),
    refundedAmount,
    paymentStatus,
    orderId
  );

  return getOrder(orderId) as Order;
}

export function getOrderByPreferenceId(
  preferenceId: string
): Order | undefined {
  const row = db
    .prepare(`SELECT * FROM orders WHERE mpPreferenceId = ?`)
    .get(preferenceId) as RawOrderRow | undefined;
  return row ? rowToOrder(row) : undefined;
}

export function getOrder(id: string): Order | undefined {
  const row = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as
    | RawOrderRow
    | undefined;
  return row ? rowToOrder(row) : undefined;
}

export function listOrders(): Order[] {
  const rows = db
    .prepare(`SELECT * FROM orders ORDER BY createdAt DESC`)
    .all() as RawOrderRow[];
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
  };
}
