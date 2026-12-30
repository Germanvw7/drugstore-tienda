import { NextRequest, NextResponse } from "next/server";
import { trackingLabel } from "@/lib/order-labels";
import { listOrdersByIds } from "@/lib/orders";

const MAX_IDS = 30;

/** En qué está cada pedido. Solo contesta por números que ya se conocen. */
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .filter(Boolean)
    .slice(0, MAX_IDS);
  const orders = await listOrdersByIds(ids);
  return NextResponse.json(
    { status: Object.fromEntries(orders.map((o) => [o.id, trackingLabel(o)])) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
