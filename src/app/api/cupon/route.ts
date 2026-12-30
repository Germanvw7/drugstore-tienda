import { NextRequest, NextResponse } from "next/server";
import { CouponError, findCoupon } from "@/lib/coupons";
import { clientIp, hit } from "@/lib/rate-limit";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_TRIES = 20;

/** Qué descuenta un cupón. Al confirmar el pedido se revisa de nuevo. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (typeof body?.code !== "string" || body.code.length > 40) {
    return NextResponse.json({ error: "Escribí el cupón." }, { status: 400 });
  }
  // Freno a quien prueba códigos al azar.
  if ((await hit(`cupon:${clientIp(req)}`, WINDOW_MS)) > MAX_TRIES) {
    return NextResponse.json(
      { error: "Probaste muchos cupones. Esperá unos minutos." },
      { status: 429 }
    );
  }
  try {
    return NextResponse.json({ coupon: await findCoupon(body.code) });
  } catch (err) {
    if (!(err instanceof CouponError)) throw err;
    return NextResponse.json({ error: err.message }, { status: 404 });
  }
}
