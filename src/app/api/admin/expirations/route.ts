import { NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { addExpiration, parseExpirationDay } from "@/lib/expirations";
import { getAdminProduct } from "@/lib/products";

/** Anota el vencimiento de algo que ya estaba en el local. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const day = parseExpirationDay(body?.day);
  if (
    !isStoreId(body?.storeId) ||
    typeof body.productId !== "string" ||
    !day ||
    !(await getAdminProduct(body.productId))
  ) {
    return NextResponse.json(
      { error: "Elegí el producto, el local y la fecha." },
      { status: 400 }
    );
  }
  await addExpiration(body.productId, body.storeId, day, null);
  return NextResponse.json({ ok: true }, { status: 201 });
}
