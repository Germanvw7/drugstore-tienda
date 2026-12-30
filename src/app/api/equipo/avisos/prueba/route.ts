import { NextResponse } from "next/server";
import { sendTest } from "@/lib/push";
import { currentSessionHash, currentStaff } from "@/lib/staff";

export async function POST() {
  const [session, staff] = await Promise.all([
    currentSessionHash(),
    currentStaff(),
  ]);
  if (!session || !staff) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  if ((await sendTest(session, staff.storeId)) === 0) {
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
