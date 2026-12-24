import Link from "next/link";
import SalesTabs from "@/components/admin/SalesTabs";
import { addDays, businessDay, formatShortDay } from "@/lib/business-day";
import { getVisitReport, SearchCount } from "@/lib/visits";
import type { VisitStep } from "@/lib/track";

export const dynamic = "force-dynamic";

const stepLabel: Record<VisitStep, string> = {
  entro: "Entraron a la página",
  producto: "Abrieron un producto",
  carrito: "Tuvieron algo en el carrito",
  pedir: "Llegaron a finalizar el pedido",
};

const periods = [
  { days: 1, label: "Hoy" },
  { days: 7, label: "7 días" },
  { days: 30, label: "30 días" },
];

function SearchList({
  title,
  hint,
  searches,
}: {
  title: string;
  hint: string;
  searches: SearchCount[];
}) {
  return (
    <section className="rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5">
      <h2 className="font-display text-lg font-bold text-brand-cream">
        {title}
      </h2>
      <p className="text-sm text-brand-cream/60">{hint}</p>
      {searches.length === 0 ? (
        <p className="mt-3 text-sm text-brand-cream/70">Todavía nada.</p>
      ) : (
        <ul className="mt-3 divide-y divide-brand-yellow/10 text-sm">
          {searches.map((s) => (
            <li key={s.key} className="flex justify-between gap-3 py-2">
              <span className="min-w-0 break-words text-brand-cream">
                {s.key}
              </span>
              <span className="shrink-0 tabular-nums text-brand-cream/70">
                {s.count === 1 ? "1 vez" : `${s.count} veces`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function VisitsPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string }>;
}) {
  const { dias } = await searchParams;
  const days = periods.find((p) => String(p.days) === dias)?.days ?? 7;
  const last = businessDay();
  const first = addDays(last, 1 - days);
  const report = await getVisitReport(first, last);

  const rows = [
    ...report.steps.map((s) => ({ label: stepLabel[s.step], count: s.count })),
    { label: "Pedidos hechos", count: report.orders },
  ];
  const visitors = report.steps[0].count;
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Visitas
      </h1>
      <SalesTabs />
      <nav aria-label="Período" className="mt-4 flex gap-2">
        {periods.map((p) => (
          <Link
            key={p.days}
            href={`/admin/ventas/visitas?dias=${p.days}`}
            aria-current={p.days === days ? "true" : undefined}
            className={`rounded-full border px-4 py-2 text-sm font-bold ${
              p.days === days
                ? "border-brand-yellow bg-brand-yellow text-brand-ink"
                : "border-brand-yellow/30 text-brand-cream/80"
            }`}
          >
            {p.label}
          </Link>
        ))}
      </nav>

      <section className="mt-6 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5">
        <h2 className="font-display text-lg font-bold text-brand-cream">
          Hasta dónde llegan
        </h2>
        <p className="text-sm text-brand-cream/60">
          {days === 1
            ? "Hoy"
            : `Del ${formatShortDay(first)} al ${formatShortDay(last)}`}
          . Cada teléfono cuenta una vez por día. Ustedes y los empleados no
          cuentan.
        </p>
        <ul className="mt-4 flex flex-col gap-4">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-brand-cream">{r.label}</span>
                <span className="shrink-0 tabular-nums text-brand-cream">
                  <strong>{r.count}</strong>
                  {visitors > 0 && r.count <= visitors && (
                    <span className="text-brand-cream/60">
                      {" "}
                      · {Math.round((r.count / visitors) * 100)}%
                    </span>
                  )}
                </span>
              </div>
              <div
                aria-hidden
                className="mt-1 h-2 rounded-r bg-brand-yellow"
                style={{ width: `${(r.count / max) * 100}%` }}
              />
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <SearchList
          title="Buscaron y no encontraron"
          hint="Sirve para saber qué conviene traer."
          searches={report.missing}
        />
        <SearchList
          title="Lo más buscado"
          hint="Búsquedas que mostraron productos."
          searches={report.found}
        />
      </div>
    </div>
  );
}
