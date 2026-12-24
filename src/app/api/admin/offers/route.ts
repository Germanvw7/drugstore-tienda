import { NextRequest, NextResponse } from "next/server";
import { OfferError, parseOfferInput, saveOffer } from "@/lib/offers";

export async function POST(req: NextRequest) {
  const input = parseOfferInput(await req.json().catch(() => null));
  if (!input) {
    return NextResponse.json(
      { error: "Revisá el tipo de oferta, los productos y las fechas." },
      { status: 400 }
    );
  }
  try {
    return NextResponse.json({ id: await saveOffer(input) }, { status: 201 });
  } catch (err) {
    if (!(err instanceof OfferError)) throw err;
    return NextResponse.json({ error: err.message }, { status: 409 });
  }
}
