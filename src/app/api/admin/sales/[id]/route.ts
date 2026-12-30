import { NextRequest, NextResponse } from "next/server";
import { isSalePayment } from "@/lib/order-labels";
import { setSalePayment } from "@/lib/sales";

/** Corrige cómo se cobró una venta de mostrador. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!isSalePayment(body?.paymentMethod)) {
    return NextResponse.json({ error: "Elegí cómo pagó." }, { status: 400 });
  }
  if (!(await setSalePayment(id, body.paymentMethod))) {
    return NextResponse.json({ error: "No encontrada." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
