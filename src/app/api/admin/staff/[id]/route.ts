import { NextRequest, NextResponse } from "next/server";
import { deleteStaff, MIN_STAFF_PASSWORD, setStaffPassword } from "@/lib/staff";

type Context = { params: Promise<{ id: string }> };

/** Clave nueva. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (
    typeof body?.password !== "string" ||
    body.password.length < MIN_STAFF_PASSWORD
  ) {
    return NextResponse.json(
      {
        error: `La clave tiene que tener al menos ${MIN_STAFF_PASSWORD} letras o números.`,
      },
      { status: 400 }
    );
  }
  if (!(await setStaffPassword(id, body.password))) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  await deleteStaff((await params).id);
  return NextResponse.json({ ok: true });
}
