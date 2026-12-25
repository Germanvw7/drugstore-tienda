import { nanoid } from "nanoid";
import { businessDay, isValidDay } from "@/lib/business-day";
import { db, transaction } from "@/lib/db";
import { Offer, OfferInput, Promo } from "@/types";

/** Error con un mensaje pensado para mostrarle a la persona. */
export class OfferError extends Error {}

type OfferRow = {
  id: string;
  kind: string;
  percent: number | null;
  active: number;
  startsOn: string | null;
  endsOn: string | null;
};

export async function listOffers(): Promise<Offer[]> {
  const rows = await db.all<OfferRow>(
    `SELECT id, kind, percent, active, startsOn, endsOn FROM offers
       ORDER BY active DESC, createdAt DESC`
  );
  const products = await db.all<{ offerId: string; productId: string }>(
    `SELECT offerId, productId FROM offer_products`
  );
  return rows.map((row) => ({
    id: row.id,
    promo: row.percent ?? (row.kind as Promo),
    active: Boolean(row.active),
    startsOn: row.startsOn ?? undefined,
    endsOn: row.endsOn ?? undefined,
    productIds: products
      .filter((p) => p.offerId === row.id)
      .map((p) => p.productId),
  }));
}

/**
 * Un producto con dos ofertas el mismo día no tendría un precio claro. Las
 * que ya terminaron no molestan.
 */
async function assertFree(offerId: string) {
  const today = businessDay();
  const taken = await db.all<{ name: string }>(
    `SELECT DISTINCT p.name FROM offer_products mine
       JOIN offer_products other
         ON other.productId = mine.productId AND other.offerId != mine.offerId
       JOIN offers me ON me.id = mine.offerId
       JOIN offers o ON o.id = other.offerId AND o.active = 1
         AND MAX(COALESCE(me.startsOn, ''), COALESCE(o.startsOn, ''), ?)
           <= MIN(COALESCE(me.endsOn, '9999'), COALESCE(o.endsOn, '9999'))
       JOIN products p ON p.id = mine.productId
       WHERE mine.offerId = ? ORDER BY p.name COLLATE NOCASE`,
    [today, offerId]
  );
  if (taken.length > 0) {
    throw new OfferError(
      `Ya está en otra oferta prendida: ${taken.map((p) => p.name).join(", ")}. Apagá la otra, sacalo de esta o cambiá las fechas.`
    );
  }
}

/** Crea una oferta prendida, o cambia una sin prenderla ni apagarla. */
export async function saveOffer(
  { promo, productIds, startsOn, endsOn }: OfferInput,
  id?: string
): Promise<string> {
  const kind = typeof promo === "number" ? "porcentaje" : promo;
  const percent = typeof promo === "number" ? promo : null;
  return transaction(async () => {
    const offerId = id ?? nanoid(10);
    if (id) {
      const changed = await db.run(
        `UPDATE offers SET kind = ?, percent = ?, startsOn = ?, endsOn = ?
           WHERE id = ?`,
        [kind, percent, startsOn ?? null, endsOn ?? null, id]
      );
      if (changed === 0) throw new OfferError("Esa oferta ya no existe.");
      await db.run(`DELETE FROM offer_products WHERE offerId = ?`, [id]);
    } else {
      await db.run(
        `INSERT INTO offers (id, kind, percent, active, createdAt, startsOn, endsOn)
           VALUES (?, ?, ?, 1, ?, ?, ?)`,
        [
          offerId,
          kind,
          percent,
          new Date().toISOString(),
          startsOn ?? null,
          endsOn ?? null,
        ]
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

function isOptionalDay(value: unknown): value is string | undefined {
  return (
    value === undefined || (typeof value === "string" && isValidDay(value))
  );
}

/** Lee una oferta que llega por la API; null si algo no sirve. */
export function parseOfferInput(body: unknown): OfferInput | null {
  const { promo, productIds, startsOn, endsOn } = (body ?? {}) as Record<
    string,
    unknown
  >;
  const validPromo =
    promo === "3x2" ||
    promo === "2x1" ||
    (Number.isInteger(promo) && Number(promo) >= 1 && Number(promo) <= 90);
  if (
    !validPromo ||
    !Array.isArray(productIds) ||
    productIds.length === 0 ||
    productIds.length > 5000 ||
    !productIds.every((id) => typeof id === "string") ||
    !isOptionalDay(startsOn) ||
    !isOptionalDay(endsOn) ||
    (endsOn && (endsOn < businessDay() || (startsOn && startsOn > endsOn)))
  ) {
    return null;
  }
  return { promo: promo as Promo, productIds, startsOn, endsOn };
}
