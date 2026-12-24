"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Order, OrderStatus } from "@/types";
import { notifyStockChanged } from "@/lib/stock-events";
import { orderStatusLabel, orderStatusOrder } from "@/lib/order-labels";

export default function OrderStatusPanel({ order }: { order: Order }) {
  const router = useRouter();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, paymentStatus }),
      });
      if (!res.ok) throw new Error("No se pudo actualizar el pedido.");
      setSaved(true);
      notifyStockChanged();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5">
      <h2 className="font-display font-bold text-brand-cream">
        Estado del pedido
      </h2>

      <div className="mt-4 flex flex-col gap-4">
        <div>
          <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
            Preparación
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus)}
            className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
          >
            {orderStatusOrder
              .filter(
                (s) => s !== "en_camino" || order.deliveryMethod === "envio"
              )
              .map((s) => (
                <option key={s} value={s}>
                  {orderStatusLabel[s]}
                </option>
              ))}
          </select>
          {status === "cancelado" && order.status !== "cancelado" && (
            <p className="mt-1 text-xs text-brand-cream/60">
              Al guardar, los productos de este pedido vuelven al stock.
            </p>
          )}
          {status !== "cancelado" && order.status === "cancelado" && (
            <p className="mt-1 text-xs text-brand-cream/60">
              Al guardar, los productos se descuentan otra vez del stock.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
            Pago
          </label>
          <select
            value={paymentStatus}
            onChange={(e) =>
              setPaymentStatus(e.target.value as Order["paymentStatus"])
            }
            className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
          >
            <option value="pending">Pendiente de pago</option>
            <option value="paid">Pagado</option>
            <option value="failed">Pago rechazado</option>
            <option value="refunded">Reintegrado</option>
          </select>
        </div>

        {error && <p className="text-sm text-brand-red">{error}</p>}
        {saved && !error && (
          <p className="text-sm text-green-400 light:text-green-700">
            Guardado.
          </p>
        )}

        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-full bg-brand-yellow px-5 py-2.5 font-display font-bold text-brand-ink disabled:opacity-60"
        >
          {saving ? "Guardando..." : "Guardar"}
        </button>
      </div>
    </div>
  );
}
