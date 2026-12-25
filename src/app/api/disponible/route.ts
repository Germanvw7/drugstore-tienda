import { NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { hasStock } from "@/lib/stock";

/**
 * Si se puede pedir esa cantidad. Es pública: contesta sí o no, nunca cuánto
 * queda.
 */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const quantity = Number(params.get("cantidad"));
  const storeId = params.get("local");
  if (!Number.isInteger(quantity) || quantity < 1) {
    return NextResponse.json({ error: "Cantidad inválida." }, { status: 400 });
  }
  const ok = await hasStock(
    params.get("producto") ?? "",
    isStoreId(storeId) ? storeId : null,
    quantity
  );
  return NextResponse.json(
    { ok },
    { headers: { "Cache-Control": "no-store" } }
  );
}
