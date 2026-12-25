import { NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { businessDay, isValidDay } from "@/lib/business-day";
import { closeCash } from "@/lib/cash";

const MAX_AMOUNT = 1_000_000_000;

function isAmount(value: unknown): value is number {
  return typeof value === "number" && value >= 0 && value <= MAX_AMOUNT;
}

/** Guarda el cierre de caja de una jornada. Repetirlo lo reemplaza. */
export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!isStoreId(body?.storeId)) {
    return NextResponse.json({ error: "Elegí el local." }, { status: 400 });
  }
  if (!isValidDay(body.day) || body.day > businessDay()) {
    return NextResponse.json({ error: "Día inválido." }, { status: 400 });
  }
  const { opening, withdrawn, counted } = body;
  if (![opening, withdrawn, counted].every(isAmount)) {
    return NextResponse.json(
      { error: "Revisá los importes." },
      { status: 400 }
    );
  }
  const note =
    typeof body.note === "string" ? body.note.trim().slice(0, 300) : "";
  const closing = await closeCash(body.storeId, body.day, {
    opening,
    withdrawn,
    counted,
    note: note || undefined,
  });
  return NextResponse.json({ closing });
}
