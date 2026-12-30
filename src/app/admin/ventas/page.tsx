import Link from "next/link";
import SaleRegister from "@/components/admin/SaleRegister";
import StorePicker from "@/components/admin/StorePicker";
import SalesTabs from "@/components/admin/SalesTabs";
import SalesList from "@/components/admin/SalesList";
import { storeInfo } from "@/data/store-info";
import {
  addDays,
  businessDay,
  formatDay,
  isValidDay,
} from "@/lib/business-day";
import { formatCurrency } from "@/lib/price";
import { currentAdminStore } from "@/lib/admin-store";
import { listStoreProducts } from "@/lib/products";
import { dayTotals, listSalesOfDay } from "@/lib/sales";
import { countLabel } from "@/lib/quantity";
import { sectionLabel, sections } from "@/lib/sections";

export const dynamic = "force-dynamic";

export default async function AdminVentasPage({
  searchParams,
}: {
  searchParams: Promise<{ dia?: string }>;
}) {
  const { dia } = await searchParams;
  const storeId = await currentAdminStore();
  const today = businessDay();
  const day = isValidDay(dia) && dia <= today ? dia : today;
  const isToday = day === today;
  const sales = await listSalesOfDay(storeId, day);
  const totals = await dayTotals(storeId, day);

  const cards = [
    { label: "Total", amount: totals.total },
    { label: "Mostrador", amount: totals.counter },
    { label: "Página", amount: totals.online },
  ];

  const what = [
    ...sections.map((s) => ({ label: sectionLabel[s], amount: totals[s] })),
    { label: "Envíos", amount: totals.delivery },
  ].filter((w) => w.amount > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Ventas
      </h1>
      <SalesTabs />

      <StorePicker current={storeId} />

      {isToday && (
        <SaleRegister
          key={storeId}
          storeId={storeId}
          products={await listStoreProducts(storeId)}
        />
      )}

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-brand-cream">
            {isToday ? "Hoy" : "Ventas del"} {formatDay(day)}
          </h2>
          <nav
            className="flex gap-4 text-sm font-semibold text-brand-yellow"
            aria-label="Cambiar de día"
          >
            <Link
              href={`/admin/ventas?dia=${addDays(day, -1)}`}
              className="hover:underline"
            >
              ← Día anterior
            </Link>
            {!isToday && (
              <>
                <Link
                  href={`/admin/ventas?dia=${addDays(day, 1)}`}
                  className="hover:underline"
                >
                  Día siguiente →
                </Link>
                <Link href="/admin/ventas" className="hover:underline">
                  Volver a hoy
                </Link>
              </>
            )}
          </nav>
        </div>

        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {cards.map((c) => (
            <div
              key={c.label}
              className="rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-4"
            >
              <dt className="text-sm text-brand-cream/70">{c.label}</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-brand-yellow">
                {formatCurrency(c.amount)}
              </dd>
            </div>
          ))}
        </dl>
        {what.length > 0 && (
          <p className="mt-3 text-sm text-brand-cream/80">
            {what
              .map((w) => `${w.label}: ${formatCurrency(w.amount)}`)
              .join(" · ")}
          </p>
        )}
        <p className="mt-2 text-xs text-brand-cream/60">
          {countLabel(totals.counterCount, "venta")} de mostrador, sin las
          anuladas, y {countLabel(totals.onlineCount, "pedido")} de la página,
          sin los cancelados ni los de Mercado Pago sin pagar. La jornada va de{" "}
          {storeInfo.dayStartsAtHour} a {storeInfo.dayStartsAtHour} de la
          mañana, para que lo vendido después de medianoche quede en la misma
          noche.
        </p>

        <h3 className="mt-8 font-display text-lg font-bold text-brand-cream">
          Ventas de mostrador
        </h3>
        <Link
          href={`/admin/pedidos?local=${storeId}&dia=${day}`}
          className="text-sm font-semibold text-brand-yellow hover:underline"
        >
          Ver los pedidos de la página de este día →
        </Link>
        <SalesList sales={sales} />
      </section>
    </div>
  );
}
