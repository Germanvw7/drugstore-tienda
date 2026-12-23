import { NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { createPurchase } from "@/lib/purchases";
import { parseQty } from "@/lib/quantity";
import { StockError } from "@/lib/stock";

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!isStoreId(body?.storeId)) return badRequest("Elegí el local.");
  const supplier =
    typeof body.supplier === "string" ? body.supplier.trim().slice(0, 80) : "";
  if (!supplier) return badRequest("Escribí el proveedor.");
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return badRequest("Agregá al menos un producto.");
  }

  const quantities = new Map<string, number>();
  for (const item of body.items) {
    const quantity = parseQty(item?.quantity, "positive");
    if (typeof item?.productId !== "string" || quantity === null) {
      return badRequest("Revisá las cantidades del encargo.");
    }
    quantities.set(
      item.productId,
      (quantities.get(item.productId) ?? 0) + quantity
    );
  }

  try {
    const purchase = await createPurchase({
      storeId: body.storeId,
      supplier,
      note:
        typeof body.note === "string" && body.note.trim()
          ? body.note.trim().slice(0, 500)
          : undefined,
      lines: [...quantities].map(([productId, quantity]) => ({
        productId,
        quantity,
      })),
    });
    return NextResponse.json({ purchase }, { status: 201 });
  } catch (err) {
    if (err instanceof StockError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
}
