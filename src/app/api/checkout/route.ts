import { NextRequest, NextResponse } from "next/server";
import { createOrder, setOrderPreference, setOrderStatus } from "@/lib/orders";
import { isStoreId, StoreId } from "@/data/stores";
import { createPreference } from "@/lib/mercadopago";
import { getProductById } from "@/lib/products";
import { StockError } from "@/lib/stock";
import {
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

type CheckoutBody = {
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
  const unavailable = body.items.filter(
    (i) => !getProductById(String(i.productId))?.active
  );
  if (unavailable.length > 0) {
    return NextResponse.json(
      {
        error: `Ya no está disponible: ${unavailable
          .map((i) => i.name)
          .join(", ")}. Quitalo del carrito para seguir.`,
      },
      { status: 409 }
    );
  }
  if (body.deliveryMethod === "envio" && !body.address?.trim()) {
    return NextResponse.json(
      { error: "Falta la dirección de entrega." },
      { status: 400 }
    );
  }
  if (!VALID_SUBSTITUTION_POLICIES.includes(body.substitutionPolicy)) {
    return NextResponse.json(
      { error: "Elegí qué hacer si falta algún producto." },
      { status: 400 }
    );
  }

  let order: Order;
  try {
    order = createOrder({
      storeId: body.storeId,
      customerName: body.customerName.trim(),
      customerPhone: body.customerPhone.trim(),
      customerEmail: body.customerEmail?.trim(),
      deliveryMethod: body.deliveryMethod,
      address: body.address?.trim(),
      notes: body.notes?.trim(),
      paymentMethod: body.paymentMethod,
      substitutionPolicy: body.substitutionPolicy,
      items: body.items,
      subtotal: body.subtotal,
      deliveryFee: body.deliveryFee,
      total: body.total,
    });
  } catch (err) {
    if (err instanceof StockError) {
      return NextResponse.json(
        { error: `${err.message} Ajustá el carrito para seguir.` },
        { status: 409 }
      );
    }
    throw err;
  }

  if (body.paymentMethod === "mercadopago") {
    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_BASE_URL ?? new URL(req.url).origin;
      const preference = await createPreference(order, baseUrl);
      if (preference.id) {
        setOrderPreference(order.id, preference.id);
      }
      return NextResponse.json({
        orderId: order.id,
        redirectUrl: preference.init_point,
      });
    } catch (err) {
      console.error("Error creando preferencia de Mercado Pago", err);
      // El cliente no pudo pagar y va a intentar de nuevo: este pedido se
      // cancela para que no quede reteniendo stock.
      setOrderStatus(order.id, "cancelado");
      return NextResponse.json(
        {
          error:
            "No se pudo iniciar el pago con Mercado Pago. Probá con otro método o contactanos.",
        },
        { status: 502 }
      );
    }
  }

  return NextResponse.json({ orderId: order.id });
}
