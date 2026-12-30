import { after, NextRequest, NextResponse } from "next/server";
import {
  countWaitingOrders,
  createOrder,
  setOrderPreference,
  setOrderStatus,
} from "@/lib/orders";
import { clientIp, hit } from "@/lib/rate-limit";
import { isStoreId, StoreId } from "@/data/stores";
import { getDeliverySettings } from "@/lib/delivery";
import { deliveryFeeFor } from "@/lib/delivery-fee";
import { timeSlots } from "@/lib/hours";
import { getSchedules } from "@/lib/store-hours";
import { CouponError, findCoupon } from "@/lib/coupons";
import {
  applyCoupon,
  formatCurrency,
  pricedProduct,
  priceLine,
} from "@/lib/price";
import { createPreference } from "@/lib/mercadopago";
import { notifyLowStock, notifyOrder } from "@/lib/push";
import { listActiveProducts } from "@/lib/products";
import { ShortStockError } from "@/lib/stock";
import {
  CouponTerms,
  DeliveryMethod,
  Order,
  OrderItem,
  PaymentMethod,
  SubstitutionPolicy,
} from "@/types";

const VALID_SUBSTITUTION_POLICIES: SubstitutionPolicy[] = [
  "reemplazar",
  "no_reemplazar",
  "consultar",
];

// Freno a pedidos falsos, que dejan la mercadería apartada. El de conexión es
// más alto porque muchos celulares comparten la misma.
const MAX_WAITING = 4;
const MAX_PER_HOUR = 20;
const MAX_ADDRESS = 400;
const HOUR_MS = 60 * 60 * 1000;
const SLOT_GRACE_MS = 15 * 60 * 1000;

type CheckoutBody = {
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
  adult?: boolean; // confirmó que es mayor de 18
  items: OrderItem[];
  total: number;
  couponCode?: string;
  zone?: string; // barrio, si el local cobra según el barrio
  wantedAt?: string;
};

/** La pantalla saca el cupón y muestra el total sin él. */
function couponRejected(err: CouponError) {
  return NextResponse.json(
    { error: err.message, couponRejected: true },
    { status: 409 }
  );
}

export async function POST(req: NextRequest) {
  let body: CheckoutBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido." }, { status: 400 });
  }

  if (!body.customerName?.trim() || !body.customerPhone?.trim()) {
    return NextResponse.json(
      { error: "Faltan datos de contacto." },
      { status: 400 }
    );
  }
  if (!isStoreId(body.storeId)) {
    return NextResponse.json(
      { error: "Elegí a qué local le comprás." },
      { status: 400 }
    );
  }
  // Con un margen, por si tardó en completar el pedido.
  if (
    body.wantedAt !== undefined &&
    !timeSlots(
      (await getSchedules())[body.storeId],
      Date.now() - SLOT_GRACE_MS
    ).some((slot) => slot.times.includes(body.wantedAt!))
  ) {
    return NextResponse.json(
      { error: "Esa hora ya no está disponible. Elegí otra.", refresh: true },
      { status: 409 }
    );
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "El carrito está vacío." },
      { status: 400 }
    );
  }
  // Las cantidades descuentan stock: tienen que ser enteros positivos.
  if (
    !body.items.every(
      (i) =>
        Number.isInteger(i?.quantity) && i.quantity > 0 && i.quantity <= 10_000
    )
  ) {
    return NextResponse.json(
      { error: "Revisá las cantidades del carrito." },
      { status: 400 }
    );
  }
  const catalog = new Map((await listActiveProducts()).map((p) => [p.id, p]));
  const unavailable = body.items.filter((i) => !catalog.has(i.productId));
  if (unavailable.length > 0) {
    return NextResponse.json(
      {
        error: `Ya no está disponible: ${unavailable
          .map((i) => i.name)
          .join(", ")}. Lo sacamos del carrito.`,
        refresh: true,
      },
      { status: 409 }
    );
  }
  if (
    body.adult !== true &&
    body.items.some((i) => catalog.get(i.productId)!.alcohol)
  ) {
    return NextResponse.json(
      {
        error: "Tu pedido lleva alcohol: confirmá que sos mayor de 18 años.",
        needsAdult: true,
      },
      { status: 400 }
    );
  }
  if (body.deliveryMethod === "envio" && !body.address?.trim()) {
    return NextResponse.json(
      { error: "Falta la dirección de entrega." },
      { status: 400 }
    );
  }
  if ((body.address?.length ?? 0) > MAX_ADDRESS) {
    return NextResponse.json(
      { error: "La dirección es muy larga." },
      { status: 400 }
    );
  }
  const ifMissing = new Map(
    body.items.map((i) => [i.productId, i.ifMissing ?? body.substitutionPolicy])
  );
  if (
    ![body.substitutionPolicy, ...ifMissing.values()].every((policy) =>
      VALID_SUBSTITUTION_POLICIES.includes(policy)
    )
  ) {
    return NextResponse.json(
      { error: "Elegí qué hacer si falta algún producto." },
      { status: 400 }
    );
  }

  // Los importes salen de la base, no de lo que manda el navegador. El
  // mayorista se calcula sobre la cantidad total de cada producto.
  const quantities = new Map<string, number>();
  for (const { productId, quantity } of body.items) {
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }
  const items: OrderItem[] = [...quantities].map(([productId, quantity]) => {
    const product = catalog.get(productId)!;
    const price = priceLine(pricedProduct(product, quantity));
    return {
      productId,
      name: product.name,
      quantity,
      unitPrice: price.unitPrice,
      lineTotal: price.total,
      pricingMode: price.mode,
      promo: price.mode === "promo" ? product.promo : undefined,
      alcohol: product.alcohol || undefined,
      ifMissing:
        ifMissing.get(productId) === body.substitutionPolicy
          ? undefined
          : ifMissing.get(productId),
    };
  });
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);

  let deliveryFee = 0;
  let zone: string | undefined;
  if (body.deliveryMethod === "envio") {
    const delivery = await getDeliverySettings();
    const reject = (error: string) =>
      NextResponse.json({ error, refresh: true }, { status: 409 });
    if (!delivery.enabled) {
      return reject(
        "Por ahora no hacemos envíos. Podés retirarlo en el local."
      );
    }
    if (subtotal < delivery.minTotal) {
      return reject(
        `La compra mínima para envío es de ${formatCurrency(delivery.minTotal)}.`
      );
    }
    const fee = deliveryFeeFor(delivery, subtotal, body.zone);
    if (fee === null) return reject("Elegí tu barrio para el envío.");
    deliveryFee = fee;
    zone = delivery.zones.find((z) => z.name === body.zone)?.name;
  }

  let coupon: CouponTerms | undefined;
  let discount = 0;
  let discounts: number[] = [];
  if (body.couponCode) {
    try {
      coupon = await findCoupon(String(body.couponCode), body.customerPhone);
    } catch (err) {
      if (err instanceof CouponError) return couponRejected(err);
      throw err;
    }
    const applied = applyCoupon(
      coupon,
      items.map((i) => ({
        total: i.lineTotal,
        mode: i.pricingMode,
        onSale: catalog.get(i.productId)!.onSale,
      }))
    );
    discount = applied.discount;
    discounts = applied.discounts;
  }
  const total = subtotal - discount + deliveryFee;

  // El carrito puede tener precios viejos: nadie paga un total que no vio.
  if (!(Math.abs(total - Number(body.total)) < 1)) {
    const changed = items.filter((item) => {
      const sent = body.items.find((i) => i.productId === item.productId);
      return sent?.lineTotal !== item.lineTotal;
    });
    return NextResponse.json(
      {
        error: `Cambiaron los precios desde que armaste el carrito${
          changed.length > 0 ? `: ${changed.map((i) => i.name).join(", ")}` : ""
        }. Ya los actualizamos: revisá el total y confirmá de nuevo.`,
        refresh: true,
      },
      { status: 409 }
    );
  }

  discounts.forEach((d, i) => (items[i].lineTotal -= d));

  const cashWith =
    body.paymentMethod === "efectivo"
      ? (body.cashWith ?? undefined)
      : undefined;
  if (
    cashWith !== undefined &&
    !(
      typeof cashWith === "number" &&
      cashWith >= total - 1 &&
      cashWith < 100_000_000
    )
  ) {
    return NextResponse.json(
      { error: "Revisá con cuánto vas a pagar: tiene que cubrir el total." },
      { status: 400 }
    );
  }

  if ((await countWaitingOrders(body.customerPhone)) >= MAX_WAITING) {
    return NextResponse.json(
      {
        error:
          "Ya tenés varios pedidos esperando. Escribinos por WhatsApp y te ayudamos.",
      },
      { status: 429 }
    );
  }
  if ((await hit(`pedido:${clientIp(req)}`, HOUR_MS)) > MAX_PER_HOUR) {
    return NextResponse.json(
      {
        error:
          "Entraron muchos pedidos desde esta conexión. Probá más tarde o escribinos por WhatsApp.",
      },
      { status: 429 }
    );
  }

  let order: Order;
  try {
    order = await createOrder({
      storeId: body.storeId,
      customerName: body.customerName.trim(),
      customerPhone: body.customerPhone.trim(),
      customerEmail: body.customerEmail?.trim(),
      deliveryMethod: body.deliveryMethod,
      address:
        body.deliveryMethod === "envio"
          ? [body.address?.trim(), zone].filter(Boolean).join(". ")
          : undefined,
      notes: body.notes?.trim(),
      paymentMethod: body.paymentMethod,
      cashWith,
      substitutionPolicy: body.substitutionPolicy,
      items,
      subtotal: subtotal - discount,
      deliveryFee,
      total,
      couponCode: discount > 0 ? coupon!.code : undefined,
      discount: discount || undefined,
      wantedAt: body.wantedAt,
    });
  } catch (err) {
    if (err instanceof CouponError) return couponRejected(err);
    // Cuánto queda es solo para el panel: acá no va el mensaje original.
    if (err instanceof ShortStockError) {
      return NextResponse.json(
        {
          error: `No tenemos la cantidad que pediste de: ${err.products.join(", ")}. Pedí menos o quitalo del carrito para seguir.`,
        },
        { status: 409 }
      );
    }
    throw err;
  }

  // Los avisos salen después de contestar: el cliente no espera por esto.
  after(notifyLowStock);

  if (body.paymentMethod === "mercadopago") {
    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_BASE_URL ?? new URL(req.url).origin;
      const preference = await createPreference(order, baseUrl);
      if (preference.id) {
        await setOrderPreference(order.id, preference.id);
      }
      return NextResponse.json({
        orderId: order.id,
        redirectUrl: preference.init_point,
      });
    } catch (err) {
      console.error("Error creando preferencia de Mercado Pago", err);
      // El cliente no pudo pagar y va a intentar de nuevo: este pedido se
      // cancela para que no quede reteniendo stock.
      await setOrderStatus(order.id, "cancelado");
      return NextResponse.json(
        {
          error:
            "No se pudo iniciar el pago con Mercado Pago. Probá con otro método o contactanos.",
        },
        { status: 502 }
      );
    }
  }

  after(() => notifyOrder(order.id));
  return NextResponse.json({ orderId: order.id });
}
