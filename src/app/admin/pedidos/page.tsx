import Link from "next/link";
import AdminOrdersTable from "@/components/admin/AdminOrdersTable";
import { isStoreId, stores } from "@/data/stores";
import { businessDayRange, isValidDay } from "@/lib/business-day";
import { orderStatusLabel, orderStatusOrder } from "@/lib/order-labels";
import { searchOrders } from "@/lib/orders";
import { countLabel } from "@/lib/quantity";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 30;
const fieldClass =
  "w-full rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none";

type Params = {
  buscar?: string;
  local?: string;
  estado?: string;
  dia?: string;
  pagina?: string;
};

export default async function AdminPedidosPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;
  const text = typeof params.buscar === "string" ? params.buscar : "";
  const storeId = isStoreId(params.local) ? params.local : undefined;
  const status = orderStatusOrder.find((s) => s === params.estado);
  const day = isValidDay(params.dia) ? params.dia : undefined;
  const page = Math.max(1, Math.floor(Number(params.pagina)) || 1);
  const filtered = Boolean(text.trim() || storeId || status || day);

  const { orders, count } = await searchOrders(
    { text, storeId, status, range: day ? businessDayRange(day) : undefined },
    page,
    PAGE_SIZE
  );

  function pageHref(target: number): string {
    const query = new URLSearchParams();
    if (text) query.set("buscar", text);
    if (storeId) query.set("local", storeId);
    if (status) query.set("estado", status);
    if (day) query.set("dia", day);
    query.set("pagina", String(target));
    return `/admin/pedidos?${query}`;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Pedidos
      </h1>
      <Link
        href="/admin/pedidos/arrepentimientos"
        className="text-sm font-semibold text-brand-yellow hover:underline"
      >
        Arrepentimientos →
      </Link>

      <form
        // Al cambiar los filtros desde un enlace, los campos se actualizan.
        key={JSON.stringify([text, storeId, status, day])}
        role="search"
        className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_auto]"
      >
        <input
          type="search"
          name="buscar"
          defaultValue={text}
          placeholder="Nombre, teléfono o número"
          aria-label="Buscar pedidos"
          className={`${fieldClass} max-md:col-span-2`}
        />
        <select
          name="local"
          defaultValue={storeId ?? ""}
          aria-label="Local"
          className={`${fieldClass} max-md:col-span-2`}
        >
          <option value="">Los dos locales</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.address}
            </option>
          ))}
        </select>
        <select
          name="estado"
          defaultValue={status ?? ""}
          aria-label="Estado"
          className={fieldClass}
        >
          <option value="">Todos</option>
          {orderStatusOrder.map((s) => (
            <option key={s} value={s}>
              {orderStatusLabel[s]}
            </option>
          ))}
        </select>
        <input
          type="date"
          name="dia"
          defaultValue={day}
          aria-label="Día"
          className={`${fieldClass} [color-scheme:dark] light:[color-scheme:light]`}
        />
        <button
          type="submit"
          className="rounded-full bg-brand-yellow px-6 py-2 font-display font-bold text-brand-ink max-md:col-span-2"
        >
          Buscar
        </button>
      </form>

      <p className="mt-4 text-brand-cream/60">
        {countLabel(count, "pedido")}
        {filtered && (
          <>
            {" · "}
            <Link
              href="/admin/pedidos"
              className="text-brand-yellow hover:underline"
            >
              Ver todos
            </Link>
          </>
        )}
      </p>

      {orders.length === 0 ? (
        <p className="mt-8 text-brand-cream/60">
          {filtered || page > 1
            ? "No hay pedidos con esa búsqueda."
            : "Todavía no hay pedidos."}
        </p>
      ) : (
        <AdminOrdersTable orders={orders} />
      )}

      {(page > 1 || page * PAGE_SIZE < count) && (
        <nav
          aria-label="Páginas"
          className="mt-4 flex justify-between text-sm font-semibold text-brand-yellow"
        >
          {page > 1 ? (
            <Link href={pageHref(page - 1)}>← Más nuevos</Link>
          ) : (
            <span />
          )}
          {page * PAGE_SIZE < count && (
            <Link href={pageHref(page + 1)}>Más viejos →</Link>
          )}
        </nav>
      )}
    </div>
  );
}
