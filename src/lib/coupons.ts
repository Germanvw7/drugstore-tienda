import { businessDay, formatShortDay, isValidDay } from "@/lib/business-day";
import { db, transaction } from "@/lib/db";
import { phoneKey } from "@/lib/whatsapp";
import { Coupon, CouponInput, CouponTerms } from "@/types";

/** Error con un mensaje pensado para mostrarle a la persona. */
export class CouponError extends Error {}

type CouponRow = {
  code: string;
  percent: number | null;
  amount: number | null;
  minTotal: number;
  firstOnly: number;
  maxUses: number | null;
  endsOn: string | null;
  active: number;
};

/** "hola 10" y "HOLA10" son el mismo cupón. */
function normalizeCode(code: string): string {
  return code.replace(/\s/g, "").toUpperCase();
}

async function usedBy(where: string, args: string[], phone: string) {
  const rows = await db.all<{ customerPhone: string }>(
    `SELECT customerPhone FROM orders WHERE status != 'cancelado' AND ${where}`,
    args
  );
  return rows.some((r) => phoneKey(r.customerPhone) === phoneKey(phone));
}

/**
 * Lo que rebaja un cupón que se puede usar hoy; si no, un CouponError con el
 * motivo. Con el teléfono mira también si ese cliente ya lo usó. Un pedido
 * cancelado devuelve el uso.
 */
export async function findCoupon(
  text: string,
  phone?: string
): Promise<CouponTerms> {
  const code = normalizeCode(text);
  const row = await db.get<CouponRow>(
    `SELECT * FROM coupons WHERE code = ? AND active = 1`,
    [code]
  );
  if (!row) throw new CouponError("Ese cupón no existe o ya no está vigente.");
  if (row.endsOn && row.endsOn < businessDay()) {
    throw new CouponError(`Ese cupón venció el ${formatShortDay(row.endsOn)}.`);
  }
  if (row.maxUses !== null) {
    const { uses } = (await db.get<{ uses: number }>(
      `SELECT COUNT(*) AS uses FROM orders
         WHERE couponCode = ? AND status != 'cancelado'`,
      [code]
    ))!;
    if (uses >= row.maxUses) throw new CouponError("Ese cupón ya se agotó.");
  }
  if (phone !== undefined) {
    if (row.firstOnly && (await usedBy("1 = 1", [], phone))) {
      throw new CouponError("Ese cupón es solo para la primera compra.");
    }
    if (await usedBy("couponCode = ?", [code], phone)) {
      throw new CouponError("Ya usaste ese cupón.");
    }
  }
  return {
    code,
    percent: row.percent ?? undefined,
    amount: row.amount ?? undefined,
    minTotal: row.minTotal,
  };
}

export async function listCoupons(): Promise<Coupon[]> {
  const rows = await db.all<CouponRow & { uses: number; discounted: number }>(
    `SELECT c.*, COUNT(o.id) AS uses, COALESCE(SUM(o.discount), 0) AS discounted
       FROM coupons c LEFT JOIN orders o
         ON o.couponCode = c.code AND o.status != 'cancelado'
       GROUP BY c.code ORDER BY c.active DESC, c.createdAt DESC`
  );
  return rows.map((row) => ({
    code: row.code,
    percent: row.percent ?? undefined,
    amount: row.amount ?? undefined,
    minTotal: row.minTotal,
    firstOnly: Boolean(row.firstOnly),
    maxUses: row.maxUses ?? undefined,
    endsOn: row.endsOn ?? undefined,
    active: Boolean(row.active),
    uses: row.uses,
    discounted: row.discounted,
  }));
}

export async function createCoupon(input: CouponInput) {
  await transaction(async () => {
    // Un pedido viejo con ese código contaría como uso del nuevo.
    const taken =
      (await db.get(`SELECT 1 FROM coupons WHERE code = ?`, [input.code])) ??
      (await db.get(`SELECT 1 FROM orders WHERE couponCode = ?`, [input.code]));
    if (taken) {
      throw new CouponError(`El código ${input.code} ya se usó. Elegí otro.`);
    }
    await db.run(
      `INSERT INTO coupons (code, percent, amount, minTotal, firstOnly,
         maxUses, endsOn, active, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        input.code,
        input.percent ?? null,
        input.amount ?? null,
        input.minTotal,
        input.firstOnly ? 1 : 0,
        input.maxUses ?? null,
        input.endsOn ?? null,
        new Date().toISOString(),
      ]
    );
  });
}

export async function setCouponActive(code: string, active: boolean) {
  const changed = await db.run(`UPDATE coupons SET active = ? WHERE code = ?`, [
    active ? 1 : 0,
    code,
  ]);
  if (changed === 0) throw new CouponError("Ese cupón ya no existe.");
}

export async function deleteCoupon(code: string) {
  await db.run(`DELETE FROM coupons WHERE code = ?`, [code]);
}

function isWhole(value: unknown, min: number, max: number): value is number {
  return (
    Number.isInteger(value) && Number(value) >= min && Number(value) <= max
  );
}

/** Lee un cupón que llega por la API, o dice qué está mal. */
export function parseCouponInput(body: unknown): CouponInput {
  const { code, percent, amount, minTotal, firstOnly, maxUses, endsOn } =
    (body ?? {}) as Record<string, unknown>;
  const clean = typeof code === "string" ? normalizeCode(code) : "";
  if (!/^[A-Z0-9Ñ-]{3,20}$/.test(clean)) {
    throw new CouponError(
      "El código lleva entre 3 y 20 letras sin acento o números."
    );
  }
  if (
    percent === undefined
      ? !isWhole(amount, 1, 10_000_000)
      : amount !== undefined || !isWhole(percent, 1, 90)
  ) {
    throw new CouponError("Revisá cuánto descuenta.");
  }
  const minimum = minTotal ?? 0;
  if (!isWhole(minimum, 0, 100_000_000)) {
    throw new CouponError("Revisá la compra mínima.");
  }
  if (amount !== undefined && minimum <= Number(amount)) {
    throw new CouponError(
      "Poné una compra mínima mayor que el descuento: si no, el pedido sale gratis."
    );
  }
  if (maxUses !== undefined && !isWhole(maxUses, 1, 1_000_000)) {
    throw new CouponError("Revisá cuántas veces se puede usar.");
  }
  if (
    endsOn !== undefined &&
    !(
      typeof endsOn === "string" &&
      isValidDay(endsOn) &&
      endsOn >= businessDay()
    )
  ) {
    throw new CouponError("Revisá hasta qué día vale.");
  }
  return {
    code: clean,
    percent: percent as number | undefined,
    amount: amount as number | undefined,
    minTotal: minimum,
    firstOnly: firstOnly === true,
    maxUses,
    endsOn: endsOn as string | undefined,
  };
}
