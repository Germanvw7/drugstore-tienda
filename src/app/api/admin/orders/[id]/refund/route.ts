import { NextRequest, NextResponse } from "next/server";
import { addOrderRefund, getOrder } from "@/lib/orders";
import { refundPayment } from "@/lib/mercadopago";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const productId = body?.productId;
  if (typeof productId !== "string") {
    return NextResponse.json(
      { error: "Falta indicar qué producto reintegrar." },
      { status: 400 }
    );
  }

  const byMercadoPago = order.paymentMethod === "mercadopago";
  if (order.paymentStatus !== "paid") {
    return NextResponse.json(
      { error: "El pago todavía no está acreditado como pagado." },
      { status: 400 }
    );
  }
  if (byMercadoPago && !order.mpPaymentId) {
    return NextResponse.json(
      {
        error:
          "No tenemos el ID de pago de Mercado Pago para este pedido (puede pasar si el webhook no está configurado). Hacé el reintegro manualmente desde tu cuenta de Mercado Pago.",
      },
      { status: 409 }
    );
  }

  const item = order.items.find((i) => i.productId === productId);
  if (!item) {
    return NextResponse.json(
      { error: "Ese producto no está en el pedido." },
      { status: 404 }
    );
  }
  if (item.refunded) {
    return NextResponse.json(
      { error: "Ese producto ya fue reintegrado." },
      { status: 409 }
    );
  }

  try {
    // En efectivo o transferencia la plata la devuelve el dueño: se anota.
    const result = byMercadoPago
      ? await refundPayment(order.mpPaymentId!, item.lineTotal)
      : {};
    const updated = await addOrderRefund(id, {
      itemProductId: item.productId,
      itemName: item.name,
      amount: item.lineTotal,
      mpRefundId: "id" in result && result.id ? String(result.id) : undefined,
    });
    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("Error reintegrando pago de Mercado Pago", err);
    return NextResponse.json(
      {
        error:
          "Mercado Pago rechazó el reintegro. Probá de nuevo o hacelo manualmente desde tu cuenta de Mercado Pago.",
      },
      { status: 502 }
    );
  }
}
