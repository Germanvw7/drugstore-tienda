"use client";

import { nanoid } from "nanoid";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AmountFields, {
  amountBody,
  amountTotal,
  emptyAmount,
} from "@/components/AmountFields";
import { formatQty } from "@/lib/quantity";
import { send } from "@/lib/send";
import { slugify } from "@/lib/slug";
import { StaffProduct } from "@/types";

/** Se busca el producto que llegó y se carga cuánto. */
export default function LoadForm({ products }: { products: StaffProduct[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [product, setProduct] = useState<StaffProduct | null>(null);
  const [expiresOn, setExpiresOn] = useState("");
  const [amount, setAmount] = useState(() => emptyAmount());
  // Si se corta la conexión y se reintenta, el mismo id evita sumar dos veces.
  const [loadId, setLoadId] = useState(() => nanoid(12));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const term = search.trim() && slugify(search);
  const matches = term
    ? products.filter((p) => slugify(p.name).includes(term)).slice(0, 12)
    : [];
  const total = amountTotal(amount);

  function choose(next: StaffProduct) {
    setProduct(next);
    setAmount(emptyAmount(next.unitsPerBox));
    setExpiresOn("");
    setLoadId(nanoid(12));
    setError(null);
    setSaved(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product || total === null) return;
    setSaving(true);
    setError(null);
    try {
      await send("/api/equipo/ingresos", "POST", {
        id: loadId,
        productId: product.id,
        ...amountBody(amount),
        expiresOn,
      });
      setSaved(`Listo: se sumaron ${formatQty(total)} de ${product.name}.`);
      setProduct(null);
      setSearch("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setSaving(false);
    }
  }

  if (product) {
    return (
      <form
        onSubmit={handleSubmit}
        className="mt-4 rounded-2xl border border-brand-yellow/20 bg-brand-black-soft p-4"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <p className="font-display text-lg font-bold text-brand-cream">
            {product.name}
          </p>
          <button
            type="button"
            onClick={() => setProduct(null)}
            className="shrink-0 text-sm font-semibold text-brand-yellow"
          >
            Elegir otro
          </button>
        </div>
        <AmountFields value={amount} onChange={setAmount} />
        <label className="mt-4 block text-sm font-semibold text-brand-cream/80">
          Vence (opcional)
          <input
            type="date"
            value={expiresOn}
            onChange={(e) => setExpiresOn(e.target.value)}
            className="mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream scheme-dark light:scheme-light focus:border-brand-yellow focus:outline-none"
          />
        </label>
        {error && (
          <p role="alert" className="mt-3 text-sm text-brand-red">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={saving || total === null}
          className="mt-4 w-full rounded-full bg-brand-yellow py-3.5 font-display text-lg font-bold text-brand-ink disabled:opacity-40"
        >
          {saving
            ? "Guardando…"
            : total === null
              ? "Sumar"
              : `Sumar ${formatQty(total)}`}
        </button>
      </form>
    );
  }

  return (
    <div className="mt-4">
      {saved && (
        <p
          role="status"
          className="mb-3 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white"
        >
          {saved}
        </p>
      )}
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="Buscar el producto que llegó"
        placeholder="¿Qué llegó? Ej.: alfajor"
        className="w-full rounded-full border border-brand-yellow/30 bg-brand-black-soft px-5 py-3 text-brand-cream placeholder:text-brand-cream/50 focus:border-brand-yellow focus:outline-none"
      />
      {term && matches.length === 0 && (
        <p className="mt-4 text-sm text-brand-cream/60">
          No está en la lista. Pedile al dueño que lo agregue.
        </p>
      )}
      <ul className="mt-2 divide-y divide-brand-yellow/10">
        {matches.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => choose(p)}
              className="w-full px-2 py-3.5 text-left text-brand-cream"
            >
              {p.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
