import { NextRequest, NextResponse } from "next/server";
import { CouponError, deleteCoupon, setCouponActive } from "@/lib/coupons";

type Context = { params: Promise<{ code: string }> };

/** Prende o apaga el cupón. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const body = await req.json().catch(() => null);
  if (typeof body?.active !== "boolean") {
    return NextResponse.json({ error: "Cambio inválido." }, { status: 400 });
  }
  try {
    await setCouponActive(decodeURIComponent((await params).code), body.active);
  } catch (err) {
    if (!(err instanceof CouponError)) throw err;
    return NextResponse.json({ error: err.message }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  await deleteCoupon(decodeURIComponent((await params).code));
  return NextResponse.json({ ok: true });
}
