import Link from "next/link";
import type { ReactNode } from "react";
import SalesTabs from "@/components/admin/SalesTabs";
import { isStoreId, StoreId, stores } from "@/data/stores";
import { addDays, businessDay, isValidDay } from "@/lib/business-day";
import { formatCurrency } from "@/lib/price";
import { countLabel, formatQty } from "@/lib/quantity";
import { getReport, Period, periodOf } from "@/lib/reports";

export const dynamic = "force-dynamic";

const STILL_VISIBLE = 10;

function format(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("es-AR", {
    timeZone: "UTC",
    ...options,
  });
}

function periodTitle(period: Period, first: string, last: string): string {
  if (period === "mes") {
    return format(first, { month: "long", year: "numeric" });
  }
  const short = { day: "numeric", month: "long" } as const;
  return `Del ${format(first, short)} al ${format(last, short)}`;
}

function barLabel(from: string, to: string): string {
  if (from === to) return format(from, { weekday: "short", day: "numeric" });
  return `${format(from, { day: "numeric" })} al ${format(to, { day: "numeric" })}`;
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5">
      <h2 className="font-display text-lg font-bold text-brand-cream">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Pill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`rounded-full border px-4 py-2 text-sm font-bold ${
        active
          ? "border-brand-yellow bg-brand-yellow text-brand-ink"
          : "border-brand-yellow/30 text-brand-cream/80"
      }`}
    >
      {children}
    </Link>
  );
}

function StillList({
  products,
}: {
  products: { productId: string; name: string; stock: number }[];
}) {
  return (
    <ul className="divide-y divide-brand-yellow/10 text-sm">
      {products.map((p) => (
        <li key={p.productId} className="flex justify-between gap-3 py-2">
          <span className="text-brand-cream">{p.name}</span>
          <span className="shrink-0 tabular-nums text-brand-cream/70">
            Stock: {formatQty(p.stock)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminReportesPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string; dia?: string; local?: string }>;
}) {
  const { ver, dia, local } = await searchParams;
  const period: Period = ver === "mes" ? "mes" : "semana";
  const today = businessDay();
  const day = isValidDay(dia) && dia <= today ? dia : today;
  const storeId = isStoreId(local) ? local : undefined;
  const [first, last] = periodOf(period, day);
  const report = await getReport(period, day, storeId);

  const link = (to: { ver?: Period; dia?: string; local?: StoreId | "" }) => {
    const params = new URLSearchParams({ ver: to.ver ?? period });
    const nextDay = to.dia ?? day;
    if (nextDay !== today) params.set("dia", nextDay);
    const nextStore = to.local ?? storeId;
    if (nextStore) params.set("local", nextStore);
    return `/admin/ventas/reportes?${params}`;
  };

  const max = Math.max(1, ...report.bars.map((b) => b.total));
  const change =
    report.previous > 0
      ? Math.round((report.total / report.previous - 1) * 100)
      : null;
  const isCurrent = last >= today;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Reportes
      </h1>
      <SalesTabs />

      <nav aria-label="Local" className="mt-4 flex flex-wrap gap-2">
        <Pill href={link({ local: "" })} active={!storeId}>
          Los dos locales
        </Pill>
        {stores.map((s) => (
          <Pill
            key={s.id}
            href={link({ local: s.id })}
            active={storeId === s.id}
          >
            {s.address}
          </Pill>
        ))}
      </nav>
      <nav aria-label="Período" className="mt-3 flex gap-2">
        <Pill href={link({ ver: "semana" })} active={period === "semana"}>
          Por semana
        </Pill>
        <Pill href={link({ ver: "mes" })} active={period === "mes"}>
          Por mes
        </Pill>
      </nav>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-brand-cream first-letter:uppercase">
          {periodTitle(period, first, last)}
        </h2>
        <div className="flex gap-4 text-sm font-semibold text-brand-yellow">
          <Link
            href={link({ dia: addDays(first, -1) })}
            className="hover:underline"
          >
            ← Anterior
          </Link>
          {!isCurrent && (
            <Link
              href={link({ dia: addDays(last, 1) })}
              className="hover:underline"
            >
              Siguiente →
            </Link>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 md:items-start">
        <Card title="Vendido">
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-brand-yellow">
            {formatCurrency(report.total)}
          </p>
          <p className="mt-1 text-sm text-brand-cream/70">
            {countLabel(report.count, "venta")}
            {report.count > 0 &&
              `, ${formatCurrency(report.total / report.count)} en promedio`}
          </p>
          <p className="mt-1 text-sm text-brand-cream/70">
            {period === "semana" ? "La semana anterior" : "El mes anterior"}
            {isCurrent && ", a esta altura"}: {formatCurrency(report.previous)}
            {change !== null && ` (${change > 0 ? "+" : ""}${change}%)`}
          </p>
          {report.byStore.length > 1 && (
            <ul className="mt-3 flex flex-col gap-2 border-t border-brand-yellow/10 pt-3 text-sm font-semibold text-brand-cream">
              {report.byStore.map((s) => (
                <li key={s.storeId} className="flex justify-between gap-3">
                  <span>{stores.find((x) => x.id === s.storeId)?.address}</span>
                  <span className="tabular-nums">
                    {formatCurrency(s.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Ganancia">
          {report.profitSales > 0 ? (
            <>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-brand-yellow">
                {formatCurrency(report.profit)}
              </p>
              <p className="mt-1 text-sm text-brand-cream/70">
                Lo vendido menos lo que costó, sobre{" "}
                {formatCurrency(report.profitSales)} en ventas. No descuenta
                gastos ni comisiones.
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-brand-cream/60">
              Todavía no hay ventas de productos con el costo cargado.
            </p>
          )}
          {report.withoutCost > 0 && (
            <p className="mt-2 text-sm text-brand-cream/80">
              Quedaron afuera {formatCurrency(report.withoutCost)} de productos
              que no tenían el costo cargado.
            </p>
          )}
          <Link
            href="/admin/productos/precios"
            className="mt-3 inline-block text-sm font-semibold text-brand-yellow hover:underline"
          >
            Cargar costos →
          </Link>
        </Card>

        <Card title={period === "semana" ? "Por día" : "Por semana"}>
          <ul className="mt-3 flex flex-col gap-2 text-sm">
            {report.bars.map((b) => (
              <li key={b.from} className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-brand-cream/80">
                  {barLabel(b.from, b.to)}
                </span>
                <span className="flex-1" aria-hidden="true">
                  <span
                    className="block h-4 rounded-r bg-brand-yellow"
                    style={{ width: `${(b.total / max) * 100}%` }}
                  />
                </span>
                <span className="w-24 shrink-0 text-right tabular-nums text-brand-cream">
                  {b.from > today ? "–" : formatCurrency(b.total)}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Lo que más dejó">
          {report.best.length === 0 ? (
            <p className="mt-2 text-sm text-brand-cream/60">
              No hay ventas en estas fechas.
            </p>
          ) : (
            <ol className="mt-2 divide-y divide-brand-yellow/10 text-sm">
              {report.best.map((p, i) => (
                <li key={p.productId} className="flex gap-3 py-2">
                  <span className="w-5 shrink-0 text-brand-cream/60">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-brand-cream">
                    {p.name}
                    <span className="block text-xs text-brand-cream/60">
                      Cantidad: {formatQty(p.quantity)}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-brand-cream">
                    {formatCurrency(p.total)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title="Lo que no se mueve">
          <p className="mt-1 text-xs text-brand-cream/60">
            Con stock y sin ventas en los últimos 30 días. No incluye los
            productos cargados hace menos.
          </p>
          {report.still.length === 0 ? (
            <p className="mt-2 text-sm text-brand-cream/60">
              Por ahora no hay ninguno.
            </p>
          ) : (
            <>
              <StillList products={report.still.slice(0, STILL_VISIBLE)} />
              {report.still.length > STILL_VISIBLE && (
                <details>
                  <summary className="cursor-pointer py-2 text-sm font-semibold text-brand-yellow">
                    Ver los otros {report.still.length - STILL_VISIBLE}
                  </summary>
                  <StillList products={report.still.slice(STILL_VISIBLE)} />
                </details>
              )}
            </>
          )}
        </Card>
      </div>
      <p className="mt-4 text-xs text-brand-cream/60">
        Suma el mostrador y la página, sin lo anulado, lo cancelado ni lo de
        Mercado Pago sin pagar.
      </p>
    </div>
  );
}
