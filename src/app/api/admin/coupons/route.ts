import { NextRequest, NextResponse } from "next/server";
import { CouponError, createCoupon, parseCouponInput } from "@/lib/coupons";

export async function POST(req: NextRequest) {
  try {
    await createCoupon(parseCouponInput(await req.json().catch(() => null)));
  } catch (err) {
    if (!(err instanceof CouponError)) throw err;
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
