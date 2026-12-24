import { NextRequest, NextResponse } from "next/server";
import {
  deleteOffer,
  OfferError,
  parseOfferInput,
  saveOffer,
  setOfferActive,
} from "@/lib/offers";

type Context = { params: Promise<{ id: string }> };

/** Prende o apaga la oferta, o cambia el tipo y los productos. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  try {
    if (typeof body?.active === "boolean") {
      await setOfferActive(id, body.active);
    } else {
      const input = parseOfferInput(body);
      if (!input) {
        return NextResponse.json(
          { error: "Revisá el tipo de oferta, los productos y las fechas." },
          { status: 400 }
        );
      }
      await saveOffer(input, id);
    }
  } catch (err) {
    if (!(err instanceof OfferError)) throw err;
    return NextResponse.json({ error: err.message }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  await deleteOffer((await params).id);
  return NextResponse.json({ ok: true });
}
