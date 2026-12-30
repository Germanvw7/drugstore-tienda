import { NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { parseExpirationDay } from "@/lib/expirations";
import { getAdminProduct } from "@/lib/products";
import { parseBoxes, parseQty } from "@/lib/quantity";
import {
  addIncoming,
  setCount,
  setStockAlert,
  StockError,
  transferStock,
  writeOff,
} from "@/lib/stock";
import { WRITE_OFF_REASONS } from "@/lib/write-off";

type Context = { params: Promise<{ id: string }> };

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

/** Ingreso de mercadería, baja, pase al otro local o corrección por conteo. */
export async function POST(req: NextRequest, { params }: Context) {
  const { id } = await params;
  if (!(await getAdminProduct(id))) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const storeId = body?.storeId;
  if (!isStoreId(storeId)) return badRequest("Elegí el local.");
  const note =
    typeof body?.note === "string" && body.note.trim()
      ? body.note.trim().slice(0, 200)
      : undefined;

  try {
    if (body?.type === "ingreso") {
      const amount = body.boxes
        ? parseBoxes(body.boxes)
        : parseQty(body.quantity, "positive");
      if (amount === null)
        return badRequest("Ingresá una cantidad mayor a cero.");
      const expiresOn = parseExpirationDay(body.expiresOn);
      if (expiresOn === undefined) return badRequest("Revisá la fecha.");
      await addIncoming(id, storeId, amount, { note, expiresOn });
    } else if (body?.type === "pase") {
      const { to, refId } = body;
      if (!isStoreId(to) || to === storeId)
        return badRequest("Elegí a qué local va.");
      if (typeof refId !== "string" || !/^[\w-]{8,40}$/.test(refId))
        return badRequest("Movimiento inválido.");
      const amount = body.boxes
        ? parseBoxes(body.boxes)
        : parseQty(body.quantity, "positive");
      if (amount === null)
        return badRequest("Ingresá una cantidad mayor a cero.");
      await transferStock(id, storeId, to, amount, `pase-${refId}`, note);
    } else if (body?.type === "baja") {
      const quantity = parseQty(body.quantity, "positive");
      if (quantity === null)
        return badRequest("Ingresá una cantidad mayor a cero.");
      if (!WRITE_OFF_REASONS.includes(body.reason))
        return badRequest("Elegí el motivo.");
      await writeOff(id, storeId, quantity, body.reason, note);
    } else if (body?.type === "conteo") {
      const quantity = parseQty(body.quantity, "zero");
      if (quantity === null)
        return badRequest("Ingresá la cantidad que contaste.");
      // null es por unidad; sin mandarlo, queda como estaba.
      const { unitsPerBox } = body;
      if (
        unitsPerBox !== undefined &&
        unitsPerBox !== null &&
        parseQty(unitsPerBox, "positive") === null
      )
        return badRequest("Revisá cuántas unidades trae la caja.");
      await setCount(id, storeId, quantity, note, unitsPerBox);
    } else {
      return badRequest("Movimiento inválido.");
    }
  } catch (err) {
    if (err instanceof StockError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }

  return NextResponse.json({ ok: true });
}

/** Mínimo para la alerta y cómo nombrar el producto en el aviso. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const { id } = await params;
  if (!(await getAdminProduct(id))) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return badRequest("Cuerpo inválido.");

  if (!isStoreId(body.storeId)) return badRequest("Elegí el local.");

  let minStock: number | null = null;
  if (body.minStock !== null) {
    minStock = parseQty(body.minStock, "positive");
    if (minStock === null)
      return badRequest("El mínimo tiene que ser mayor a cero.");
  }
  const alertName =
    typeof body.alertName === "string" && body.alertName.trim()
      ? body.alertName.trim().slice(0, 80)
      : null;

  await setStockAlert(id, body.storeId, minStock, alertName);
  return NextResponse.json({ ok: true });
}
