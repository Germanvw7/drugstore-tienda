"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PaymentNotice from "@/components/equipo/PaymentNotice";
import WhatsAppLink from "@/components/WhatsAppLink";
import { formatWanted } from "@/lib/business-day";
import { send } from "@/lib/send";
import { StaffOrder } from "@/types";

const primaryClass =
  "w-full rounded-full bg-brand-yellow py-3 font-display text-lg font-bold text-brand-ink disabled:opacity-40";
const linkClass =
  "flex-1 rounded-full border border-brand-yellow/40 py-2.5 text-center font-semibold text-brand-yellow";

/** Un envío: adónde va, qué se cobra y en qué está. */
export default function DeliveryCard({
  order,
  onTheWayLink,
}: {
  order: StaffOrder;
  onTheWayLink: string | null; // null si el teléfono no sirve para WhatsApp
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function move(status: StaffOrder["status"]) {
    setSaving(true);
    setError(null);
    try {
      await send(`/api/equipo/pedidos/${order.id}`, "PATCH", { status });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      // También si falló: puede que otra persona haya cambiado el pedido.
      router.refresh();
      setSaving(false);
    }
  }

  return (
    <li className="rounded-2xl border border-brand-yellow/20 bg-brand-black-soft p-4 text-sm">
      <Link
        href={`/equipo/pedidos/${order.id}`}
        className="text-brand-cream/70 underline"
      >
        {order.customerName} · #{order.id}
      </Link>
      <p className="mt-1 text-lg font-bold text-brand-cream">{order.address}</p>
      {order.wantedAt && (
        <p className="font-semibold text-brand-cream">
          🕒 Para {formatWanted(order.wantedAt)}
        </p>
      )}
      {order.notes && (
        <p className="mt-1 rounded-lg bg-brand-yellow/10 px-3 py-2 text-brand-cream">
          Nota del cliente: {order.notes}
        </p>
      )}
      <div className="mt-2">
        <PaymentNotice order={order} />
      </div>
      {order.hasAlcohol && (
        <p className="mt-2 rounded-lg bg-brand-red/15 px-3 py-2 font-semibold text-brand-cream">
          Lleva alcohol: pedí el DNI. Solo a mayores de 18 años.
        </p>
      )}
      {order.status === "en_camino" && order.deliveredBy && (
        <p className="mt-2 text-brand-cream/70">Lo lleva {order.deliveredBy}</p>
      )}
      <div className="mt-3 flex gap-2">
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address ?? "")}`}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          Ver en el mapa
        </a>
        <a
          href={`tel:${order.customerPhone.replace(/[^\d+]/g, "")}`}
          className={linkClass}
        >
          Llamar
        </a>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-brand-red">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-col gap-2">
        {order.status === "listo" ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => move("en_camino")}
            className={primaryClass}
          >
            Salgo a llevarlo
          </button>
        ) : (
          <>
            {onTheWayLink && (
              <WhatsAppLink href={onTheWayLink}>
                Avisarle por WhatsApp que va en camino
              </WhatsAppLink>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => move("entregado")}
              className={primaryClass}
            >
              Ya se entregó
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => move("listo")}
              className="py-2 font-semibold text-brand-cream/70"
            >
              No se pudo entregar: vuelve al local
            </button>
          </>
        )}
      </div>
    </li>
  );
}
