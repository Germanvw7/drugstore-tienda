import { NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { clientIp, hit } from "@/lib/rate-limit";
import { hasStock } from "@/lib/stock";
import { addStockRequest } from "@/lib/stock-requests";
import { getProductById } from "@/lib/products";
import { isWhatsappPhone } from "@/lib/whatsapp";

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_HOUR = 20;

/** Un cliente deja su teléfono para saber cuándo vuelve un producto. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const { productId, phone } = body ?? {};
  const storeId = isStoreId(body?.storeId) ? body.storeId : null;
  if (typeof phone !== "string" || phone.length > 30 || !isWhatsappPhone(phone))
    return NextResponse.json(
      { error: "Revisá el teléfono: poné la característica y el número." },
      { status: 400 }
    );
  const product =
    typeof productId === "string" ? await getProductById(productId) : undefined;
  if (!product?.active) {
    return NextResponse.json(
      { error: "Ese producto ya no está en la tienda." },
      { status: 404 }
    );
  }
  if (await hasStock(product.id, storeId, 1)) {
    return NextResponse.json(
      { error: "¡Ya hay! Actualizá la página para pedirlo." },
      { status: 409 }
    );
  }
  if ((await hit(`avisame ${clientIp(req)}`, HOUR_MS)) > MAX_PER_HOUR) {
    return NextResponse.json(
      { error: "Hiciste muchos pedidos seguidos. Probá más tarde." },
      { status: 429 }
    );
  }
  await addStockRequest(product.id, storeId, phone);
  return NextResponse.json({ ok: true }, { status: 201 });
}
