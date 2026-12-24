import { after, NextResponse } from "next/server";
import { releaseUnpaidOrders } from "@/lib/payments";
import { listStockAlerts } from "@/lib/stock";

export const dynamic = "force-dynamic";

export async function GET() {
  after(releaseUnpaidOrders);
  return NextResponse.json({ alerts: await listStockAlerts() });
}
