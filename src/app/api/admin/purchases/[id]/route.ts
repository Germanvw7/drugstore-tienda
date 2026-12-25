import { NextRequest, NextResponse } from "next/server";
import { parseExpirationDay } from "@/lib/expirations";
import { cancelPurchase, Received, receivePurchase } from "@/lib/purchases";
import { parseQty } from "@/lib/quantity";

/** Marca el encargo como recibido (con lo que llegó) o cancelado. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => null);

  if (body?.action === "cancelar") {
    const purchase = await cancelPurchase(id);
    return purchase
      ? NextResponse.json({ purchase })
      : NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  if (body?.action !== "recibir" || !Array.isArray(body.received)) {
    return NextResponse.json({ error: "Acción inválida." }, { status: 400 });
  }
  const received = new Map<string, Received>();
  for (const item of body.received) {
    const quantity = parseQty(item?.quantity, "zero");
    if (typeof item?.productId !== "string" || quantity === null) {
      return NextResponse.json(
        { error: "Revisá las cantidades recibidas." },
        { status: 400 }
      );
    }
    const expiresOn = parseExpirationDay(item.expiresOn);
    if (expiresOn === undefined) {
      return NextResponse.json(
        { error: "Revisá la fecha de vencimiento." },
        { status: 400 }
      );
    }
    received.set(item.productId, {
      quantity,
      unitsPerBox: parseQty(item.unitsPerBox, "positive") ?? undefined,
      expiresOn,
    });
  }
  const result = await receivePurchase(id, received);
  return result
    ? NextResponse.json(result)
    : NextResponse.json({ error: "No encontrado." }, { status: 404 });
}
