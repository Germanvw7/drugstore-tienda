"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime } from "@/lib/business-day";
import { formatCurrency, pricingNote } from "@/lib/price";
import { formatQty } from "@/lib/quantity";
import { notifyStockChanged } from "@/lib/stock-events";
import { Sale } from "@/types";

export default function SalesList({ sales }: { sales: Sale[] }) {
  const router = useRouter();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [voidingId, setVoidingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleVoid(id: string) {
    setVoidingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/sales/${id}/void`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("No se pudo anular la venta.");
      notifyStockChanged();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setVoidingId(null);
      setConfirmingId(null);
    }
  }

  if (sales.length === 0) {
    return (
      <p className="mt-6 text-brand-cream/60">No hay ventas en esta jornada.</p>
    );
  }

  return (
    <div className="mt-6">
      {error && (
        <p role="alert" className="mb-3 text-sm text-brand-red">
          {error}
        </p>
      )}
      <ul className="divide-y divide-brand-yellow/10 rounded-2xl border border-brand-yellow/15">
        {sales.map((sale) => (
          <li
            key={sale.id}
            className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center"
          >
            <span className="w-28 shrink-0 text-brand-cream/60">
              {formatDateTime(sale.createdAt)}
            </span>
            <span
              className={`flex-1 ${
                sale.voidedAt
                  ? "text-brand-cream/50 line-through"
                  : "text-brand-cream"
              }`}
            >
              {sale.items
                .map(
                  (i) =>
                    `${formatQty(i.quantity)}× ${i.name}${
                      pricingNote(i) ? ` (${pricingNote(i)})` : ""
                    }`
                )
                .join(", ")}
            </span>
            <span
              className={`font-semibold tabular-nums ${
                sale.voidedAt
                  ? "text-brand-cream/50 line-through"
                  : "text-brand-yellow"
              }`}
            >
              {formatCurrency(sale.total)}
            </span>
            <span className="sm:w-44 sm:text-right">
              {sale.voidedAt ? (
                <span className="font-semibold text-brand-red">Anulada</span>
              ) : confirmingId === sale.id ? (
                <span className="flex gap-3 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => handleVoid(sale.id)}
                    disabled={voidingId === sale.id}
                    className="font-bold text-brand-red hover:underline disabled:opacity-50"
                  >
                    {voidingId === sale.id ? "Anulando..." : "Sí, anular"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingId(null)}
                    className="text-brand-cream/70 hover:underline"
                  >
                    No
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingId(sale.id)}
                  className="text-brand-red hover:underline"
                >
                  Anular
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
