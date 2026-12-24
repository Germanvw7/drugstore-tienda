import { StoreId } from "@/data/stores";
import { db, transaction } from "@/lib/db";
import { netTotal, refundDue } from "@/lib/price";
import { getOrder, listOpenOrders, setOrderStatus } from "@/lib/orders";
import { Order, PreparationMark, Staff, StaffOrder } from "@/types";

/** Error con un mensaje pensado para mostrarle a la persona. */
export class PreparationError extends Error {}

/** Lo que necesita quien arma el pedido, y nada más. */
export function toStaffOrder(order: Order): StaffOrder {
  return {
    id: order.id,
    createdAt: order.createdAt,
    status: order.status,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    deliveryMethod: order.deliveryMethod,
    address: order.address,
    notes: order.notes,
    substitutionPolicy: order.substitutionPolicy,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    total: netTotal(order),
    preparedBy: order.preparedBy,
    deliveredBy: order.deliveredBy,
    cashWith: order.cashWith,
    wantedAt: order.wantedAt,
    toRefund: refundDue(order) > 0,
    hasAlcohol: order.items.some((i) => i.alcohol),
    items: order.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      quantity: i.quantity,
      mark: order.preparation[i.productId],
      ifMissing: i.ifMissing ?? order.substitutionPolicy,
    })),
  };
}

/** Pedidos por entregar de un local, primero los que más esperan. */
export async function listStaffOrders(storeId: StoreId): Promise<StaffOrder[]> {
  return (await listOpenOrders())
    .filter((o) => o.storeId === storeId)
    .map(toStaffOrder);
}

export async function getStaffOrder(
  id: string,
  storeId: StoreId
): Promise<StaffOrder | undefined> {
  const order = await getOrder(id);
  return order?.storeId === storeId ? toStaffOrder(order) : undefined;
}

async function openOrder(id: string, staff: Staff): Promise<Order> {
  const order = await getOrder(id);
  if (!order || order.storeId !== staff.storeId) {
    throw new PreparationError("No encontramos ese pedido en tu local.");
  }
  if (order.status === "cancelado") {
    throw new PreparationError("Este pedido se canceló: no lo armes.");
  }
  if (order.status === "entregado") {
    throw new PreparationError("Este pedido ya se entregó.");
  }
  return order;
}

/**
 * Lo que no hay no se cobra. Si el pedido ya estaba pago, no se descuenta: esa
 * plata la devuelve el dueño.
 */
function missingAmount(
  order: Order,
  preparation: Order["preparation"]
): number {
  if (order.paymentStatus === "paid" || order.paymentStatus === "refunded") {
    return order.missingAmount;
  }
  const missing = order.items.filter(
    (i) => preparation[i.productId] === "falta"
  );
  // Si no hay nada de lo que pidió, tampoco se cobra el envío.
  return missing.length === order.items.length
    ? order.total
    : missing.reduce((sum, i) => sum + i.lineTotal, 0);
}

/** Marca un producto como puesto o faltante; null borra la marca. */
export async function markItem(
  id: string,
  productId: string,
  mark: PreparationMark | null,
  staff: Staff
) {
  await transaction(async () => {
    const order = await openOrder(id, staff);
    if (order.status === "listo" || order.status === "en_camino") {
      throw new PreparationError("El pedido ya está marcado como listo.");
    }
    if (!order.items.some((i) => i.productId === productId)) {
      throw new PreparationError("Ese producto no está en el pedido.");
    }
    const preparation = { ...order.preparation };
    if (mark) preparation[productId] = mark;
    else delete preparation[productId];
    await db.run(
      `UPDATE orders SET preparationJson = ?, preparedBy = ?, missingAmount = ? WHERE id = ?`,
      [
        JSON.stringify(preparation),
        staff.name,
        missingAmount(order, preparation),
        id,
      ]
    );
    await setOrderStatus(id, "en_preparacion");
  });
}

/** Los pasos que puede dar un empleado. Cancelar queda para los dueños. */
export async function moveOrder(
  id: string,
  to: "listo" | "en_preparacion" | "en_camino" | "entregado",
  staff: Staff
) {
  await transaction(async () => {
    const order = await openOrder(id, staff);
    if (order.status === to) return;
    if (
      to === "listo" &&
      order.status !== "en_camino" &&
      !order.items.every((i) => order.preparation[i.productId])
    ) {
      throw new PreparationError("Todavía hay productos sin marcar.");
    }
    if (to === "en_preparacion" && order.status === "en_camino") {
      throw new PreparationError("El pedido ya salió para entregarse.");
    }
    if (to === "en_camino" && order.deliveryMethod !== "envio") {
      throw new PreparationError("Este pedido lo retira el cliente.");
    }
    if (to === "en_camino" || to === "entregado") {
      if (order.status !== "listo" && order.status !== "en_camino") {
        throw new PreparationError("Primero marcá el pedido como listo.");
      }
      if (
        order.paymentMethod === "mercadopago" &&
        order.paymentStatus !== "paid"
      ) {
        throw new PreparationError(
          "El pago de Mercado Pago no está confirmado. Consultá antes de entregarlo."
        );
      }
    }
    await setOrderStatus(id, to);
    await db.run(`UPDATE orders SET deliveredBy = ? WHERE id = ?`, [
      to === "en_camino" || to === "entregado" ? staff.name : null,
      id,
    ]);
  });
}
