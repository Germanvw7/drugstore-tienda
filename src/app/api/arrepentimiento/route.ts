import { after, NextRequest, NextResponse } from "next/server";
import { notifyWithdrawal } from "@/lib/push";
import { clientIp, hit } from "@/lib/rate-limit";
import { createWithdrawal } from "@/lib/withdrawals";

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_HOUR = 10;

/** Un cliente se arrepiente de una compra. Se le da un código en el momento. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const text = (key: string, max: number) =>
    typeof body?.[key] === "string" && body[key].length <= max
      ? (body[key] as string).trim()
      : "";
  const orderId = text("orderId", 40).replace(/^#/, "");
  const name = text("name", 80);
  const phone = text("phone", 30);
  if (!orderId || !name || !/\d{6}/.test(phone.replace(/\D/g, ""))) {
    return NextResponse.json(
      { error: "Completá el número de pedido, tu nombre y tu teléfono." },
      { status: 400 }
    );
  }
  if ((await hit(`arrepentimiento:${clientIp(req)}`, HOUR_MS)) > MAX_PER_HOUR) {
    return NextResponse.json(
      { error: "Mandaste muchas solicitudes. Probá más tarde." },
      { status: 429 }
    );
  }
  const code = await createWithdrawal({
    orderId,
    name,
    phone,
    note: text("note", 500) || undefined,
  });
  after(() => notifyWithdrawal(name));
  return NextResponse.json({ code }, { status: 201 });
}
