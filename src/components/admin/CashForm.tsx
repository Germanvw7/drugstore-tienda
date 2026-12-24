"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { StoreId } from "@/data/stores";
import { formatDateTime } from "@/lib/business-day";
import { formatCurrency } from "@/lib/price";
import { CashClosing } from "@/types";

const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none";

/** "12.500" son doce mil quinientos: solo pesos enteros. */
function readAmount(text: string): number {
  return Number(text.replace(/\D/g, ""));
}

function AmountField({
  label,
  help,
  value,
  onChange,
}: {
  label: string;
  help?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm font-semibold text-brand-cream">
      {label}
      <input
        inputMode="numeric"
        placeholder="0"
        value={value}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
          onChange(digits && Number(digits).toLocaleString("es-AR"));
        }}
        className={inputClass}
      />
      {help && (
        <span className="mt-1 block text-xs font-normal text-brand-cream/60">
          {help}
        </span>
      )}
    </label>
  );
}

function Difference({ amount }: { amount: number }) {
  if (Math.abs(amount) < 1) {
    return (
      <p className="font-display text-xl font-extrabold text-green-400 light:text-green-700">
        ✓ La caja cierra justo
      </p>
    );
  }
  return (
    <p className="font-display text-xl font-extrabold text-brand-red">
      {amount < 0 ? "Faltan" : "Sobran"} {formatCurrency(Math.abs(amount))}
    </p>
  );
}

export default function CashForm({
  storeId,
  day,
  cashIn,
  closing,
  usualOpening,
}: {
  storeId: StoreId;
  day: string;
  cashIn: number;
  closing?: CashClosing;
  usualOpening: number;
}) {
  const router = useRouter();
  const typed = (amount: number) =>
    amount ? amount.toLocaleString("es-AR") : "";
  const [opening, setOpening] = useState(
    typed(closing?.opening ?? usualOpening)
  );
  const [withdrawn, setWithdrawn] = useState(typed(closing?.withdrawn ?? 0));
  const [counted, setCounted] = useState(
    closing ? closing.counted.toLocaleString("es-AR") : ""
  );
  const [note, setNote] = useState(closing?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expected = readAmount(opening) + cashIn - readAmount(withdrawn);
  const salesChanged =
    closing !== undefined &&
    Math.abs(closing.opening + cashIn - closing.withdrawn - closing.expected) >=
      1;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/cash", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId,
          day,
          opening: readAmount(opening),
          withdrawn: readAmount(withdrawn),
          counted: readAmount(counted),
          note,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "No se pudo guardar el cierre.");
        return;
      }
      router.refresh();
    } catch {
      setError("No se pudo conectar. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-brand-yellow/40 p-5"
    >
      <h2 className="font-display text-lg font-bold text-brand-cream">
        Contar el efectivo
      </h2>
      <div className="mt-4 flex flex-col gap-4">
        <AmountField
          label="Con cuánto cambio empezó la caja"
          value={opening}
          onChange={setOpening}
        />
        <AmountField
          label="Cuánto se sacó en el día"
          help="Pagos a proveedores, gastos o plata que retiraron."
          value={withdrawn}
          onChange={setWithdrawn}
        />
        <p className="flex justify-between gap-3 border-y border-brand-yellow/15 py-3 font-semibold text-brand-cream">
          <span>Tiene que haber</span>
          <span className="tabular-nums">{formatCurrency(expected)}</span>
        </p>
        <AmountField
          label="Cuánto contaste"
          value={counted}
          onChange={setCounted}
        />
        {counted && <Difference amount={readAmount(counted) - expected} />}
        <label className="block text-sm font-semibold text-brand-cream">
          Nota (opcional)
          <input
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
            className={inputClass}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving || !counted}
        className="mt-4 w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-50"
      >
        {saving
          ? "Guardando..."
          : closing
            ? "Guardar de nuevo"
            : "Cerrar la caja"}
      </button>
      {closing && (
        <p role="status" className="mt-3 text-sm text-brand-cream/70">
          Caja cerrada el {formatDateTime(closing.closedAt)}.
          {salesChanged &&
            " Después cambió el efectivo de este día: revisá la cuenta y guardala de nuevo."}
        </p>
      )}
    </form>
  );
}
