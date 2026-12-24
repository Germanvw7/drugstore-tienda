"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { nanoid } from "nanoid";
import AmountFields, {
  amountBody,
  amountTotal,
  emptyAmount,
} from "@/components/AmountFields";
import { StoreId } from "@/data/stores";
import { formatQty, roundQty } from "@/lib/quantity";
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
  const [quantity, setQuantity] = useState(
    action === "minimo" && product.minStock !== null
      ? String(product.minStock)
      : ""
  );
  const [amount, setAmount] = useState(() => emptyAmount(product.unitsPerBox));
  const [text, setText] = useState(
    action === "minimo" ? (product.alertName ?? "") : ""
  );
  const [expiresOn, setExpiresOn] = useState("");
  const [reason, setReason] = useState(WRITE_OFF_REASONS[0]);
  // Si se reintenta por un corte, el pase no se hace dos veces.
  const [refId] = useState(() => nanoid(12));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const byBox = action === "ingreso" || action === "pase";
  const targetUncounted = action === "pase" && otherStock === null;
  const value = byBox
    ? amountTotal(amount)
    : quantity === ""
      ? null
      : Number(quantity);

  let preview: string | null = null;
  if (targetUncounted) {
    preview = `En ${otherStore.address} este producto está sin contar. Contalo primero ahí.`;
  } else if (action === "minimo") {
    preview =
      value === null
        ? "Sin mínimo no hay alertas para este producto."
        : `El aviso va a decir: “Hay menos de ${formatQty(value)} ${
            text.trim() || `de "${product.name}"`
          }”`;
  } else if (value !== null && product.stock !== null) {
    if (action === "ingreso") {
      preview = `Van a quedar ${formatQty(roundQty(product.stock + value))}.`;
    } else if (action === "baja" || action === "pase") {
      preview =
        value > product.stock
          ? `El sistema marca ${formatQty(product.stock)}.`
          : action === "pase"
            ? `Acá van a quedar ${formatQty(roundQty(product.stock - value))} y en ${otherStore.address}, ${formatQty(roundQty((otherStock ?? 0) + value))}.`
            : `Van a quedar ${formatQty(roundQty(product.stock - value))}.`;
    } else {
      const diff = roundQty(value - product.stock);
      preview =
        diff === 0
          ? "Coincide con lo que marca el sistema."
          : `El sistema marca ${formatQty(product.stock)}: ${
              diff > 0 ? "sobran" : "faltan"
            } ${formatQty(Math.abs(diff))}.`;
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
                ...(byBox ? amountBody(amount) : { quantity: value }),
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
        {byBox ? (
          <AmountFields
            value={amount}
            onChange={setAmount}
            quantityLabel={action === "pase" ? "¿Cuántos pasan?" : undefined}
          />
        ) : (
          <label>
            <span className={labelClass}>{quantityLabel[action]}</span>
            <input
              autoFocus
              required={action !== "minimo"}
              type="number"
              inputMode="decimal"
              min={action === "conteo" ? 0 : 0.001}
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={inputClass}
            />
          </label>
        )}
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
