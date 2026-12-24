import { getPhoto, photoResponse } from "@/lib/product-photos";

/** Foto pública de un producto. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; version: string }> }
) {
  const { id, version } = await params;
  return photoResponse(await getPhoto(id, version));
}
