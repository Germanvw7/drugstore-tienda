import { NextRequest, NextResponse } from "next/server";
import { normalizeBarcode } from "@/lib/barcode";
import { linkBarcode } from "@/lib/barcodes";
import { parseExpirationDay } from "@/lib/expirations";
import { parseBoxes, parseQty } from "@/lib/quantity";
import { currentStaff } from "@/lib/staff";
import { addIncoming, StockError } from "@/lib/stock";

/** Mercadería que llegó al local del empleado. Nunca responde cuánto hay. */
export async function POST(req: NextRequest) {
  const staff = await currentStaff();
  if (!staff) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (
    typeof body?.id !== "string" ||
    !/^[\w-]{8,40}$/.test(body.id) ||
    typeof body.productId !== "string"
  ) {
    return NextResponse.json({ error: "Carga inválida." }, { status: 400 });
  }
  const amount = body.boxes
    ? parseBoxes(body.boxes)
    : parseQty(body.quantity, "positive");
  if (amount === null) {
    return NextResponse.json({ error: "Revisá la cantidad." }, { status: 400 });
  }

  const expiresOn = parseExpirationDay(body.expiresOn);
  if (expiresOn === undefined) {
    return NextResponse.json({ error: "Revisá la fecha." }, { status: 400 });
  }

  const barcode =
    body.barcode === undefined ? null : normalizeBarcode(body.barcode);

  try {
    await addIncoming(body.productId, staff.storeId, amount, {
      refId: `carga-${body.id}`,
      staffName: staff.name,
      expiresOn,
    });
    if (barcode) await linkBarcode(barcode, body.productId);
  } catch (err) {
    if (err instanceof StockError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true });
}
