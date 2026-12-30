import { NextRequest, NextResponse } from "next/server";
import { voidSale } from "@/lib/sales";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sale = await voidSale(id);
  if (!sale) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
  return NextResponse.json({ sale });
}
