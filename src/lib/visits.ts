import { businessDay, businessDayRange } from "@/lib/business-day";
import { db, transaction } from "@/lib/db";
import { searchable } from "@/lib/search";
import type { VisitStep } from "@/lib/track";

const STEPS: VisitStep[] = ["entro", "producto", "carrito", "pedir"];
const MAX_SEARCH_LENGTH = 40;
// Para que nadie pueda llenar la base escribiendo cualquier cosa.
const MAX_SEARCHES_PER_DAY = 1000;
const TOP = 10;

export function isVisitStep(value: unknown): value is VisitStep {
  return STEPS.includes(value as VisitStep);
}

async function add(kind: string, key = "") {
  await db.run(
    `INSERT INTO visits (day, kind, key, count) VALUES (?, ?, ?, 1)
       ON CONFLICT (day, kind, key) DO UPDATE SET count = count + 1`,
    [businessDay(), kind, key]
  );
}

export async function countStep(step: VisitStep) {
  await add(step);
}

export async function countSearch(search: string, found: boolean) {
  const key = searchable(search)
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MAX_SEARCH_LENGTH);
  // Un número largo puede ser un teléfono o un DNI: no se guarda.
  if (key.length < 2 || key.replace(/\D/g, "").length > 5 || /@/.test(key)) {
    return;
  }
  await transaction(async () => {
    const today = await db.get<{ total: number }>(
      `SELECT COUNT(*) AS total FROM visits WHERE day = ? AND key <> ''`,
      [businessDay()]
    );
    if (today!.total >= MAX_SEARCHES_PER_DAY) return;
    await add(found ? "encontro" : "no_encontro", key);
  });
}

export type SearchCount = { key: string; count: number };

export async function getVisitReport(first: string, last: string) {
  const rows = await db.all<{ kind: string; count: number }>(
    `SELECT kind, SUM(count) AS count FROM visits
       WHERE day BETWEEN ? AND ? AND key = '' GROUP BY kind`,
    [first, last]
  );
  const counts = new Map(rows.map((r) => [r.kind, r.count]));
  const top = (kind: string) =>
    db.all<SearchCount>(
      `SELECT key, SUM(count) AS count FROM visits
         WHERE day BETWEEN ? AND ? AND kind = ? AND key <> ''
         GROUP BY key ORDER BY count DESC, key LIMIT ?`,
      [first, last, kind, TOP]
    );
  const orders = await db.get<{ total: number }>(
    `SELECT COUNT(*) AS total FROM orders
       WHERE createdAt >= ? AND createdAt < ? AND status <> 'cancelado'`,
    [businessDayRange(first)[0], businessDayRange(last)[1]]
  );
  return {
    steps: STEPS.map((step) => ({ step, count: counts.get(step) ?? 0 })),
    orders: orders!.total,
    found: await top("encontro"),
    missing: await top("no_encontro"),
  };
}
