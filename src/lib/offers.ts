import { nanoid } from "nanoid";
import { db, transaction } from "@/lib/db";
import { Offer, OfferInput, Promo } from "@/types";

/** Error con un mensaje pensado para mostrarle a la persona. */
export class OfferError extends Error {}

type OfferRow = {
  id: string;
  kind: string;
  percent: number | null;
  active: number;
};

export async function listOffers(): Promise<Offer[]> {
  const rows = await db.all<OfferRow>(
    `SELECT id, kind, percent, active FROM offers
       ORDER BY active DESC, createdAt DESC`
  );
  const products = await db.all<{ offerId: string; productId: string }>(
    `SELECT offerId, productId FROM offer_products`
  );
  return rows.map((row) => ({
    id: row.id,
    promo: row.percent ?? (row.kind as Promo),
    active: Boolean(row.active),
    productIds: products
      .filter((p) => p.offerId === row.id)
      .map((p) => p.productId),
  }));
}

/** Un producto con dos ofertas prendidas no tendría un precio claro. */
async function assertFree(offerId: string) {
  const taken = await db.all<{ name: string }>(
    `SELECT DISTINCT p.name FROM offer_products mine
       JOIN offer_products other
         ON other.productId = mine.productId AND other.offerId != mine.offerId
       JOIN offers o ON o.id = other.offerId AND o.active = 1
       JOIN products p ON p.id = mine.productId
       WHERE mine.offerId = ? ORDER BY p.name COLLATE NOCASE`,
    [offerId]
  );
  if (taken.length > 0) {
    throw new OfferError(
      `Ya está en otra oferta prendida: ${taken.map((p) => p.name).join(", ")}. Apagá la otra o sacalo de esta.`
    );
  }
}

/** Crea una oferta prendida, o cambia una sin prenderla ni apagarla. */
export async function saveOffer(
  { promo, productIds }: OfferInput,
  id?: string
): Promise<string> {
  const kind = typeof promo === "number" ? "porcentaje" : promo;
  const percent = typeof promo === "number" ? promo : null;
  return transaction(async () => {
    const offerId = id ?? nanoid(10);
    if (id) {
      const changed = await db.run(
        `UPDATE offers SET kind = ?, percent = ? WHERE id = ?`,
        [kind, percent, id]
      );
      if (changed === 0) throw new OfferError("Esa oferta ya no existe.");
      await db.run(`DELETE FROM offer_products WHERE offerId = ?`, [id]);
    } else {
      await db.run(
        `INSERT INTO offers (id, kind, percent, active, createdAt)
           VALUES (?, ?, ?, 1, ?)`,
        [offerId, kind, percent, new Date().toISOString()]
      );
    }
    for (const productId of new Set(productIds)) {
      await db.run(
        `INSERT INTO offer_products (offerId, productId)
           SELECT ?, id FROM products WHERE id = ?`,
        [offerId, productId]
      );
    }
    const { active } = (await db.get<{ active: number }>(
      `SELECT active FROM offers WHERE id = ?`,
      [offerId]
    ))!;
    if (active) await assertFree(offerId);
    return offerId;
  });
}

export async function setOfferActive(id: string, active: boolean) {
  await transaction(async () => {
    const changed = await db.run(`UPDATE offers SET active = ? WHERE id = ?`, [
      active ? 1 : 0,
      id,
    ]);
    if (changed === 0) throw new OfferError("Esa oferta ya no existe.");
    if (active) await assertFree(id);
  });
}

export async function deleteOffer(id: string) {
  await transaction(async () => {
    await db.run(`DELETE FROM offer_products WHERE offerId = ?`, [id]);
    await db.run(`DELETE FROM offers WHERE id = ?`, [id]);
  });
}

/** Lee una oferta que llega por la API; null si algo no sirve. */
export function parseOfferInput(body: unknown): OfferInput | null {
  const { promo, productIds } = (body ?? {}) as Record<string, unknown>;
  const validPromo =
    promo === "3x2" ||
    promo === "2x1" ||
    (Number.isInteger(promo) && Number(promo) >= 1 && Number(promo) <= 90);
  if (
    !validPromo ||
    !Array.isArray(productIds) ||
    productIds.length === 0 ||
    productIds.length > 5000 ||
    !productIds.every((id) => typeof id === "string")
  ) {
    return null;
  }
  return { promo: promo as Promo, productIds };
}
