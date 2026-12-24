import { db } from "@/lib/db";

const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;
const REFRESH_MS = 10 * 60 * 1000;
const MIN_TICKETS = 3; // con menos ventas todavía no es "lo más vendido"
const MIN_TOGETHER = 2;
const MAX_COMPANIONS = 6;

/** Solo ids y su orden: la tienda es pública y no muestra cantidades. */
export type Popular = {
  bestSellers: string[];
  /** Qué se llevó junto con cada producto, de lo más a lo menos repetido. */
  companions: Record<string, string[]>;
};

/** Productos de cada venta de mostrador y de la página del último mes. */
async function recentTickets(): Promise<string[][]> {
  const since = new Date(Date.now() - PERIOD_MS).toISOString();
  const rows = await db.all<{ itemsJson: string }>(
    `SELECT itemsJson FROM sales WHERE createdAt >= ? AND voidedAt IS NULL
     UNION ALL
     SELECT itemsJson FROM orders WHERE createdAt >= ?
       AND status != 'cancelado' AND paymentStatus != 'refunded'
       AND (paymentMethod != 'mercadopago' OR paymentStatus = 'paid')`,
    [since, since]
  );
  return rows.map((row) => {
    const items: { productId: string }[] = JSON.parse(row.itemsJson);
    return [...new Set(items.map((i) => i.productId))];
  });
}

function ranked(counts: Map<string, number>, min: number): string[] {
  return [...counts]
    .filter(([, count]) => count >= min)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}

function add(counts: Map<string, number>, id: string) {
  counts.set(id, (counts.get(id) ?? 0) + 1);
}

// Cuenta ventas y no unidades: una compra mayorista no define el ranking.
async function compute(): Promise<Popular> {
  const sold = new Map<string, number>();
  const together = new Map<string, Map<string, number>>();
  for (const ids of await recentTickets()) {
    for (const id of ids) {
      add(sold, id);
      const others = together.get(id) ?? new Map<string, number>();
      together.set(id, others);
      for (const other of ids) if (other !== id) add(others, other);
    }
  }
  const companions: Popular["companions"] = {};
  for (const [id, others] of together) {
    const list = ranked(others, MIN_TOGETHER).slice(0, MAX_COMPANIONS);
    if (list.length > 0) companions[id] = list;
  }
  return { bestSellers: ranked(sold, MIN_TICKETS), companions };
}

let cached: { at: number; value: Promise<Popular> } | null = null;

/** Se recalcula cada 10 minutos, no en cada visita. */
export function getPopular(): Promise<Popular> {
  if (!cached || Date.now() - cached.at > REFRESH_MS) {
    const entry = { at: Date.now(), value: compute() };
    cached = entry;
    entry.value.catch(() => {
      if (cached === entry) cached = null;
    });
  }
  return cached.value;
}
