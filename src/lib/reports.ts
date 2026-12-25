import { StoreId, stores } from "@/data/stores";
import { addDays, businessDay, businessDayRange } from "@/lib/business-day";
import { db } from "@/lib/db";
import { listOrderCosts, listOrdersBetween } from "@/lib/orders";
import { netTotal } from "@/lib/price";
import { roundQty } from "@/lib/quantity";
import { chargedItems, isOnlineSale, listSalesBetween } from "@/lib/sales";

export type Period = "semana" | "mes";

const STILL_DAYS = 30;
const TOP = 10;

type Ticket = {
  day: string;
  storeId: StoreId;
  total: number;
  items: {
    productId: string;
    name: string;
    quantity: number;
    lineTotal: number;
    cost?: number;
  }[];
};

export type Report = {
  total: number;
  count: number;
  /** Lo vendido en el período anterior, hasta el mismo momento. */
  previous: number;
  byStore: { storeId: StoreId; total: number }[];
  /** De lo que tenía el costo cargado al venderse. */
  profit: number;
  profitSales: number;
  /** Lo que sumaron los productos vendidos sin costo cargado. */
  withoutCost: number;
  /** Días de la semana, o semanas del mes. */
  bars: { from: string; to: string; total: number }[];
  best: { productId: string; name: string; quantity: number; total: number }[];
  /** Con stock y sin ventas en los últimos 30 días. */
  still: { productId: string; name: string; stock: number }[];
};

/** Lunes de esa semana. */
function mondayOf(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/** Primer y último día del período que contiene esa fecha. */
export function periodOf(period: Period, day: string): [string, string] {
  if (period === "semana") {
    const monday = mondayOf(day);
    return [monday, addDays(monday, 6)];
  }
  const first = `${day.slice(0, 8)}01`;
  const next = `${addDays(first, 31).slice(0, 8)}01`;
  return [first, addDays(next, -1)];
}

async function ticketsBetween(
  storeIds: StoreId[],
  from: string,
  to: string
): Promise<Ticket[]> {
  const tickets: Ticket[] = [];
  const orderCosts = await listOrderCosts(from, to);
  for (const storeId of storeIds) {
    for (const sale of await listSalesBetween(storeId, [from, to])) {
      if (sale.voidedAt) continue;
      tickets.push({
        day: businessDay(new Date(sale.createdAt)),
        storeId,
        total: sale.total,
        items: sale.items,
      });
    }
    for (const order of await listOrdersBetween(storeId, from, to)) {
      const total = netTotal(order);
      if (!isOnlineSale(order) || total <= 0) continue;
      tickets.push({
        day: businessDay(new Date(order.createdAt)),
        storeId,
        total,
        items: chargedItems(order).map((item) => ({
          ...item,
          cost: orderCosts.get(order.id)?.[item.productId],
        })),
      });
    }
  }
  return tickets;
}

function profitOf(tickets: Ticket[]) {
  const result = { profit: 0, profitSales: 0, withoutCost: 0 };
  for (const item of tickets.flatMap((t) => t.items)) {
    if (item.cost === undefined) {
      result.withoutCost += item.lineTotal;
    } else {
      result.profit += item.lineTotal - item.cost * item.quantity;
      result.profitSales += item.lineTotal;
    }
  }
  return result;
}

const sum = (tickets: Ticket[]) => tickets.reduce((s, t) => s + t.total, 0);

function barRanges(period: Period, first: string, last: string) {
  const ranges: { from: string; to: string }[] = [];
  for (let from = first; from <= last; ) {
    const end = period === "semana" ? from : addDays(mondayOf(from), 6);
    const to = end < last ? end : last;
    ranges.push({ from, to });
    from = addDays(to, 1);
  }
  return ranges;
}

function bestSellers(tickets: Ticket[]): Report["best"] {
  const products = new Map<string, Report["best"][number]>();
  for (const item of tickets.flatMap((t) => t.items)) {
    const { productId, name } = item;
    const row = products.get(productId) ?? {
      productId,
      name,
      quantity: 0,
      total: 0,
    };
    row.quantity = roundQty(row.quantity + item.quantity);
    row.total += item.lineTotal;
    products.set(productId, row);
  }
  return [...products.values()].sort((a, b) => b.total - a.total).slice(0, TOP);
}

async function stillProducts(storeIds: StoreId[]): Promise<Report["still"]> {
  const now = new Date();
  const since = new Date(now.getTime() - STILL_DAYS * 24 * 60 * 60 * 1000);
  const tickets = await ticketsBetween(
    storeIds,
    since.toISOString(),
    now.toISOString()
  );
  const sold = new Set(tickets.flatMap((t) => t.items.map((i) => i.productId)));
  // Uno recién cargado todavía no tuvo tiempo de venderse.
  const rows = await db.all<Report["still"][number]>(
    `SELECT p.id AS productId, p.name, SUM(s.stock) AS stock
       FROM products p JOIN product_stock s ON s.productId = p.id
       WHERE p.active = 1 AND p.createdAt < ? AND s.stock > 0
         AND s.storeId IN (${storeIds.map(() => "?").join(", ")})
       GROUP BY p.id ORDER BY stock DESC, p.name COLLATE NOCASE`,
    [since.toISOString(), ...storeIds]
  );
  return rows.filter((r) => !sold.has(r.productId));
}

/** Mostrador y página juntos. Sin local, los dos. */
export async function getReport(
  period: Period,
  day: string,
  storeId?: StoreId
): Promise<Report> {
  const storeIds = storeId ? [storeId] : stores.map((s) => s.id);
  const [first, last] = periodOf(period, day);
  const start = businessDayRange(first)[0];
  const end = businessDayRange(last)[1];
  const tickets = await ticketsBetween(storeIds, start, end);

  // Si el período no terminó, se compara con lo que iba a esta altura.
  const previousStart = businessDayRange(
    periodOf(period, addDays(first, -1))[0]
  )[0];
  const elapsed = Date.now() - Date.parse(start);
  const sameMoment = new Date(Date.parse(previousStart) + elapsed);
  const previousEnd =
    sameMoment.toISOString() < start ? sameMoment.toISOString() : start;

  return {
    total: sum(tickets),
    count: tickets.length,
    ...profitOf(tickets),
    previous: sum(await ticketsBetween(storeIds, previousStart, previousEnd)),
    byStore: storeIds.map((id) => ({
      storeId: id,
      total: sum(tickets.filter((t) => t.storeId === id)),
    })),
    bars: barRanges(period, first, last).map((range) => ({
      ...range,
      total: sum(
        tickets.filter((t) => t.day >= range.from && t.day <= range.to)
      ),
    })),
    best: bestSellers(tickets),
    still: await stillProducts(storeIds),
  };
}
