import { nanoid } from "nanoid";
import { db, transaction } from "@/lib/db";
import { isWhatsappPhone } from "@/lib/whatsapp";
import { Supplier, SupplierInput } from "@/types";

/** Error con un mensaje pensado para mostrarle a la persona. */
export class SupplierError extends Error {}

export async function listSuppliers(): Promise<Supplier[]> {
  const rows = await db.all<{
    id: string;
    name: string;
    phone: string | null;
    note: string | null;
  }>(`SELECT * FROM suppliers ORDER BY name COLLATE NOCASE`);
  const products = await db.all<{ supplierId: string; productId: string }>(
    `SELECT * FROM supplier_products`
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone ?? undefined,
    note: row.note ?? undefined,
    productIds: products
      .filter((p) => p.supplierId === row.id)
      .map((p) => p.productId),
  }));
}

async function addProducts(supplierId: string, productIds: string[]) {
  for (const productId of new Set(productIds)) {
    await db.run(
      `INSERT OR IGNORE INTO supplier_products (supplierId, productId)
         SELECT ?, id FROM products WHERE id = ?`,
      [supplierId, productId]
    );
  }
}

/** Crea un proveedor o cambia uno. Su nombre cambia también en los encargos. */
export async function saveSupplier(input: SupplierInput, id?: string) {
  await transaction(async () => {
    const supplierId = id ?? nanoid(10);
    const taken = await db.get(
      `SELECT 1 FROM suppliers WHERE name = ? AND id != ?`,
      [input.name, supplierId]
    );
    if (taken) throw new SupplierError("Ya hay un proveedor con ese nombre.");
    const values = [input.name, input.phone ?? null, input.note ?? null];
    if (id) {
      const before = await db.get<{ name: string }>(
        `SELECT name FROM suppliers WHERE id = ?`,
        [id]
      );
      if (!before) throw new SupplierError("Ese proveedor ya no existe.");
      await db.run(
        `UPDATE suppliers SET name = ?, phone = ?, note = ? WHERE id = ?`,
        [...values, id]
      );
      await db.run(
        `UPDATE purchases SET supplier = ? WHERE supplier = ? COLLATE NOCASE`,
        [input.name, before.name]
      );
      await db.run(`DELETE FROM supplier_products WHERE supplierId = ?`, [id]);
    } else {
      await db.run(
        `INSERT INTO suppliers (name, phone, note, id) VALUES (?, ?, ?, ?)`,
        [...values, supplierId]
      );
    }
    await addProducts(supplierId, input.productIds);
  });
}

/** Los encargos que ya se le hicieron quedan. */
export async function deleteSupplier(id: string) {
  await transaction(async () => {
    await db.run(`DELETE FROM supplier_products WHERE supplierId = ?`, [id]);
    await db.run(`DELETE FROM suppliers WHERE id = ?`, [id]);
  });
}

/**
 * Anota lo que se le encarga a un proveedor, creándolo si es nuevo. Devuelve
 * el nombre como está guardado. Llamar dentro de una transacción.
 */
export async function learnSupplier(
  name: string,
  productIds: string[]
): Promise<string> {
  await db.run(`INSERT OR IGNORE INTO suppliers (id, name) VALUES (?, ?)`, [
    nanoid(10),
    name,
  ]);
  const supplier = (await db.get<{ id: string; name: string }>(
    `SELECT id, name FROM suppliers WHERE name = ?`,
    [name]
  ))!;
  await addProducts(supplier.id, productIds);
  return supplier.name;
}

/** Lee un proveedor que llega por la API, o explica qué está mal. */
export function parseSupplierInput(body: unknown): SupplierInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const text = (value: unknown, max: number) =>
    typeof value === "string" ? value.trim().slice(0, max) : "";
  const name = text(b.name, 80);
  if (!name) throw new SupplierError("Escribí el nombre del proveedor.");
  const phone = text(b.phone, 30);
  if (phone && !isWhatsappPhone(phone)) {
    throw new SupplierError(
      "Revisá el teléfono: poné la característica y el número."
    );
  }
  const productIds = Array.isArray(b.productIds) ? b.productIds : [];
  return {
    name,
    phone: phone || undefined,
    note: text(b.note, 300) || undefined,
    productIds: productIds.filter((id) => typeof id === "string"),
  };
}
