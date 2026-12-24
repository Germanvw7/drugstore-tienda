"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import WhatsAppLink from "@/components/WhatsAppLink";
import { substitutionPolicyLabel } from "@/lib/order-labels";
import { formatQty } from "@/lib/quantity";
import { send } from "@/lib/send";
import { PreparationMark, StaffOrder } from "@/types";

const primaryClass =
  "w-full rounded-full bg-brand-yellow py-3.5 font-display text-lg font-bold text-brand-ink disabled:opacity-40";

/** Lista para ir tildando mientras se arma el pedido. */
export default function OrderChecklist({
  order,
  readyLink,
  missingLink,
}: {
  order: StaffOrder;
  readyLink: string | null; // null si el teléfono no sirve para WhatsApp
  missingLink: string | null;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closed = order.status === "entregado" || order.status === "cancelado";
  const editable =
    order.status === "nuevo" || order.status === "en_preparacion";
  const pending = order.items.filter((i) => !i.mark).length;
  const missing = order.items.filter((i) => i.mark === "falta");

  async function save(body: {
    productId?: string;
    mark?: PreparationMark | null;
    status?: StaffOrder["status"];
  }) {
    setSaving(true);
    setError(null);
    try {
      await send(`/api/equipo/pedidos/${order.id}`, "PATCH", body);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      // También si falló: puede que otra persona haya cambiado el pedido.
      router.refresh();
      setSaving(false);
    }
  }

  return (
    <>
      <h2 className="mt-6 font-display text-lg font-bold text-brand-yellow">
        Qué lleva
      </h2>
      <ul className="mt-2 divide-y divide-brand-yellow/10 rounded-2xl border border-brand-yellow/20 bg-brand-black-soft">
        {order.items.map((item) => {
          const mark = (value: PreparationMark) =>
            save({
              productId: item.productId,
              mark: item.mark === value ? null : value,
            });
          const done = item.mark === "listo" || item.mark === "reemplazado";
          return (
            <li key={item.productId} className="flex items-center gap-2 p-2">
              <button
                type="button"
                aria-pressed={done}
                disabled={!editable || saving}
                onClick={() =>
                  done
                    ? save({ productId: item.productId, mark: null })
                    : mark("listo")
                }
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 text-lg font-bold ${
                    done
                      ? "border-green-600 bg-green-600 text-white"
                      : "border-brand-cream/30"
                  }`}
                >
                  {done && "✓"}
                </span>
                <span
                  className={
                    item.mark === "falta"
                      ? "text-brand-cream/50 line-through"
                      : "text-brand-cream"
                  }
                >
                  <strong className="text-lg">
                    {formatQty(item.quantity)} ×
                  </strong>{" "}
                  {item.name}
                  {item.mark === "reemplazado" && (
                    <span className="block text-sm text-brand-yellow">
                      Va uno similar, al mismo precio
                    </span>
                  )}
                </span>
              </button>
              <button
                type="button"
                aria-pressed={item.mark === "falta"}
                aria-label={`Falta ${item.name}`}
                disabled={!editable || saving}
                onClick={() => mark("falta")}
                className={`shrink-0 rounded-full border px-3 py-2 text-sm font-semibold ${
                  item.mark === "falta"
                    ? "border-brand-red bg-brand-red text-white"
                    : "border-brand-cream/20 text-brand-cream/70"
                }`}
              >
                Falta
              </button>
            </li>
          );
        })}
      </ul>

      {missing.length > 0 && !closed && (
        <div className="mt-3 rounded-xl border border-brand-red/40 bg-brand-red/10 p-3 text-sm text-brand-cream">
          <p>
            Para lo que falta, el cliente pidió:{" "}
            <strong>{substitutionPolicyLabel[order.substitutionPolicy]}</strong>
          </p>
          {editable &&
            order.substitutionPolicy === "consultar" &&
            missingLink && (
              <div className="mt-3">
                <WhatsAppLink href={missingLink}>
                  Preguntarle por WhatsApp
                </WhatsAppLink>
              </div>
            )}
          {editable && order.substitutionPolicy !== "no_reemplazar" && (
            <ul className="mt-3 flex flex-col gap-2">
              {missing.map((item) => (
                <li key={item.productId}>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      save({ productId: item.productId, mark: "reemplazado" })
                    }
                    className="w-full rounded-lg border border-brand-yellow/40 px-3 py-2 text-left font-semibold text-brand-yellow"
                  >
                    {order.substitutionPolicy === "consultar"
                      ? "El cliente aceptó un reemplazo de"
                      : "Puse uno similar a"}{" "}
                    {item.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3">
            {order.toRefund
              ? "El pedido ya está pago: avisale al dueño para que devuelva lo que falta."
              : "Lo que falta ya se descontó del total."}
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-col gap-3">
        {editable && (
          <>
            <button
              type="button"
              disabled={saving || pending > 0}
              onClick={() => save({ status: "listo" })}
              className={primaryClass}
            >
              Pedido listo
            </button>
            {pending > 0 && (
              <p className="text-center text-sm text-brand-cream/60">
                {pending === 1
                  ? "Falta marcar 1 producto."
                  : `Falta marcar ${pending} productos.`}
              </p>
            )}
          </>
        )}
        {order.status === "listo" && order.deliveryMethod === "envio" && (
          <Link
            href="/equipo/reparto"
            className={`block text-center ${primaryClass}`}
          >
            Ir a Reparto para llevarlo
          </Link>
        )}
        {order.status === "en_camino" && (
          <p className="text-center font-semibold text-brand-yellow">
            Está en camino
            {order.deliveredBy && `: lo lleva ${order.deliveredBy}`}.{" "}
            <Link href="/equipo/reparto" className="underline">
              Ver en Reparto
            </Link>
          </p>
        )}
        {order.status === "listo" && (
          <>
            {readyLink && (
              <WhatsAppLink href={readyLink}>
                Avisarle por WhatsApp que está listo
              </WhatsAppLink>
            )}
            {order.deliveryMethod === "retiro" && (
              <button
                type="button"
                disabled={saving}
                onClick={() => save({ status: "entregado" })}
                className={primaryClass}
              >
                Ya se entregó
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => save({ status: "en_preparacion" })}
              className="py-2 text-sm font-semibold text-brand-cream/70"
            >
              Volver a armarlo
            </button>
          </>
        )}
        {order.status === "entregado" && (
          <p className="text-center font-semibold text-green-400 light:text-green-700">
            Pedido entregado.
          </p>
        )}
        {order.status === "cancelado" && (
          <p className="text-center font-semibold text-brand-red">
            Este pedido se canceló: no lo armes.
          </p>
        )}
      </div>
    </>
  );
}
