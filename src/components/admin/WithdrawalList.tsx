"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import WhatsAppLink from "@/components/WhatsAppLink";
import { formatDateTime } from "@/lib/business-day";
import { send } from "@/lib/send";
import { whatsappLink, withdrawalMessage } from "@/lib/whatsapp";
import { Withdrawal } from "@/types";

export default function WithdrawalList({
  withdrawals,
}: {
  withdrawals: Withdrawal[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function setDone(code: string, done: boolean) {
    setError(null);
    try {
      await send(`/api/admin/withdrawals/${code}`, "PATCH", { done });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    }
  }

  if (withdrawals.length === 0) {
    return (
      <p className="mt-8 text-brand-cream/60">Por ahora no hay ninguno.</p>
    );
  }
  return (
    <>
      {error && (
        <p role="alert" className="mt-4 text-sm text-brand-red">
          {error}
        </p>
      )}
      <ul className="mt-6 flex flex-col gap-4">
        {withdrawals.map((w) => {
          const link = whatsappLink(w.phone, withdrawalMessage(w));
          return (
            <li
              key={w.code}
              className={`rounded-2xl border p-4 text-sm ${
                w.doneAt ? "border-brand-cream/15" : "border-brand-red/50"
              }`}
            >
              <h2 className="font-display text-lg font-bold text-brand-cream">
                {w.name}
              </h2>
              <p className="text-brand-cream/70">
                {formatDateTime(w.createdAt)} · Código {w.code} · {w.phone}
              </p>
              {w.known ? (
                <Link
                  href={`/admin/pedidos/${w.orderId}`}
                  className="font-semibold text-brand-yellow hover:underline"
                >
                  Pedido #{w.orderId} →
                </Link>
              ) : (
                <p className="text-brand-red">
                  Escribió el pedido “{w.orderId}”, que no existe.
                </p>
              )}
              {w.note && (
                <p className="mt-2 break-words text-brand-cream">{w.note}</p>
              )}
              <div className="mt-3 flex flex-col gap-2">
                {!w.doneAt && link && (
                  <WhatsAppLink href={link}>
                    Responderle por WhatsApp
                  </WhatsAppLink>
                )}
                <button
                  type="button"
                  onClick={() => setDone(w.code, !w.doneAt)}
                  className="py-2 font-semibold text-brand-yellow"
                >
                  {w.doneAt ? "Resuelto. Volver a abrirlo" : "Ya está resuelto"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
