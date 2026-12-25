import { NextRequest, NextResponse } from "next/server";
import { normalizeBarcode } from "@/lib/barcode";
import { addBarcode, BarcodeError } from "@/lib/barcodes";
import { getProductById } from "@/lib/products";

/** Le suma a un producto el código que se acaba de escanear. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const code = normalizeBarcode(body?.code);
  if (
    !code ||
    typeof body.productId !== "string" ||
    !(await getProductById(body.productId))
  ) {
    return NextResponse.json({ error: "Código inválido." }, { status: 400 });
  }
  try {
    await addBarcode(code, body.productId);
  } catch (err) {
    if (err instanceof BarcodeError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true });
}
