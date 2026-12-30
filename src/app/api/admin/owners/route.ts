import { NextRequest, NextResponse } from "next/server";
import { createOwner, MIN_OWNER_PASSWORD, OwnerError } from "@/lib/owners";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name =
    typeof body?.name === "string" ? body.name.trim().slice(0, 60) : "";
  if (!/[\p{L}\p{N}]/u.test(name)) {
    return NextResponse.json({ error: "Falta el nombre." }, { status: 400 });
  }
  if (
    typeof body.password !== "string" ||
    body.password.length < MIN_OWNER_PASSWORD
  ) {
    return NextResponse.json(
      {
        error: `La clave tiene que tener al menos ${MIN_OWNER_PASSWORD} letras o números.`,
      },
      { status: 400 }
    );
  }
  try {
    await createOwner(name, body.password);
  } catch (err) {
    if (err instanceof OwnerError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
