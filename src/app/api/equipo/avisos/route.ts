import { NextRequest, NextResponse } from "next/server";
import { deletePushTargets, parsePushTarget, savePushTarget } from "@/lib/push";
import { currentSessionHash } from "@/lib/staff";

const unauthorized = () =>
  NextResponse.json({ error: "No autorizado" }, { status: 401 });

/** Activa los avisos en este celular. */
export async function POST(req: NextRequest) {
  const session = await currentSessionHash();
  if (!session) return unauthorized();
  const target = parsePushTarget(await req.json().catch(() => null));
  if (!target) {
    return NextResponse.json(
      { error: "Este navegador no permite los avisos. Probá con Chrome." },
      { status: 400 }
    );
  }
  await savePushTarget(target, session);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const session = await currentSessionHash();
  if (!session) return unauthorized();
  await deletePushTargets(session);
  return NextResponse.json({ ok: true });
}
