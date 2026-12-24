import { NextRequest, NextResponse } from "next/server";
import {
  parseSupplierInput,
  saveSupplier,
  SupplierError,
} from "@/lib/suppliers";

export async function POST(req: NextRequest) {
  try {
    await saveSupplier(parseSupplierInput(await req.json().catch(() => null)));
  } catch (err) {
    if (!(err instanceof SupplierError)) throw err;
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
