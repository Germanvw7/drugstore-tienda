import { NextRequest, NextResponse } from "next/server";
import {
  deleteOwner,
  MIN_OWNER_PASSWORD,
  OwnerError,
  setOwnerPassword,
} from "@/lib/owners";

type Context = { params: Promise<{ id: string }> };

/** Clave nueva. */
export async function PATCH(req: NextRequest, { params }: Context) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (
    typeof body?.password !== "string" ||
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
    if (!(await setOwnerPassword(id, body.password))) {
      return NextResponse.json({ error: "No encontrado." }, { status: 404 });
    }
  } catch (err) {
    if (err instanceof OwnerError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  await deleteOwner((await params).id);
  return NextResponse.json({ ok: true });
}
