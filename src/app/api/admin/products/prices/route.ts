import { NextRequest, NextResponse } from "next/server";
import { PriceChange, updatePrices } from "@/lib/products";

const MAX_CHANGES = 5000;
const MAX_PRICE = 100_000_000;

function isPrice(value: unknown): value is number {
  return typeof value === "number" && value > 0 && value <= MAX_PRICE;
}

/** Cambia muchos precios y costos juntos: o entran todos o no entra ninguno. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const changes: unknown = body?.changes;
  if (
    !Array.isArray(changes) ||
    changes.length === 0 ||
    changes.length > MAX_CHANGES ||
    !changes.every(
      (c) =>
        typeof c?.id === "string" &&
        (c.retailPrice === undefined || isPrice(c.retailPrice)) &&
        (c.wholesalePrice === undefined || isPrice(c.wholesalePrice)) &&
        (c.cost === undefined || c.cost === null || isPrice(c.cost))
    )
  ) {
    return NextResponse.json(
      { error: "Revisá los precios: tienen que ser mayores a cero." },
      { status: 400 }
    );
  }
  const updated = await updatePrices(changes as PriceChange[]);
  return NextResponse.json({ updated });
}
