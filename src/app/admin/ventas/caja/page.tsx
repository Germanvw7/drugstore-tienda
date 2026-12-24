import Link from "next/link";
import CashForm from "@/components/admin/CashForm";
import SalesTabs from "@/components/admin/SalesTabs";
import StorePicker from "@/components/admin/StorePicker";
import { currentAdminStore } from "@/lib/admin-store";
import {
  addDays,
  businessDay,
  formatDay,
  isValidDay,
} from "@/lib/business-day";
import { cashIn, getCashDay, getClosing, lastOpening } from "@/lib/cash";
import { salePayments } from "@/lib/order-labels";
import { formatCurrency } from "@/lib/price";
import { countLabel } from "@/lib/quantity";

export const dynamic = "force-dynamic";

export default async function AdminCajaPage({
  searchParams,
}: {
  searchParams: Promise<{ dia?: string }>;
}) {
  const { dia } = await searchParams;
  const storeId = await currentAdminStore();
  const today = businessDay();
  const day = isValidDay(dia) && dia <= today ? dia : today;
  const [money, closing, usualOpening] = await Promise.all([
    getCashDay(storeId, day),
    getClosing(storeId, day),
    lastOpening(storeId, day),
  ]);

  const rows = salePayments.map(({ id, label }) => ({
    label,
    counter: money.counter[id],
    online: id === "tarjeta" ? 0 : money.online[id],
  }));
  if (money.counter.sin_anotar > 0) {
    rows.push({
      label: "Sin anotar",
      counter: money.counter.sin_anotar,
      online: 0,
    });
  }
  const total = rows.reduce((sum, r) => sum + r.counter + r.online, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Caja
      </h1>
      <SalesTabs />
      <StorePicker current={storeId} />

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-brand-cream first-letter:uppercase">
          {formatDay(day)}
        </h2>
        <nav
          className="flex gap-4 text-sm font-semibold text-brand-yellow"
          aria-label="Cambiar de día"
        >
          <Link
            href={`/admin/ventas/caja?dia=${addDays(day, -1)}`}
            className="hover:underline"
          >
            ← Día anterior
          </Link>
          {day !== today && (
            <Link
              href={`/admin/ventas/caja?dia=${addDays(day, 1)}`}
              className="hover:underline"
            >
              Día siguiente →
            </Link>
          )}
        </nav>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 md:items-start">
        <section className="rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5">
          <h2 className="font-display text-lg font-bold text-brand-cream">
            Lo que entró
          </h2>
          <table className="mt-3 w-full text-sm text-brand-cream">
            <thead className="text-left text-brand-cream/60">
              <tr>
                <th className="pb-2 font-normal">Medio</th>
                <th className="pb-2 text-right font-normal">Mostrador</th>
                <th className="pb-2 text-right font-normal">Página</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((r) => (
                <tr key={r.label} className="border-t border-brand-yellow/10">
                  <th className="py-2 text-left font-semibold">{r.label}</th>
                  <td className="py-2 text-right">
                    {formatCurrency(r.counter)}
                  </td>
                  <td className="py-2 text-right">
                    {formatCurrency(r.online)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 flex justify-between border-t border-brand-yellow/15 pt-3 font-display text-xl font-extrabold text-brand-yellow">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(total)}</span>
          </p>
          {money.pendingCount > 0 && (
            <p className="mt-3 text-sm text-brand-cream/80">
              Falta cobrar {countLabel(money.pendingCount, "pedido")} de este
              día: {formatCurrency(money.pendingTotal)}.
            </p>
          )}
          <p className="mt-3 text-xs text-brand-cream/60">
            Un pedido de la página cuenta el día en que se cobró: en efectivo,
            al entregarlo; con transferencia, cuando lo marcan como pagado. Por
            eso puede no coincidir con Ventas.
          </p>
        </section>

        <CashForm
          key={`${storeId} ${day} ${closing?.closedAt}`}
          storeId={storeId}
          day={day}
          cashIn={cashIn(money)}
          closing={closing}
          usualOpening={usualOpening}
        />
      </div>
    </div>
  );
}
