import { NextRequest, NextResponse } from "next/server";
import { deleteExpiration } from "@/lib/expirations";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await deleteExpiration((await params).id);
  return NextResponse.json({ ok: true });
}
