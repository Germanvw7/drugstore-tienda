import { NextRequest, NextResponse } from "next/server";
import { isStoreId } from "@/data/stores";
import { createStaff, MIN_STAFF_PASSWORD, StaffError } from "@/lib/staff";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name =
    typeof body?.name === "string" ? body.name.trim().slice(0, 60) : "";
  // Hace falta alguna letra o número: es lo que identifica al empleado.
  if (!/[\p{L}\p{N}]/u.test(name)) {
    return NextResponse.json({ error: "Falta el nombre." }, { status: 400 });
  }
  if (!isStoreId(body.storeId)) {
    return NextResponse.json({ error: "Elegí el local." }, { status: 400 });
  }
  if (
    typeof body.password !== "string" ||
    body.password.length < MIN_STAFF_PASSWORD
  ) {
    return NextResponse.json(
      {
        error: `La clave tiene que tener al menos ${MIN_STAFF_PASSWORD} letras o números.`,
      },
      { status: 400 }
    );
  }
  try {
    await createStaff(name, body.storeId, body.password);
  } catch (err) {
    if (err instanceof StaffError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
