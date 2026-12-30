import { NextRequest, NextResponse } from "next/server";
import { setWithdrawalDone } from "@/lib/withdrawals";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const body = await req.json().catch(() => null);
  if (typeof body?.done !== "boolean") {
    return NextResponse.json({ error: "Cambio inválido." }, { status: 400 });
  }
  await setWithdrawalDone((await params).code, body.done);
  return NextResponse.json({ ok: true });
}
