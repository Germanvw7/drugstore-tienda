"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Product } from "@/types";

/** Pone el precio que falta y muestra el producto en la tienda. */
export default function QuickPriceForm({ product }: { product: Product }) {
  const router = useRouter();
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...product,
          retailPrice: Number(price),
          active: true,
        }),
      });
      if (!res.ok) throw new Error("No se pudo guardar el precio.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <input
        required
        type="number"
        inputMode="decimal"
        min={0.01}
        step="0.01"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        placeholder="Falta precio"
        aria-label={`Precio de ${product.name}`}
        className="w-28 rounded-lg border border-brand-red/40 bg-brand-black px-2 py-1.5 text-brand-cream placeholder:text-brand-red focus:border-brand-yellow focus:outline-none"
      />
      <button
        type="submit"
        disabled={saving}
        className="text-sm font-semibold text-brand-yellow hover:underline disabled:opacity-50"
      >
        {saving ? "..." : "Guardar"}
      </button>
      {error && <span className="text-xs text-brand-red">{error}</span>}
    </form>
  );
}
