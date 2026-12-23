import { NextRequest } from "next/server";
import { getPhoto } from "@/lib/product-photos";

/** Foto pública de un producto. La dirección cambia con cada foto nueva. */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; version: string }> }
) {
  const { id, version } = await params;
  const data = await getPhoto(id, version);
  if (!data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
