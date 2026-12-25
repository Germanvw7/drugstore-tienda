import { NextRequest, NextResponse } from "next/server";
import {
  deleteSupplier,
  parseSupplierInput,
  saveSupplier,
  SupplierError,
} from "@/lib/suppliers";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Context) {
  const { id } = await params;
  try {
    const input = parseSupplierInput(await req.json().catch(() => null));
    await saveSupplier(input, id);
  } catch (err) {
    if (!(err instanceof SupplierError)) throw err;
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  await deleteSupplier((await params).id);
  return NextResponse.json({ ok: true });
}
