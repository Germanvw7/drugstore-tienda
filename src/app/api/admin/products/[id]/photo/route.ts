import { NextRequest, NextResponse } from "next/server";
import { deletePhoto, readPhoto, savePhoto } from "@/lib/product-photos";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = await readPhoto(req);
  if (data instanceof Response) return data;
  if (!(await savePhoto(id, data))) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await deletePhoto(id);
  return NextResponse.json({ ok: true });
}
