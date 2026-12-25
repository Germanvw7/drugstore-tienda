import { after, NextResponse } from "next/server";
import { listExpirationAlerts } from "@/lib/expirations";
import { notifyExpirations } from "@/lib/push";
import { releaseUnpaidOrders } from "@/lib/payments";
import { listStockAlerts } from "@/lib/stock";

export const dynamic = "force-dynamic";

export async function GET() {
  after(releaseUnpaidOrders);
  after(notifyExpirations);
  return NextResponse.json({
    alerts: await listStockAlerts(),
    expirations: await listExpirationAlerts(),
  });
}
