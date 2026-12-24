"use client";

import { formatQty, roundQty } from "@/lib/quantity";

export type AmountDraft = {
  byBox: boolean;
  quantity: string;
  count: string;
  units: string;
};

export function emptyAmount(unitsPerBox?: number | null): AmountDraft {
  return {
    byBox: Boolean(unitsPerBox),
    quantity: "",
    count: "",
    units: unitsPerBox ? String(unitsPerBox) : "",
  };
}

/** Unidades que da lo escrito hasta ahora; null si falta algo. */
export function amountTotal(a: AmountDraft): number | null {
  const total = a.byBox
    ? roundQty(Number(a.count) * Number(a.units))
    : Number(a.quantity);
  return total > 0 ? total : null;
}

/** Lo que espera la API. */
export function amountBody(a: AmountDraft) {
  return a.byBox
    ? { boxes: { count: Number(a.count), units: Number(a.units) } }
    : { quantity: Number(a.quantity) };
}

const inputClass =
  "w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none";
const labelClass = "mb-1 block text-sm font-semibold text-brand-cream/80";

/** Cuánta mercadería: por unidad, o cajas por lo que trae cada caja. */
export default function AmountFields({
  value,
  onChange,
  quantityLabel = "¿Cuántos entraron?",
}: {
  value: AmountDraft;
  onChange: (next: AmountDraft) => void;
  quantityLabel?: string;
}) {
  const field = (key: "quantity" | "count" | "units", label: string) => (
    <label className="min-w-0 flex-1">
      <span className={labelClass}>{label}</span>
      <input
        required
        type="number"
        inputMode="decimal"
        min={0.001}
        step="any"
        value={value[key]}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
        className={inputClass}
      />
    </label>
  );
  const total = amountTotal(value);

  return (
    <div>
      <div className="mb-3 flex gap-2" role="group" aria-label="Cómo cargarlo">
        {[false, true].map((byBox) => (
          <button
            key={String(byBox)}
            type="button"
            aria-pressed={value.byBox === byBox}
            onClick={() => onChange({ ...value, byBox })}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              value.byBox === byBox
                ? "bg-brand-yellow text-brand-ink"
                : "border border-brand-cream/20 text-brand-cream/80"
            }`}
          >
            {byBox ? "Por caja" : "Por unidad"}
          </button>
        ))}
      </div>
      {value.byBox ? (
        <div className="flex gap-3">
          {field("count", "¿Cuántas cajas?")}
          {field("units", "Unidades por caja")}
        </div>
      ) : (
        <div className="flex">{field("quantity", quantityLabel)}</div>
      )}
      {value.byBox && total !== null && (
        <p className="mt-2 text-sm text-brand-cream/80">
          Son <strong>{formatQty(total)} unidades</strong> en total.
        </p>
      )}
    </div>
  );
}
