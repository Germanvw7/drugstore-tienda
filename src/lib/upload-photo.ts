const PRODUCT_SIDE = 900;

/** Achica la foto en el celular: sube rápido y la tienda carga liviana. */
export async function shrinkPhoto(
  file: File,
  maxSide = PRODUCT_SIDE
): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("No se pudo leer esa imagen. Probá con otra foto.");
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d")!;
  // Las imágenes con fondo transparente quedarían negras en JPEG.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.82)
  );
  if (!blob) throw new Error("No se pudo preparar la foto.");
  return blob;
}

export async function uploadPhoto(
  id: string,
  photo: Blob,
  owner: "products" | "banners" = "products"
) {
  const res = await fetch(`/api/admin/${owner}/${id}/photo`, {
    method: "PUT",
    headers: { "Content-Type": "image/jpeg" },
    body: photo,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? "No se pudo subir la foto.");
  }
}
