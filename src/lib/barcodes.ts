import { db, transaction } from "@/lib/db";

/** Error con un mensaje pensado para mostrarle a la persona. */
export class BarcodeError extends Error {}

/** Deja al producto con exactamente esos códigos. */
export async function setBarcodes(productId: string, codes: string[]) {
  await transaction(async () => {
    await db.run(`DELETE FROM barcodes WHERE productId = ?`, [productId]);
    for (const code of codes) await addBarcode(code, productId);
  });
}

/** Le suma un código. Si ya es de otro producto, avisa de cuál. */
export async function addBarcode(code: string, productId: string) {
  await transaction(async () => {
    const other = await db.get<{ name: string }>(
      `SELECT p.name FROM barcodes b JOIN products p ON p.id = b.productId
         WHERE b.code = ? AND b.productId <> ?`,
      [code, productId]
    );
    if (other) {
      throw new BarcodeError(`El código ${code} ya es de ${other.name}.`);
    }
    await linkBarcode(code, productId);
  });
}

/** Le suma un código, salvo que ya sea de alguno. */
export async function linkBarcode(code: string, productId: string) {
  await db.run(
    `INSERT INTO barcodes (code, productId)
       SELECT ?, id FROM products WHERE id = ? ON CONFLICT (code) DO NOTHING`,
    [code, productId]
  );
}
