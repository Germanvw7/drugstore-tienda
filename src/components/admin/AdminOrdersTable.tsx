"use client";

import Link from "next/link";
import { Order } from "@/types";
import { storeAddress } from "@/data/stores";
import { formatDateTime, formatWanted } from "@/lib/business-day";
import { formatCurrency, netTotal } from "@/lib/price";
import {
  orderStatusLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  deliveryLabel,
  substitutionPolicyShortLabel,
} from "@/lib/order-labels";

const statusBadgeClass: Record<string, string> = {
  nuevo: "bg-blue-500/15 text-blue-400 light:text-blue-700",
  en_preparacion: "bg-yellow-500/15 text-yellow-400 light:text-yellow-700",
  listo: "bg-purple-500/15 text-purple-400 light:text-purple-700",
  en_camino: "bg-orange-500/15 text-orange-400 light:text-orange-700",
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
  return (
    <div className="mt-6 scrollbar-thin overflow-x-auto rounded-2xl border border-brand-yellow/15">
      <table className="w-full max-md:block md:min-w-[1100px] text-left text-sm">
        <thead className="max-md:hidden bg-brand-black-soft text-brand-cream/60">
          <tr>
            <th className="px-4 py-3 font-semibold">Fecha</th>
            <th className="px-4 py-3 font-semibold">Cliente</th>
            <th className="px-4 py-3 font-semibold">Local</th>
            <th className="px-4 py-3 font-semibold">Entrega</th>
            <th className="px-4 py-3 font-semibold">Pago</th>
            <th className="px-4 py-3 font-semibold">Total</th>
            <th className="px-4 py-3 font-semibold">Si falta stock</th>
            <th className="px-4 py-3 font-semibold">Estado</th>
            <th className="px-4 py-3 font-semibold"></th>
          </tr>
        </thead>
        <tbody className="max-md:block">
          {orders.map((order) => (
            <tr
              key={order.id}
              className="border-t border-brand-yellow/10 max-md:flex max-md:flex-wrap max-md:items-center max-md:py-3"
            >
              <td className="px-4 py-3 max-md:py-1 text-brand-cream/70">
                {formatDateTime(order.createdAt)}
              </td>
              <td className="px-4 py-3 max-md:py-1">
                <p className="font-semibold text-brand-cream">
                  {order.customerName}
                </p>
                <p className="text-xs text-brand-cream/50">
                  {order.customerPhone}
                </p>
              </td>
              <td className="px-4 py-3 max-md:py-1 text-brand-cream/70">
                {order.storeId ? storeAddress(order.storeId) : "—"}
              </td>
              <td className="px-4 py-3 max-md:py-1 text-brand-cream/70">
                {deliveryLabel[order.deliveryMethod]}
                {order.wantedAt && (
                  <span className="block font-semibold text-brand-yellow">
                    Para {formatWanted(order.wantedAt)}
                  </span>
                )}
              </td>
              <td className="px-4 py-3 max-md:py-1">
                <p className="text-brand-cream/70">
                  {paymentMethodLabel[order.paymentMethod]}
                </p>
                <span
                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${paymentBadgeClass[order.paymentStatus]}`}
                >
                  {paymentStatusLabel[order.paymentStatus]}
                </span>
              </td>
              <td className="px-4 py-3 max-md:py-1 font-semibold text-brand-yellow">
                {formatCurrency(netTotal(order))}
              </td>
              <td className="px-4 py-3 max-md:py-1 text-brand-cream/70">
                {substitutionIcon[order.substitutionPolicy]}{" "}
                {substitutionPolicyShortLabel[order.substitutionPolicy]}
              </td>
              <td className="px-4 py-3 max-md:py-1">
                <span
                  className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass[order.status]}`}
                >
                  {orderStatusLabel[order.status]}
                </span>
              </td>
              <td className="px-4 py-3 max-md:py-1">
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
