import Link from "next/link";
import { notFound } from "next/navigation";
import { isStoreId, storeAddress, stores } from "@/data/stores";
import { currentAdminStore } from "@/lib/admin-store";
import { listStoreProducts } from "@/lib/products";
import { stockLabel } from "@/lib/quantity";
import { listMovements } from "@/lib/stock";
import { formatDateTime } from "@/lib/business-day";
import { StockMovementType } from "@/types";

export const dynamic = "force-dynamic";

const movementLabel: Record<StockMovementType, string> = {
  ingreso: "Ingreso de mercadería",
  baja: "Baja",
  pase: "Pase entre locales",
  conteo: "Conteo",
  venta: "Venta de mostrador",
  venta_anulada: "Venta anulada",
  pedido: "Pedido online",
  pedido_cancelado: "Pedido cancelado",
  encargo: "Encargo recibido",
};

export default async function StockHistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ local?: string }>;
}) {
  const { id } = await params;
  const { local } = await searchParams;
  const storeId = isStoreId(local) ? local : await currentAdminStore();
  const product = (await listStoreProducts(storeId)).find((p) => p.id === id);
  if (!product) notFound();
  const movements = await listMovements(id, storeId);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href={`/admin/stock?rubro=${product.category}`}
        className="text-sm text-brand-cream/60 hover:text-brand-cream"
      >
        ← Volver a{" "}
        {product.section === "descartables"
          ? "descartables"
          : "control de stock"}
      </Link>
      <h1 className="mt-2 font-display text-2xl font-extrabold text-brand-cream">
        {product.name}
      </h1>
      <p className="mt-1 text-brand-cream/70">
        📍 {storeAddress(storeId)}
        {" · "}
        {product.stock === null
          ? "sin contar"
          : `hay ${stockLabel(product.stock, product)}`}
        {" · "}
        {product.minStock === null
          ? "sin mínimo"
          : `mínimo ${stockLabel(product.minStock, product)}`}
      </p>

      <nav className="mt-3 flex flex-wrap gap-4 text-sm" aria-label="Local">
        {stores
          .filter((s) => s.id !== storeId)
          .map((s) => (
            <Link
              key={s.id}
              href={`/admin/stock/${id}?local=${s.id}`}
              className="text-brand-yellow hover:underline"
            >
              Ver historial en {s.address}
            </Link>
          ))}
      </nav>

      {movements.length === 0 ? (
        <p className="mt-8 text-brand-cream/60">
          Todavía no hay movimientos. El historial empieza con el primer conteo.
        </p>
      ) : (
        <div className="scrollbar-thin mt-6 overflow-x-auto rounded-2xl border border-brand-yellow/15">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-black-soft text-brand-cream/60">
              <tr>
                <th className="px-2.5 py-3 sm:px-4 font-semibold">Fecha</th>
                <th className="px-2.5 py-3 sm:px-4 font-semibold">
                  Movimiento
                </th>
                <th className="px-2.5 py-3 sm:px-4 text-right font-semibold">
                  Cambio
                </th>
                <th className="px-2.5 py-3 sm:px-4 text-right font-semibold">
                  Quedaron
                </th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-t border-brand-yellow/10">
                  <td className="px-2.5 py-3 sm:px-4 text-brand-cream/70">
                    {formatDateTime(m.createdAt)}
                  </td>
                  <td className="px-2.5 py-3 sm:px-4 text-brand-cream">
                    {movementLabel[m.type]}
                    {(m.type === "pedido" || m.type === "pedido_cancelado") &&
                      m.refId && (
                        <>
                          {" "}
                          <Link
                            href={`/admin/pedidos/${m.refId}`}
                            className="text-brand-yellow hover:underline"
                          >
                            #{m.refId}
                          </Link>
                        </>
                      )}
                    {m.staffName && (
                      <p className="text-xs text-brand-cream/60">
                        {m.type === "ingreso" ? "Lo cargó" : "Por"}{" "}
                        {m.staffName}
                      </p>
                    )}
                    {m.note && (
                      <p className="text-xs text-brand-cream/60">{m.note}</p>
                    )}
                  </td>
                  <td
                    className={`px-2.5 py-3 sm:px-4 text-right font-semibold tabular-nums ${
                      m.delta < 0
                        ? "text-brand-red"
                        : "text-green-400 light:text-green-700"
                    }`}
                  >
                    {m.delta > 0 ? "+" : ""}
                    {stockLabel(m.delta, product)}
                  </td>
                  <td className="px-2.5 py-3 sm:px-4 text-right tabular-nums text-brand-cream">
                    {stockLabel(m.stockAfter, product)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
