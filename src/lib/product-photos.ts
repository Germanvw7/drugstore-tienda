import { nanoid } from "nanoid";
import { db, transaction } from "@/lib/db";

/** El panel achica la foto antes de mandarla: más que esto no es una de esas. */
const MAX_PHOTO_BYTES = 1_000_000;

/** Mira el contenido, no el tipo que declara quien la manda. */
function isJpeg(data: Uint8Array): boolean {
  return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
}

/** Lee la foto que manda el panel, o contesta por qué no sirve. */
export async function readPhoto(
  req: Request
): Promise<Uint8Array<ArrayBuffer> | Response> {
  const reject = (error: string, status: number) =>
    Response.json({ error }, { status });
  if (Number(req.headers.get("content-length")) > MAX_PHOTO_BYTES) {
    return reject("La foto es demasiado pesada.", 413);
  }
  const data = new Uint8Array(await req.arrayBuffer());
  return data.length > MAX_PHOTO_BYTES || !isJpeg(data)
    ? reject("No se pudo leer la foto. Probá con otra.", 400)
    : data;
}

/** La dirección cambia con cada foto nueva, así que se guarda para siempre. */
export function photoResponse(data: ArrayBuffer | undefined): Response {
  if (!data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Guarda o reemplaza la foto. Cada foto lleva una versión nueva, así el
 * celular del cliente no sigue mostrando la anterior. Devuelve null si el
 * producto ya no existe.
 */
export async function savePhoto(
  productId: string,
  data: Uint8Array
): Promise<string | null> {
  const version = nanoid(10);
  return transaction(async () => {
    const updated = await db.run(
      `UPDATE products SET photoVersion = ? WHERE id = ?`,
      [version, productId]
    );
    if (updated === 0) return null;
    await db.run(
      `INSERT INTO product_photos (productId, version, data) VALUES (?, ?, ?)
       ON CONFLICT (productId) DO UPDATE SET
         version = excluded.version, data = excluded.data`,
      [productId, version, data]
    );
    return version;
  });
}

export async function deletePhoto(productId: string): Promise<void> {
  await transaction(async () => {
    await db.run(`UPDATE products SET photoVersion = NULL WHERE id = ?`, [
      productId,
    ]);
    await db.run(`DELETE FROM product_photos WHERE productId = ?`, [productId]);
  });
}

export async function getPhoto(
  productId: string,
  version: string
): Promise<ArrayBuffer | undefined> {
  const row = await db.get<{ data: ArrayBuffer }>(
    `SELECT data FROM product_photos WHERE productId = ? AND version = ?`,
    [productId, version]
  );
  return row?.data;
}
