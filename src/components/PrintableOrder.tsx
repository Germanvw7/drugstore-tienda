import Link from "next/link";
import PrintButton from "@/components/PrintButton";
import { storeInfo } from "@/data/store-info";
import { storeAddress, StoreId } from "@/data/stores";
import { formatDateTime, formatWanted } from "@/lib/business-day";
import {
  deliveryLabel,
  paymentMethodLabel,
  substitutionPolicyLabel,
  substitutionPolicyShortLabel,
} from "@/lib/order-labels";
import { cashSummary, formatCurrency } from "@/lib/price";
import { formatQty } from "@/lib/quantity";
import { StaffOrder } from "@/types";

const itemNote: Record<string, string> = {
  falta: "no hay",
  reemplazado: "va uno similar",
};

/** El pedido en papel, para armarlo o ponerlo en la bolsa. */
export default function PrintableOrder({
  order,
  storeId,
  backHref,
}: {
  order: StaffOrder;
  storeId?: StoreId;
  backHref: string;
}) {
  return (
    <div className="mx-auto max-w-md px-4 py-6 print:max-w-none print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href={backHref} className="text-sm text-brand-cream/60">
          ← Volver al pedido
        </Link>
        <PrintButton />
      </div>
      <article className="rounded-lg border border-black/20 bg-white p-5 text-sm text-black print:rounded-none print:border-0 print:p-0">
        <p className="font-display text-lg font-bold">{storeInfo.name}</p>
        {storeId && <p>{storeAddress(storeId)}</p>}
        <h1 className="mt-3 text-base font-bold">Pedido #{order.id}</h1>
        <p>{formatDateTime(order.createdAt)}</p>

        <div className="mt-3 border-t border-dashed border-black pt-3">
          <p className="text-base font-bold">{order.customerName}</p>
          <p>{order.customerPhone}</p>
          <p className="mt-1 font-bold">
            {deliveryLabel[order.deliveryMethod]}
            {order.address && `: ${order.address}`}
          </p>
          {order.wantedAt && (
            <p className="mt-1 font-bold">
              Para {formatWanted(order.wantedAt)}
            </p>
          )}
          {order.notes && <p className="mt-1">Nota: {order.notes}</p>}
        </div>

        <ul className="mt-3 border-y border-dashed border-black py-2">
          {order.items.map((item) => (
            <li key={item.productId} className="flex items-start gap-2 py-1">
              <span
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 border border-black"
              />
              <span>
                <strong>{formatQty(item.quantity)} ×</strong> {item.name}
                {item.ifMissing !== order.substitutionPolicy && (
                  <span className="block text-xs">
                    Si falta: {substitutionPolicyShortLabel[item.ifMissing]}
                  </span>
                )}
                {item.mark && itemNote[item.mark] && (
                  <strong> ({itemNote[item.mark]})</strong>
                )}
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-3 text-lg font-bold">
          {order.paymentStatus === "paid"
            ? "Ya está pago"
            : `Total: ${formatCurrency(order.total)}`}
        </p>
        {order.paymentStatus !== "paid" && (
          <p>
            {paymentMethodLabel[order.paymentMethod]}
            {order.paymentMethod === "efectivo" && ` · ${cashSummary(order)}`}
          </p>
        )}
        <p className="mt-1">
          Si falta algo: {substitutionPolicyLabel[order.substitutionPolicy]}
        </p>
        {order.hasAlcohol && (
          <p className="mt-1 font-bold">
            Lleva alcohol: pedir el DNI al entregar.
          </p>
        )}
        <p className="mt-3 text-xs">No válido como factura.</p>
      </article>
    </div>
  );
}
