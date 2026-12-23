import { NextResponse } from "next/server";
import { listStockAlerts } from "@/lib/stock";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ alerts: await listStockAlerts() });
}
