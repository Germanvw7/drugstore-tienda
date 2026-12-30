import { after, NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { isSalePayment } from "@/lib/order-labels";
import { parseQty } from "@/lib/quantity";
import { notifyLowStock } from "@/lib/push";
import { createSale } from "@/lib/sales";
import { ShortStockError, StockError } from "@/lib/stock";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const id = body?.id;
  if (typeof id !== "string" || !/^[\w-]{8,40}$/.test(id)) {
    return NextResponse.json({ error: "Venta inválida." }, { status: 400 });
  }
  if (!isStoreId(body.storeId)) {
    return NextResponse.json({ error: "Elegí el local." }, { status: 400 });
  }
  const paymentMethod = body.paymentMethod ?? null;
  if (paymentMethod !== null && !isSalePayment(paymentMethod)) {
    return NextResponse.json({ error: "Elegí cómo pagó." }, { status: 400 });
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Agregá al menos un producto." },
      { status: 400 }
    );
  }

  // Un mismo producto repetido se junta, para que el mayorista se calcule
  // sobre la cantidad total.
  const quantities = new Map<string, number>();
  for (const item of body.items) {
    const quantity = parseQty(item?.quantity, "positive");
    if (typeof item?.productId !== "string" || quantity === null) {
      return NextResponse.json(
        { error: "Revisá las cantidades de la venta." },
        { status: 400 }
      );
    }
    quantities.set(
      item.productId,
      (quantities.get(item.productId) ?? 0) + quantity
    );
  }

  try {
    const sale = await createSale(
      id,
      body.storeId,
      [...quantities].map(([productId, quantity]) => ({ productId, quantity })),
      body.allowNegative === true,
      paymentMethod
    );
    after(notifyLowStock);
    return NextResponse.json({ sale });
  } catch (err) {
    if (err instanceof StockError) {
      const code = err instanceof ShortStockError ? "short" : undefined;
      return NextResponse.json({ error: err.message, code }, { status: 409 });
    }
    throw err;
  }
}
