import { NextRequest, NextResponse } from "next/server";
import { syncPayment } from "@/lib/payments";

// Mercado Pago llama a esta URL cuando cambia el estado de un pago. Solo
// funciona si el sitio es accesible públicamente por HTTPS (no en
// localhost) — en desarrollo, la página /pedido/[id] tiene un respaldo que
// lee el payment_id de la redirección de vuelta.
// Doc: https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/additional-content/notifications/webhooks
export async function POST(req: NextRequest) {
  if (!process.env.MP_ACCESS_TOKEN) {
    return NextResponse.json({ error: "No configurado" }, { status: 500 });
  }

  const body = await req.json().catch(() => null);
  const paymentId = body?.data?.id ?? req.nextUrl.searchParams.get("id");

  if (!paymentId) {
    return NextResponse.json({ received: true });
  }

  try {
    await syncPayment(String(paymentId));
  } catch (err) {
    console.error("Error procesando webhook de Mercado Pago", err);
  }

  return NextResponse.json({ received: true });
}
