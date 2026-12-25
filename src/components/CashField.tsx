"use client";

import { formatCurrency } from "@/lib/price";

/** "exact" = paga justo; "" = todavía no dijo; si no, los pesos que escribió. */
export type CashDraft = "" | "exact" | number;

/** Con cuánto paga; null si falta o no alcanza. */
export function cashAmount(cash: CashDraft, total: number): number | null {
  if (cash === "exact") return total;
  return typeof cash === "number" && cash >= total ? cash : null;
}

/** Pregunta con cuánto paga, para que el local prepare el vuelto. */
export default function CashField({
  value,
  onChange,
  total,
}: {
  value: CashDraft;
  onChange: (next: CashDraft) => void;
  total: number;
}) {
  const isNumber = typeof value === "number";

  return (
    <div className="mt-3 rounded-lg border border-brand-yellow/20 bg-brand-black-soft p-3">
      <label
        htmlFor="cash"
        className="block text-sm font-semibold text-brand-cream"
      >
        ¿Con cuánto vas a pagar?
      </label>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          aria-pressed={value === "exact"}
          onClick={() => onChange("exact")}
          className={`shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold ${
            value === "exact"
              ? "border-brand-yellow bg-brand-yellow text-brand-ink"
              : "border-brand-yellow/30 text-brand-cream"
          }`}
        >
          Pago justo
        </button>
        <input
          id="cash"
          inputMode="numeric"
          autoComplete="off"
          placeholder="Ej.: $ 20.000"
          value={isNumber ? formatCurrency(value) : ""}
          onChange={(e) => {
            // Se queda con los números: "20.000" son veinte mil.
            const digits = e.target.value.replace(/\D/g, "").slice(0, 8);
            onChange(digits ? Number(digits) : "");
          }}
          className="w-full min-w-0 rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
        />
      </div>
      {isNumber && (
        <p
          role="status"
          className={`mt-2 text-sm ${value >= total ? "text-brand-cream/80" : "text-brand-red"}`}
        >
          {value >= total
            ? `Tu vuelto: ${formatCurrency(value - total)}`
            : `El total es ${formatCurrency(total)}: con eso no alcanza.`}
        </p>
      )}
    </div>
  );
}
