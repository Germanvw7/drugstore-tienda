"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { nanoid } from "nanoid";
import AmountFields, {
  amountBody,
  amountUnits,
  amountUnitsPerBox,
  draftOf,
  emptyAmount,
} from "@/components/AmountFields";
import { StoreId } from "@/data/stores";
import { lowStockMessage, roundQty, stockLabel } from "@/lib/quantity";
import { notifyStockChanged } from "@/lib/stock-events";
import { WRITE_OFF_REASONS } from "@/lib/write-off";
import { StoreProduct } from "@/types";

export type StockAction = "conteo" | "ingreso" | "baja" | "pase" | "minimo";

const inputClass =
  "w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none";
const labelClass = "mb-1 block text-sm font-semibold text-brand-cream/80";

export default function StockActionForm({
  product,
  storeId,
  otherStore,
  otherStock,
  action,
  onDone,
}: {
  product: StoreProduct;
  storeId: StoreId;
  otherStore: { id: StoreId; address: string };
  otherStock: number | null; // null = sin contar
  action: StockAction;
  onDone: () => void;
}) {
  const router = useRouter();
  const incoming = action === "ingreso" || action === "pase";
  const [amount, setAmount] = useState(() =>
    action === "minimo" && product.minStock !== null
      ? draftOf(
          product.minStock,
          product.countByBox ? product.unitsPerBox : undefined
        )
      : emptyAmount(product.unitsPerBox, incoming || product.countByBox)
  );
  const [text, setText] = useState(
    action === "minimo" ? (product.alertName ?? "") : ""
  );
  const [expiresOn, setExpiresOn] = useState("");
  const [reason, setReason] = useState(WRITE_OFF_REASONS[0]);
  // Si se reintenta por un corte, el pase no se hace dos veces.
  const [refId] = useState(() => nanoid(12));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targetUncounted = action === "pase" && otherStock === null;
  const value = amountUnits(amount);
  // Como se está escribiendo, que puede no ser como se venía contando.
  const unitsPerBox = amountUnitsPerBox(amount);
  const counting = { countByBox: Boolean(unitsPerBox), unitsPerBox };
  const label = (quantity: number) => stockLabel(quantity, counting);

  let preview: string | null = null;
  if (targetUncounted) {
    preview = `En ${otherStore.address} este producto está sin contar. Contalo primero ahí.`;
  } else if (action === "minimo") {
    preview =
      value === null
        ? "Sin mínimo no hay alertas para este producto."
        : `El aviso va a decir: “${lowStockMessage(value, {
            // El aviso usa la forma de contar del producto.
            ...product,
            alertName: text.trim(),
          })}”`;
  } else if (value !== null && product.stock !== null) {
    if (action === "ingreso") {
      preview = `Van a quedar ${label(roundQty(product.stock + value))}.`;
    } else if (action === "baja" || action === "pase") {
      preview =
        value > product.stock
          ? `El sistema marca ${label(product.stock)}.`
          : action === "pase"
            ? `Acá van a quedar ${label(roundQty(product.stock - value))} y en ${otherStore.address}, ${label(roundQty((otherStock ?? 0) + value))}.`
            : `Van a quedar ${label(roundQty(product.stock - value))}.`;
    } else {
      const diff = roundQty(value - product.stock);
      preview =
        diff === 0
          ? "Coincide con lo que marca el sistema."
          : `El sistema marca ${label(product.stock)}: ${
              diff > 0 ? "sobran" : "faltan"
            } ${label(Math.abs(diff))}.`;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/stock/${product.id}`, {
        method: action === "minimo" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "minimo"
            ? { storeId, minStock: value, alertName: text }
            : {
                storeId,
                type: action,
                reason: action === "baja" ? reason : undefined,
                note: text,
                expiresOn: action === "ingreso" ? expiresOn : undefined,
                ...(action === "pase" && { to: otherStore.id, refId }),
                ...(incoming ? amountBody(amount) : { quantity: value }),
                ...(action === "conteo" && {
                  unitsPerBox: unitsPerBox ?? null,
                }),
              }
        ),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "No se pudo guardar.");
      }
      notifyStockChanged();
      router.refresh();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setSaving(false);
    }
  }

  const quantityLabel: Partial<Record<StockAction, string>> = {
    conteo: "¿Cuántos hay?",
    baja: "¿Cuántos se pierden?",
    pase: "¿Cuántos pasan?",
    minimo: "Avisar cuando haya menos de",
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-xl border border-brand-yellow/15 bg-brand-black-soft p-4"
    >
      {action === "pase" && (
        <p className="mb-3 text-sm font-semibold text-brand-cream">
          Para {otherStore.address}
        </p>
      )}
      <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
        <AmountFields
          autoFocus
          value={amount}
          onChange={setAmount}
          quantityLabel={quantityLabel[action]}
          allowZero={action === "conteo"}
          optional={action === "minimo"}
          loose={action === "conteo"}
        />
        {action === "ingreso" && (
          <label>
            <span className={labelClass}>Vence (opcional)</span>
            <input
              type="date"
              value={expiresOn}
              onChange={(e) => setExpiresOn(e.target.value)}
              className={`${inputClass} scheme-dark light:scheme-light`}
            />
          </label>
        )}
        {action === "baja" && (
          <label>
            <span className={labelClass}>Motivo</span>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={inputClass}
            >
              {WRITE_OFF_REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          <span className={labelClass}>
            {action === "minimo" ? "Nombre en el aviso (en plural)" : "Nota"}
          </span>
          <input
            value={text}
            maxLength={action === "minimo" ? 80 : 200}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              action === "minimo" ? "Ej.: cajas de pizza" : "Opcional"
            }
            className={inputClass}
          />
        </label>
        <button
          type="submit"
          disabled={saving || targetUncounted}
          className="rounded-full bg-brand-yellow px-6 py-2.5 font-display font-bold text-brand-ink disabled:opacity-60"
        >
          {saving ? "Guardando..." : "Guardar"}
        </button>
      </div>
      {preview && <p className="mt-3 text-sm text-brand-cream/70">{preview}</p>}
      {error && (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {error}
        </p>
      )}
    </form>
  );
}
