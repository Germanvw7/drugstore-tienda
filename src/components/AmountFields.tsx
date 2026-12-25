"use client";

import { formatQty, roundQty } from "@/lib/quantity";

/** Lo que se está escribiendo: por unidad, o por cajas de tantas unidades. */
export type AmountDraft = {
  byBox: boolean;
  quantity: string;
  count: string;
  units: string;
  loose: string; // sueltas, además de las cajas
};

export function emptyAmount(
  unitsPerBox?: number | null,
  byBox = Boolean(unitsPerBox)
): AmountDraft {
  return {
    byBox: byBox && Boolean(unitsPerBox),
    quantity: "",
    count: "",
    units: unitsPerBox ? String(unitsPerBox) : "",
    loose: "",
  };
}

/** Para corregir una cantidad que ya existe; en cajas si da justo. */
export function draftOf(quantity: number, unitsPerBox?: number): AmountDraft {
  const count = unitsPerBox ? roundQty(quantity / unitsPerBox) : 0;
  return {
    ...emptyAmount(
      unitsPerBox,
      roundQty(count * (unitsPerBox ?? 0)) === quantity
    ),
    quantity: String(quantity),
    count: unitsPerBox ? String(count) : "",
  };
}

/** Las unidades que da lo escrito, también cero; null si falta algo. */
export function amountUnits(a: AmountDraft): number | null {
  if (!a.byBox) return a.quantity === "" ? null : Number(a.quantity);
  if ((a.count === "" && a.loose === "") || !(Number(a.units) > 0)) return null;
  return roundQty(Number(a.count) * Number(a.units) + Number(a.loose));
}

/** Unidades que da lo escrito hasta ahora; null si falta algo o da cero. */
export function amountTotal(a: AmountDraft): number | null {
  const total = amountUnits(a);
  return total !== null && total > 0 ? total : null;
}

/** De cuántas unidades son las cajas; nada si se escribió por unidad. */
export function amountUnitsPerBox(a: AmountDraft): number | undefined {
  return a.byBox && Number(a.units) > 0 ? Number(a.units) : undefined;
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
  productName,
  allowZero = false,
  optional = false,
  loose = false,
  autoFocus = false,
}: {
  value: AmountDraft;
  onChange: (next: AmountDraft) => void;
  quantityLabel?: string;
  productName?: string; // para distinguirlos cuando hay varios en la pantalla
  allowZero?: boolean;
  optional?: boolean;
  loose?: boolean; // si se pueden sumar unidades sueltas
  autoFocus?: boolean;
}) {
  const suffix = productName ? ` de ${productName}` : "";
  const field = (
    key: "quantity" | "count" | "units" | "loose",
    label: string,
    ariaLabel: string
  ) => {
    const canBeZero = key === "loose" || (allowZero && key !== "units");
    return (
      <label className="min-w-0 flex-1">
        <span className={labelClass}>{label}</span>
        <input
          required={!optional && key !== "loose"}
          autoFocus={autoFocus && (key === "quantity" || key === "count")}
          type="number"
          inputMode="decimal"
          min={canBeZero ? 0 : 0.001}
          step="any"
          value={value[key]}
          aria-label={productName && ariaLabel + suffix}
          onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          className={inputClass}
        />
      </label>
    );
  };
  const total = amountTotal(value);

  return (
    <div>
      <div
        className="mb-3 flex gap-2"
        role="group"
        aria-label={`Cómo contarlo${suffix}`}
      >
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
        <div className="flex items-end gap-3">
          {field("count", "¿Cuántas cajas?", "Cajas")}
          {field("units", "Unidades por caja", "Unidades por caja")}
          {loose && field("loose", "Sueltas", "Sueltas")}
        </div>
      ) : (
        <div className="flex">
          {field("quantity", quantityLabel, "Cantidad")}
        </div>
      )}
      {value.byBox && total !== null && Number(value.units) !== 1 && (
        <p className="mt-2 text-sm text-brand-cream/80">
          Son <strong>{formatQty(total)} unidades</strong> en total.
        </p>
      )}
    </div>
  );
}
