"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDateTime } from "@/lib/business-day";
import AmountFields, {
  AmountDraft,
  amountUnits,
  amountUnitsPerBox,
  draftOf,
} from "@/components/AmountFields";
import { formatQty, orderedLabel } from "@/lib/quantity";
import { notifyStockChanged } from "@/lib/stock-events";
import { purchaseMessage, whatsappLink } from "@/lib/whatsapp";
import WhatsAppLink from "@/components/WhatsAppLink";
import { Purchase, StockSection, Supplier } from "@/types";

/** `others`: cuántos productos trae de otras partes del stock. */
type ShownPurchase = Purchase & { others?: number };

function PendingPurchase({
  purchase,
  phone,
  only,
  onReceived,
}: {
  purchase: ShownPurchase;
  phone?: string; // del proveedor
  only?: StockSection;
  onReceived: (uncounted: string[]) => void;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "receiving" | "cancelling">("idle");
  const [received, setReceived] = useState<
    Record<string, { amount: AmountDraft; expiresOn: string }>
  >(() =>
    Object.fromEntries(
      purchase.items.map((i) => [
        i.productId,
        { amount: draftOf(i.quantity, i.unitsPerBox), expiresOn: "" },
      ])
    )
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function edit(
    productId: string,
    change: { amount?: AmountDraft; expiresOn?: string }
  ) {
    setReceived((r) => ({ ...r, [productId]: { ...r[productId], ...change } }));
  }

  async function send(body: object) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/purchases/${purchase.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "No se pudo guardar.");
      onReceived(data.uncounted ?? []);
      notifyStockChanged();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setSaving(false);
    }
  }

  const whatsapp = phone && whatsappLink(phone, purchaseMessage(purchase));

  return (
    <li className="rounded-2xl border border-brand-yellow/30 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-bold text-brand-cream">
          {purchase.supplier}
        </h3>
        <span className="text-sm text-brand-cream/60">
          Encargado el {formatDateTime(purchase.createdAt)}
        </span>
      </div>
      {purchase.note && (
        <p className="mt-1 text-sm text-brand-cream/70">{purchase.note}</p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send({
            action: "recibir",
            received: purchase.items.map((i) => {
              const { amount, expiresOn } = received[i.productId];
              return {
                productId: i.productId,
                quantity: amountUnits(amount),
                unitsPerBox: amountUnitsPerBox(amount),
                expiresOn,
              };
            }),
          });
        }}
      >
        <ul className="mt-3 divide-y divide-brand-yellow/10 text-sm">
          {purchase.items.map((i) => (
            <li key={i.productId} className="py-3">
              <p className="font-semibold text-brand-cream">
                {orderedLabel(i)} {i.name}
              </p>
              {mode === "receiving" && (
                <div className="mt-3 grid gap-3 sm:flex sm:items-end">
                  <AmountFields
                    value={received[i.productId].amount}
                    onChange={(amount) => edit(i.productId, { amount })}
                    quantityLabel="¿Cuántos llegaron?"
                    productName={i.name}
                    allowZero
                  />
                  <label>
                    <span className="mb-1 block text-sm font-semibold text-brand-cream/80">
                      Vence (opcional)
                    </span>
                    <input
                      type="date"
                      aria-label={`Vencimiento de ${i.name}`}
                      value={received[i.productId].expiresOn}
                      onChange={(e) =>
                        edit(i.productId, { expiresOn: e.target.value })
                      }
                      className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream scheme-dark light:scheme-light focus:border-brand-yellow focus:outline-none"
                    />
                  </label>
                </div>
              )}
            </li>
          ))}
        </ul>

        {error && (
          <p role="alert" className="mt-2 text-sm text-brand-red">
            {error}
          </p>
        )}
        {purchase.others ? (
          // Se recibe entero: si no, lo demás quedaría sin sumar.
          <p className="mt-3 text-sm text-brand-cream/70">
            Este encargo trae también otros productos.{" "}
            <Link
              href="/admin/encargos"
              className="font-semibold text-brand-yellow hover:underline"
            >
              Verlo completo para recibirlo →
            </Link>
          </p>
        ) : null}
        {mode === "idle" && !purchase.others && (
          <div className="mt-3 text-sm">
            {whatsapp ? (
              <WhatsAppLink href={whatsapp}>
                Mandar el encargo por WhatsApp
              </WhatsAppLink>
            ) : (
              <Link
                href={
                  only
                    ? "/admin/descartables/proveedores"
                    : "/admin/encargos/proveedores"
                }
                className="font-semibold text-brand-yellow hover:underline"
              >
                Cargar su teléfono para mandarlo por WhatsApp →
              </Link>
            )}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-4">
          {mode === "idle" && !purchase.others && (
            <>
              <button
                key="receive"
                type="button"
                onClick={() => setMode("receiving")}
                className="rounded-full bg-brand-yellow px-5 py-2 font-display font-bold text-brand-ink"
              >
                Llegó
              </button>
              <button
                type="button"
                onClick={() => setMode("cancelling")}
                className="text-sm text-brand-red hover:underline"
              >
                Cancelar encargo
              </button>
            </>
          )}
          {mode === "receiving" && (
            <>
              <button
                key="confirm"
                type="submit"
                disabled={saving}
                className="rounded-full bg-brand-yellow px-5 py-2 font-display font-bold text-brand-ink disabled:opacity-60"
              >
                {saving ? "Guardando..." : "Sumar al stock"}
              </button>
              <button
                type="button"
                onClick={() => setMode("idle")}
                className="text-sm text-brand-cream/70 hover:underline"
              >
                Volver
              </button>
            </>
          )}
          {mode === "cancelling" && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => send({ action: "cancelar" })}
                className="text-sm font-bold text-brand-red hover:underline disabled:opacity-60"
              >
                Sí, cancelar el encargo
              </button>
              <button
                type="button"
                onClick={() => setMode("idle")}
                className="text-sm text-brand-cream/70 hover:underline"
              >
                No
              </button>
            </>
          )}
        </div>
      </form>
    </li>
  );
}

export default function PurchaseList({
  purchases,
  suppliers,
  only,
}: {
  purchases: ShownPurchase[];
  suppliers: Supplier[];
  only?: StockSection;
}) {
  const [uncounted, setUncounted] = useState<string[]>([]);
  const pending = purchases.filter((p) => p.status === "pendiente");
  const closed = purchases.filter((p) => p.status !== "pendiente");

  return (
    <>
      {uncounted.length > 0 && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-brand-red/40 bg-brand-red/10 px-4 py-3 text-sm text-brand-cream"
        >
          El encargo quedó recibido, pero estos productos están sin contar y no
          se sumaron: {uncounted.join(", ")}. Contalos en Stock.
        </p>
      )}

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-brand-cream">
          Por llegar
        </h2>
        {pending.length === 0 ? (
          <p className="mt-3 text-brand-cream/60">
            No hay encargos pendientes.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2 md:items-start">
            {pending.map((p) => (
              <PendingPurchase
                key={p.id}
                purchase={p}
                only={only}
                phone={
                  suppliers.find(
                    (s) => s.name.toLowerCase() === p.supplier.toLowerCase()
                  )?.phone
                }
                onReceived={setUncounted}
              />
            ))}
          </ul>
        )}
      </section>

      {closed.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold text-brand-cream">
            Anteriores
          </h2>
          <ul className="mt-4 divide-y divide-brand-yellow/10 rounded-2xl border border-brand-yellow/15 text-sm">
            {closed.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:gap-4"
              >
                <span className="w-28 shrink-0 text-brand-cream/60">
                  {formatDateTime(p.closedAt ?? p.createdAt)}
                </span>
                <span className="w-40 shrink-0 font-semibold text-brand-cream">
                  {p.supplier}
                </span>
                <span className="flex-1 text-brand-cream/80">
                  {p.items
                    .map((i) =>
                      p.status === "recibido" && i.received !== i.quantity
                        ? `${i.name}: ${formatQty(i.received ?? 0)} de ${formatQty(i.quantity)}`
                        : `${orderedLabel(i)} ${i.name}`
                    )
                    .join(", ")}
                </span>
                <span
                  className={
                    p.status === "recibido"
                      ? "font-semibold text-green-400 light:text-green-700"
                      : "font-semibold text-brand-red"
                  }
                >
                  {p.status === "recibido" ? "Recibido" : "Cancelado"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
