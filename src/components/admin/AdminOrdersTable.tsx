"use client";

import Link from "next/link";
import { Order } from "@/types";
import { formatCurrency } from "@/lib/price";
import {
  orderStatusLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  deliveryLabel,
  substitutionPolicyShortLabel,
} from "@/lib/order-labels";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const statusBadgeClass: Record<string, string> = {
  nuevo: "bg-blue-500/15 text-blue-400 light:text-blue-700",
  en_preparacion: "bg-yellow-500/15 text-yellow-400 light:text-yellow-700",
  listo: "bg-purple-500/15 text-purple-400 light:text-purple-700",
  entregado: "bg-green-500/15 text-green-400 light:text-green-700",
  cancelado: "bg-red-500/15 text-red-400 light:text-red-700",
};

const paymentBadgeClass: Record<string, string> = {
  pending: "bg-yellow-500/15 text-yellow-400 light:text-yellow-700",
  paid: "bg-green-500/15 text-green-400 light:text-green-700",
  failed: "bg-red-500/15 text-red-400 light:text-red-700",
  refunded: "bg-blue-500/15 text-blue-400 light:text-blue-700",
};

const substitutionIcon: Record<string, string> = {
  reemplazar: "🔄",
  consultar: "💬",
  no_reemplazar: "🚫",
};

export default function AdminOrdersTable({ orders }: { orders: Order[] }) {
  if (orders.length === 0) {
    return (
      <p className="mt-8 text-brand-cream/60">Todavía no hay pedidos.</p>
    );
  }

  return (
    <div className="mt-6 scrollbar-thin overflow-x-auto rounded-2xl border border-brand-yellow/15">
      <table className="w-full min-w-[980px] text-left text-sm">
        <thead className="bg-brand-black-soft text-brand-cream/60">
          <tr>
            <th className="px-4 py-3 font-semibold">Fecha</th>
            <th className="px-4 py-3 font-semibold">Cliente</th>
            <th className="px-4 py-3 font-semibold">Entrega</th>
            <th className="px-4 py-3 font-semibold">Pago</th>
            <th className="px-4 py-3 font-semibold">Total</th>
            <th className="px-4 py-3 font-semibold">Si falta stock</th>
            <th className="px-4 py-3 font-semibold">Estado</th>
            <th className="px-4 py-3 font-semibold"></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-t border-brand-yellow/10">
              <td className="px-4 py-3 text-brand-cream/70">
                {formatDate(order.createdAt)}
              </td>
              <td className="px-4 py-3">
                <p className="font-semibold text-brand-cream">
                  {order.customerName}
                </p>
                <p className="text-xs text-brand-cream/50">
                  {order.customerPhone}
                </p>
              </td>
              <td className="px-4 py-3 text-brand-cream/70">
                {deliveryLabel[order.deliveryMethod]}
              </td>
              <td className="px-4 py-3">
                <p className="text-brand-cream/70">
                  {paymentMethodLabel[order.paymentMethod]}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${paymentBadgeClass[order.paymentStatus]}`}
                >
                  {paymentStatusLabel[order.paymentStatus]}
                </span>
              </td>
              <td className="px-4 py-3 font-semibold text-brand-yellow">
                {formatCurrency(order.total)}
              </td>
              <td className="px-4 py-3 text-brand-cream/70">
                {substitutionIcon[order.substitutionPolicy]}{" "}
                {substitutionPolicyShortLabel[order.substitutionPolicy]}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass[order.status]}`}
                >
                  {orderStatusLabel[order.status]}
                </span>
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/admin/pedidos/${order.id}`}
                  className="text-brand-yellow hover:underline"
                >
                  Ver
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
