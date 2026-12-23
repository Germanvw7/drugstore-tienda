import { NextRequest, NextResponse } from "next/server";
import {
  deletePhoto,
  isJpeg,
  MAX_PHOTO_BYTES,
  savePhoto,
} from "@/lib/product-photos";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (Number(req.headers.get("content-length")) > MAX_PHOTO_BYTES) {
    return NextResponse.json(
      { error: "La foto es demasiado pesada." },
      { status: 413 }
    );
  }
  const data = new Uint8Array(await req.arrayBuffer());
  if (data.length > MAX_PHOTO_BYTES || !isJpeg(data)) {
    return NextResponse.json(
      { error: "No se pudo leer la foto. Probá con otra." },
      { status: 400 }
    );
  }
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
