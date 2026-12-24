"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Order } from "@/types";
import { cashSummary, formatCurrency, netTotal } from "@/lib/price";
import { paymentMethodLabel } from "@/lib/order-labels";

export default function AdminOrderItemsCard({ order }: { order: Order }) {
  const router = useRouter();
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canRefund =
    order.paymentMethod === "mercadopago" && order.paymentStatus === "paid";

  // Lo que faltó antes de cobrar ya se descontó: missingAmount.
  const toRefund =
    order.paymentStatus === "paid" && order.missingAmount === 0
      ? order.items
          .filter(
            (i) => order.preparation[i.productId] === "falta" && !i.refunded
          )
          .reduce((sum, i) => sum + i.lineTotal, 0)
      : 0;

  async function handleRefund(productId: string, name: string, amount: number) {
    if (
      !confirm(
        `¿Reintegrar ${formatCurrency(amount)} por "${name}" a través de Mercado Pago? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    setRefundingId(productId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? "No se pudo reintegrar el producto.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setRefundingId(null);
    }
  }

  return (
    <div className="rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5">
      <h2 className="font-display font-bold text-brand-cream">Detalle</h2>
      {order.preparedBy && (
        <p className="text-sm text-brand-cream/60">
          Lo arma {order.preparedBy}
        </p>
      )}

      {toRefund > 0 && (
        <p className="mt-2 rounded-lg border border-brand-red/40 bg-brand-red/10 px-3 py-2 text-sm font-semibold text-brand-cream">
          Ya estaba pago y faltó mercadería: hay que devolver{" "}
          {formatCurrency(toRefund)}.
        </p>
      )}

      {canRefund && !order.mpPaymentId && (
        <p className="mt-2 rounded-lg bg-yellow-500/10 px-3 py-2 text-xs text-yellow-300 light:text-yellow-700">
          Todavía no tenemos el ID de pago de Mercado Pago de este pedido, así
          que no se puede reintegrar automáticamente desde acá. Si falta stock,
          hacé el reintegro manualmente desde tu cuenta de Mercado Pago.
        </p>
      )}

      <ul className="mt-3 flex flex-col gap-3 text-sm">
        {order.items.map((item) => (
          <li
            key={item.productId}
            className="flex items-center justify-between gap-2"
          >
            <span
              className={
                item.refunded
                  ? "text-brand-cream/40 line-through"
                  : "text-brand-cream/80"
              }
            >
              {item.quantity}× {item.name}
              {item.pricingMode === "wholesale" && (
                <span className="ml-1 text-xs text-brand-yellow">
                  (mayorista)
                </span>
              )}
              {order.preparation[item.productId] === "listo" && (
                <span className="ml-1 text-xs text-green-400 light:text-green-700">
                  ✓ Puesto
                </span>
              )}
              {order.preparation[item.productId] === "reemplazado" && (
                <span className="ml-1 text-xs text-brand-yellow">
                  ✓ Reemplazado
                </span>
              )}
              {order.preparation[item.productId] === "falta" && (
                <span className="ml-1 rounded-full bg-brand-red px-2 py-0.5 text-xs font-semibold text-white">
                  Falta
                </span>
              )}
            </span>

            <span className="flex items-center gap-2">
              <span className="text-brand-cream/60">
                {formatCurrency(item.lineTotal)}
              </span>
              {item.refunded ? (
                <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-xs font-semibold text-green-400 light:text-green-700">
                  Reintegrado
                </span>
              ) : (
                canRefund &&
                order.mpPaymentId && (
                  <button
                    onClick={() =>
                      handleRefund(item.productId, item.name, item.lineTotal)
                    }
                    disabled={refundingId === item.productId}
                    className="rounded-full border border-brand-red/40 px-2 py-0.5 text-xs font-semibold text-brand-red hover:bg-brand-red/10 disabled:opacity-50"
                  >
                    {refundingId === item.productId
                      ? "Reintegrando..."
                      : "Sin stock: reintegrar"}
                  </button>
                )
              )}
            </span>
          </li>
        ))}
      </ul>

      {error && <p className="mt-2 text-sm text-brand-red">{error}</p>}

      <div className="mt-4 space-y-1 border-t border-brand-yellow/10 pt-3 text-sm">
        <div className="flex justify-between text-brand-cream/70">
          <span>Subtotal</span>
          <span>{formatCurrency(order.subtotal)}</span>
        </div>
        <div className="flex justify-between text-brand-cream/70">
          <span>Envío</span>
          <span>
            {order.deliveryFee === 0
              ? "Gratis"
              : formatCurrency(order.deliveryFee)}
          </span>
        </div>
        <div className="flex justify-between pt-2 font-display text-lg font-extrabold text-brand-yellow">
          <span>Total</span>
          <span>{formatCurrency(order.total)}</span>
        </div>
        {order.missingAmount > 0 && (
          <div className="flex justify-between text-brand-cream/80">
            <span>Faltó, no se cobra</span>
            <span>−{formatCurrency(order.missingAmount)}</span>
          </div>
        )}
        {order.missingAmount > 0 && order.refundedAmount === 0 && (
          <div className="flex justify-between font-semibold text-brand-cream">
            <span>A cobrar</span>
            <span>{formatCurrency(netTotal(order))}</span>
          </div>
        )}
        {order.refundedAmount > 0 && (
          <>
            <div className="flex justify-between text-green-400 light:text-green-700">
              <span>Reintegrado</span>
              <span>−{formatCurrency(order.refundedAmount)}</span>
            </div>
            <div className="flex justify-between font-semibold text-brand-cream">
              <span>Neto cobrado</span>
              <span>{formatCurrency(netTotal(order))}</span>
            </div>
          </>
        )}
        <p className="pt-2 text-xs text-brand-cream/50">
          Pago: {paymentMethodLabel[order.paymentMethod]}
        </p>
        {order.paymentMethod === "efectivo" && (
          <p className="font-semibold text-brand-cream">{cashSummary(order)}</p>
        )}
      </div>
    </div>
  );
}
