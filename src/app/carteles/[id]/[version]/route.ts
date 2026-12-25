import { getBannerPhoto } from "@/lib/banners";
import { photoResponse } from "@/lib/product-photos";

/** Foto pública de un cartel del inicio. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; version: string }> }
) {
  const { id, version } = await params;
  return photoResponse(await getBannerPhoto(id, version));
}
