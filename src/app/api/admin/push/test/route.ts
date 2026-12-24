import { NextRequest, NextResponse } from "next/server";
import { sendOwnerTest } from "@/lib/push";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sent =
    typeof body?.endpoint === "string" ? await sendOwnerTest(body.endpoint) : 0;
  if (sent === 0) {
    return NextResponse.json(
      {
        error:
          "El aviso no salió. Desactivá los avisos y volvé a activarlos en este celular.",
      },
      { status: 502 }
    );
  }
  return NextResponse.json({ ok: true });
}
