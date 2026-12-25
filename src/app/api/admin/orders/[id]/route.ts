import { after, NextRequest, NextResponse } from "next/server";
import { getOrder, setOrderPaymentStatus, setOrderStatus } from "@/lib/orders";
import { orderStatusOrder } from "@/lib/order-labels";
import { notifyOrder } from "@/lib/push";
import { OrderStatus, PaymentStatus } from "@/types";

const VALID_PAYMENT_STATUSES: PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
  return NextResponse.json({ order });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Cuerpo inválido." }, { status: 400 });
  }

  const { status, paymentStatus } = body as {
    status?: string;
    paymentStatus?: string;
  };

  if (status !== undefined) {
    if (
      !orderStatusOrder.includes(status as OrderStatus) ||
      (status === "en_camino" && order.deliveryMethod !== "envio")
    ) {
      return NextResponse.json({ error: "Estado inválido." }, { status: 400 });
    }
    await setOrderStatus(id, status as OrderStatus);
  }

  if (paymentStatus !== undefined) {
    if (!VALID_PAYMENT_STATUSES.includes(paymentStatus as PaymentStatus)) {
      return NextResponse.json(
        { error: "Estado de pago inválido." },
        { status: 400 }
      );
    }
    await setOrderPaymentStatus(id, paymentStatus as PaymentStatus);
    // Un pago de Mercado Pago confirmado a mano también habilita el pedido.
    if (paymentStatus === "paid") after(() => notifyOrder(id));
  }

  return NextResponse.json({ order: await getOrder(id) });
}
