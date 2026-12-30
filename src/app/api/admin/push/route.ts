import { NextRequest, NextResponse } from "next/server";
import {
  deleteOwnerDevice,
  parsePushTarget,
  saveOwnerDevice,
} from "@/lib/push";

/** Activa o renueva los avisos de los dueños en este celular. */
export async function POST(req: NextRequest) {
  const target = parsePushTarget(await req.json().catch(() => null));
  if (!target) {
    return NextResponse.json(
      { error: "Este navegador no permite los avisos. Probá con Chrome." },
      { status: 400 }
    );
  }
  await saveOwnerDevice(target);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (typeof body?.endpoint === "string") {
    await deleteOwnerDevice(body.endpoint);
  }
  return NextResponse.json({ ok: true });
}
