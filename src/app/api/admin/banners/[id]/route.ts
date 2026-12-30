import { NextRequest, NextResponse } from "next/server";
import {
  deleteBanner,
  parseBannerInput,
  setBannerActive,
  updateBanner,
} from "@/lib/banners";

type Context = { params: Promise<{ id: string }> };

/** Prende o apaga el cartel, o cambia lo que dice. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  let found: boolean;
  if (typeof body?.active === "boolean") {
    found = await setBannerActive(id, body.active);
  } else {
    const input = parseBannerInput(body);
    if (!input) {
      return NextResponse.json(
        { error: "Revisá el título, el texto y las fechas." },
        { status: 400 }
      );
    }
    found = await updateBanner(id, input);
  }
  return found
    ? NextResponse.json({ id })
    : NextResponse.json({ error: "Ese cartel ya no existe." }, { status: 404 });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  await deleteBanner((await params).id);
  return NextResponse.json({ ok: true });
}
