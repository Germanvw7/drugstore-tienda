import Link from "next/link";
import type { ReactNode } from "react";
import AutoRefresh from "@/components/AutoRefresh";
import PushToggle from "@/components/PushToggle";
import { storeAddress, stores } from "@/data/stores";
import {
  addDays,
  businessDay,
  formatDay,
  formatShortDay,
} from "@/lib/business-day";
import { listOpenOrders, listOrdersToRefund } from "@/lib/orders";
import { awaitsPayment, isForLater } from "@/lib/order-labels";
import { formatCurrency, refundDue } from "@/lib/price";
import { countLabel } from "@/lib/quantity";
import { storeStatus } from "@/lib/hours";
import { getSchedules } from "@/lib/store-hours";
import { dayTotals } from "@/lib/sales";
import { listExpirations, soonLimit } from "@/lib/expirations";
import { vapidKeys } from "@/lib/push";
import { listStockAlerts } from "@/lib/stock";
import { listWaitedProducts } from "@/lib/stock-requests";
import { listWithdrawals } from "@/lib/withdrawals";
import { OrderStatus } from "@/types";

export const dynamic = "force-dynamic";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "nuevo", label: "Sin empezar" },
  { status: "en_preparacion", label: "En preparación" },
  { status: "listo", label: "Listos" },
  { status: "en_camino", label: "En camino" },
];

/** "25 min" o "3 h", para ver de un vistazo cuánto espera un pedido. */
function waitingTime(since: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(since)) / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? `${hours} h` : `${Math.floor(hours / 24)} días`;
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

export default async function AdminHomePage() {
  const today = businessDay();
  const [byStore, open, refunds, alerts, waited, expirations, allWithdrawals] =
    await Promise.all([
      Promise.all(
        stores.map(async (store) => ({
          store,
          today: await dayTotals(store.id, today),
          yesterday: await dayTotals(store.id, addDays(today, -1)),
          status: storeStatus((await getSchedules())[store.id]),
        }))
      ),
      listOpenOrders(),
      listOrdersToRefund(),
      listStockAlerts(),
      listWaitedProducts(),
      listExpirations(),
      listWithdrawals(),
    ]);
  const withdrawals = allWithdrawals.filter((w) => !w.doneAt);
  const expiring = expirations.filter((e) => e.day <= soonLimit());
  const toNotify = waited
    .flatMap((p) => p.requests)
    .filter((r) => r.available).length;
  const total = byStore.reduce((sum, s) => sum + s.today.total, 0);
  const waiting = open.filter((o) => !awaitsPayment(o));
  const oldest = waiting.find((o) => o.status === "nuevo" && !isForLater(o));
  const unpaid = open.length - waiting.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <AutoRefresh />
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Hoy
      </h1>
      <p className="text-brand-cream/60 first-letter:uppercase">
        {formatDay(today)}
      </p>
      <PushToggle area="admin" publicKey={(await vapidKeys()).publicKey} />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card title="Pedidos por entregar">
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STEPS.map(({ status, label }) => {
              const count = waiting.filter((o) => o.status === status).length;
              const urgent = status === "nuevo" && count > 0;
              return (
                <Link
                  key={status}
                  href={`/admin/pedidos?estado=${status}`}
                  className={`rounded-xl border p-3 text-center ${
                    urgent
                      ? "border-brand-red bg-brand-red/15"
                      : "border-brand-yellow/20"
                  }`}
                >
                  <span className="block font-display text-3xl font-extrabold tabular-nums text-brand-cream">
                    {count}
                  </span>
                  <span className="text-xs text-brand-cream/70">{label}</span>
                </Link>
              );
            })}
          </div>
          {oldest && (
            <p className="mt-3 text-sm text-brand-cream/80">
              El que más espera:{" "}
              <Link
                href={`/admin/pedidos/${oldest.id}`}
                className="font-semibold text-brand-yellow hover:underline"
              >
                {oldest.customerName}, hace {waitingTime(oldest.createdAt)}
              </Link>
            </p>
          )}
          {unpaid > 0 && (
            <p className="mt-2 text-sm text-brand-cream/60">
              Además, {countLabel(unpaid, "pedido")} de Mercado Pago sin pagar.
            </p>
          )}
        </Card>

        <Card title="Vendido hoy">
          <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-brand-yellow">
            {formatCurrency(total)}
          </p>
          <ul className="mt-3 flex flex-col gap-3 text-sm">
            {byStore.map(({ store, today: t, yesterday }) => (
              <li
                key={store.id}
                className="border-t border-brand-yellow/10 pt-3"
              >
                <p className="flex justify-between gap-3 font-semibold text-brand-cream">
                  <span>{store.address}</span>
                  <span className="tabular-nums">
                    {formatCurrency(t.total)}
                  </span>
                </p>
                <p className="text-brand-cream/60">
                  Mostrador {formatCurrency(t.counter)} · Página{" "}
                  {formatCurrency(t.online)}
                </p>
                <p className="text-brand-cream/60">
                  Ayer, día completo: {formatCurrency(yesterday.total)}
                </p>
              </li>
            ))}
          </ul>
          <Link
            href="/admin/ventas"
            className="mt-3 inline-block text-sm font-semibold text-brand-yellow hover:underline"
          >
            Ver ventas →
          </Link>
        </Card>

        <Card title="Para reponer">
          {alerts.length === 0 ? (
            <p className="mt-2 text-sm text-brand-cream/60">
              Ningún producto está debajo de su mínimo.
            </p>
          ) : (
            <>
              <p className="mt-2 text-brand-cream">
                {alerts.length === 1
                  ? "1 producto está debajo de su mínimo."
                  : `${alerts.length} productos están debajo de su mínimo.`}
              </p>
              <Link
                href="/admin/encargos"
                className="mt-2 inline-block text-sm font-semibold text-brand-yellow hover:underline"
              >
                Hacer un encargo →
              </Link>
            </>
          )}
        </Card>

        <Card title="Horario de hoy">
          <ul className="mt-2 flex flex-col gap-2 text-sm">
            {byStore.map(({ store, status }) => (
              <li key={store.id} className="text-brand-cream">
                {store.address}
                <span
                  className={`block ${
                    status.open
                      ? "text-green-400 light:text-green-700"
                      : "text-brand-red"
                  }`}
                >
                  {status.text}
                </span>
              </li>
            ))}
          </ul>
          <Link
            href="/admin/horarios"
            className="mt-3 inline-block text-sm font-semibold text-brand-yellow hover:underline"
          >
            Cambiar el horario →
          </Link>
        </Card>

        {expiring.length > 0 && (
          <Card title="Vence pronto">
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {expiring.slice(0, 5).map((e) => (
                <li key={e.id} className="flex justify-between gap-3">
                  <span className="text-brand-cream">
                    {e.name}
                    <span className="block text-xs text-brand-cream/60">
                      {storeAddress(e.storeId)}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 font-semibold ${
                      e.day < today ? "text-brand-red" : "text-brand-yellow"
                    }`}
                  >
                    {e.day < today && "Venció "}
                    {formatShortDay(e.day)}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href="/admin/stock/vencimientos"
              className="mt-3 inline-block text-sm font-semibold text-brand-yellow hover:underline"
            >
              Ver todos ({expirations.length}) →
            </Link>
          </Card>
        )}

        {toNotify > 0 && (
          <Card title="Clientes para avisar">
            <p className="mt-2 text-sm text-brand-cream/80">
              {toNotify === 1
                ? "Volvió un producto que esperaba 1 cliente."
                : `Volvieron productos que esperaban ${countLabel(toNotify, "cliente")}.`}
            </p>
            <Link
              href="/admin/stock/avisos"
              className="mt-3 inline-block text-sm font-semibold text-brand-yellow hover:underline"
            >
              Avisarles →
            </Link>
          </Card>
        )}

        {withdrawals.length > 0 && (
          <Card title="Arrepentimientos">
            <p className="mt-2 text-sm text-brand-cream/80">
              {withdrawals.length === 1
                ? "1 cliente se arrepintió de una compra y espera tu respuesta."
                : `${withdrawals.length} clientes se arrepintieron de una compra y esperan tu respuesta.`}
            </p>
            <Link
              href="/admin/pedidos/arrepentimientos"
              className="mt-3 inline-block text-sm font-semibold text-brand-yellow hover:underline"
            >
              Responder →
            </Link>
          </Card>
        )}

        {refunds.length > 0 && (
          <Card title="Plata para devolver">
            <ul className="mt-2 flex flex-col gap-2 text-sm">
              {refunds.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/admin/pedidos/${o.id}`}
                    className="flex justify-between gap-3 text-brand-cream hover:underline"
                  >
                    <span>
                      {o.customerName} ·{" "}
                      {o.status === "cancelado" ? "cancelado" : "faltó algo"}
                    </span>
                    <span className="font-semibold tabular-nums text-brand-yellow">
                      {formatCurrency(refundDue(o))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card title="Copia de seguridad">
          <p className="mt-2 text-sm text-brand-cream/80">
            Bajala cada tanto y guardala. Tiene datos de clientes: no la
            compartas.
          </p>
          <div className="mt-3 flex flex-col items-start gap-2 text-sm font-semibold text-brand-yellow">
            <a href="/api/admin/backup" download className="hover:underline">
              Bajar todo →
            </a>
            <a
              href="/api/admin/backup?planilla=productos"
              download
              className="hover:underline"
            >
              Bajar la planilla de productos y stock →
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}
