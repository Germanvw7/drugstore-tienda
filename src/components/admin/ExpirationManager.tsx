"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { StoreId, storeAddress, stores } from "@/data/stores";
import { daysUntil, formatDay, timeLeft } from "@/lib/business-day";
import { stockLabel } from "@/lib/quantity";
import { send } from "@/lib/send";
import { Expiration } from "@/types";

const URGENT_DAYS = 7;

const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none";
const labelClass = "block text-sm font-semibold text-brand-cream/80";

export default function ExpirationManager({
  expirations,
  products,
  defaultStore,
}: {
  expirations: Expiration[];
  products: { id: string; name: string }[];
  defaultStore: StoreId;
}) {
  const router = useRouter();
  const [productId, setProductId] = useState("");
  const [storeId, setStoreId] = useState(defaultStore);
  const [day, setDay] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await action();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {expirations.length === 0 ? (
        <p className="mt-8 text-brand-cream/60">
          No hay vencimientos anotados.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-brand-yellow/10 rounded-2xl border border-brand-yellow/15 text-sm">
          {expirations.map((e) => {
            const days = daysUntil(e.day);
            return (
              <li key={e.id} className="flex items-center gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-brand-cream">{e.name}</p>
                  <p
                    className={
                      days <= URGENT_DAYS
                        ? "font-semibold text-brand-red"
                        : "text-brand-cream/80"
                    }
                  >
                    {timeLeft(days)}, {formatDay(e.day)}
                  </p>
                  <p className="text-xs text-brand-cream/60">
                    {storeAddress(e.storeId)}
                    {e.quantity !== null &&
                      ` · llegaron ${stockLabel(e.quantity, e)}`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    run(() => send(`/api/admin/expirations/${e.id}`, "DELETE"))
                  }
                  aria-label={`Quitar el vencimiento de ${e.name}`}
                  className="font-semibold text-brand-yellow hover:underline"
                >
                  Listo
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="mt-10 font-display text-xl font-bold text-brand-cream">
        Anotar otro
      </h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await send("/api/admin/expirations", "POST", {
              productId,
              storeId,
              day,
            });
            setProductId("");
            setDay("");
          });
        }}
        className="mt-6 grid gap-4 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5 sm:grid-cols-2"
      >
        <label className={labelClass}>
          Producto
          <select
            required
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className={inputClass}
          >
            <option value="">Elegí uno</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Local
          <select
            value={storeId}
            onChange={(e) => setStoreId(e.target.value as StoreId)}
            className={inputClass}
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.address}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Vence el
          <input
            required
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className={`${inputClass} scheme-dark light:scheme-light`}
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="self-end rounded-full bg-brand-yellow px-6 py-2.5 font-display font-bold text-brand-ink disabled:opacity-50"
        >
          Anotar vencimiento
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-4 text-sm text-brand-red">
          {error}
        </p>
      )}
    </>
  );
}
