import { NextRequest, NextResponse } from "next/server";
import { markItem, moveOrder, PreparationError } from "@/lib/preparation";
import { currentStaff } from "@/lib/staff";

/** Marca un producto del pedido o lo pasa al paso siguiente. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const staff = await currentStaff();
  if (!staff) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json().catch(() => null);

  try {
    if (
      typeof body?.productId === "string" &&
      (body.mark === "listo" ||
        body.mark === "falta" ||
        body.mark === "reemplazado" ||
        body.mark === null)
    ) {
      await markItem(id, body.productId, body.mark, staff);
    } else if (
      body?.status === "listo" ||
      body?.status === "en_preparacion" ||
      body?.status === "en_camino" ||
      body?.status === "entregado"
    ) {
      await moveOrder(id, body.status, staff);
    } else {
      return NextResponse.json({ error: "Cambio inválido." }, { status: 400 });
    }
  } catch (err) {
    if (err instanceof PreparationError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true });
}
