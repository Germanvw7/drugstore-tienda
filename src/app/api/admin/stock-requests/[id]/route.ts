import { NextRequest, NextResponse } from "next/server";
import { deleteStockRequest } from "@/lib/stock-requests";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await deleteStockRequest((await params).id);
  return NextResponse.json({ ok: true });
}
