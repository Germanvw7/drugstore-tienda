"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { StoreId } from "@/data/stores";
import AmountFields, {
  AmountDraft,
  amountTotal,
  amountUnitsPerBox,
  emptyAmount,
} from "@/components/AmountFields";
import { stockLabel } from "@/lib/quantity";
import { matchesSearch } from "@/lib/search";
import { StockSection, StoreProduct, Supplier } from "@/types";

const inputClass =
  "w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none";
const labelClass = "mb-1 block text-sm font-semibold text-brand-cream/80";

type Line = { product: StoreProduct; amount: AmountDraft };

export default function PurchaseForm({
  products,
  suppliers,
  storeId,
  section,
}: {
  products: StoreProduct[];
  suppliers: Supplier[];
  storeId: StoreId;
  section: StockSection;
}) {
  const router = useRouter();
  const [supplier, setSupplier] = useState("");
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosen = new Set(lines.map((l) => l.product.id));
  const known = suppliers.find(
    (s) => s.name.toLowerCase() === supplier.trim().toLowerCase()
  );
  const brings = products.filter(
    (p) => known?.productIds.includes(p.id) && !chosen.has(p.id)
  );
  // Con un proveedor conocido, solo lo bajo que trae él.
  const low = (brings.length > 0 ? brings : products).filter(
    (p) =>
      p.stock !== null &&
      p.minStock !== null &&
      p.stock < p.minStock &&
      !chosen.has(p.id)
  );
  const matches = search.trim()
    ? products
        .filter((p) => !chosen.has(p.id) && matchesSearch(p.name, search))
        .slice(0, 8)
    : [];

  function add(toAdd: StoreProduct[]) {
    setLines((current) => [
      ...current,
      ...toAdd.map((product) => ({
        product,
        amount: emptyAmount(product.unitsPerBox),
      })),
    ]);
    setSearch("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeId,
          supplier,
          note,
          items: lines.map((l) => ({
            productId: l.product.id,
            quantity: amountTotal(l.amount),
            unitsPerBox: amountUnitsPerBox(l.amount),
          })),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "No se pudo guardar el encargo.");
      }
      setSupplier("");
      setNote("");
      setLines([]);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5"
    >
      <h2 className="font-display text-lg font-bold text-brand-cream">
        Nuevo encargo
      </h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label>
          <span className={labelClass}>Proveedor</span>
          <input
            required
            list="proveedores"
            maxLength={80}
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            className={inputClass}
          />
          <datalist id="proveedores">
            {suppliers.map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>
        </label>
        <label>
          <span className={labelClass}>Nota</span>
          <input
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Opcional: día de entrega, forma de pago..."
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-4">
        <label>
          <span className={labelClass}>Agregar productos</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              if (matches.length > 0) add([matches[0]]);
            }}
            placeholder="Escribí el nombre del producto..."
            className={inputClass}
          />
        </label>
        {search.trim() && (
          <ul className="mt-1 rounded-lg border border-brand-yellow/20">
            {matches.length === 0 ? (
              <li className="px-3 py-2 text-sm text-brand-cream/60">
                {section === "descartables"
                  ? "No está en Descartables. Si es nuevo, cargalo con “+ Nuevo producto”."
                  : "No está en la lista. Si es nuevo, cargalo con “+ Nuevo producto”. Los descartables se encargan en su parte."}
              </li>
            ) : (
              matches.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => add([p])}
                    className="w-full px-3 py-2 text-left text-sm text-brand-cream hover:bg-brand-yellow/10"
                  >
                    {p.name}
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
        {brings.length > 0 && !search.trim() && (
          <div className="mt-3">
            <p className="text-sm text-brand-cream/70">
              Lo que trae {known?.name}:
            </p>
            <ul className="scrollbar-thin mt-2 flex max-h-40 flex-wrap gap-2 overflow-y-auto">
              {brings.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => add([p])}
                    className="rounded-full border border-brand-yellow/30 px-3 py-1.5 text-sm text-brand-cream"
                  >
                    + {p.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {low.length > 0 && (
          <button
            type="button"
            onClick={() => add(low)}
            className="mt-3 rounded-full border border-brand-yellow/40 px-4 py-1.5 text-sm font-semibold text-brand-yellow hover:border-brand-yellow"
          >
            {low.length === 1
              ? "Agregar el que está bajo el mínimo"
              : `Agregar los ${low.length} que están bajo el mínimo`}
          </button>
        )}
      </div>

      {lines.length > 0 && (
        <ul className="mt-4 divide-y divide-brand-yellow/10">
          {lines.map((l) => (
            <li key={l.product.id} className="py-3">
              <div className="mb-3 flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block font-semibold text-brand-cream">
                    {l.product.name}
                  </span>
                  <span className="text-xs text-brand-cream/60">
                    {l.product.stock === null
                      ? "Sin contar"
                      : `Hay ${stockLabel(l.product.stock, l.product)}`}
                    {l.product.minStock !== null &&
                      ` · mínimo ${stockLabel(l.product.minStock, l.product)}`}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Quitar ${l.product.name}`}
                  onClick={() =>
                    setLines((current) =>
                      current.filter((x) => x.product.id !== l.product.id)
                    )
                  }
                  className="px-1 text-brand-red"
                >
                  ✕
                </button>
              </div>
              <AmountFields
                value={l.amount}
                onChange={(amount) =>
                  setLines((current) =>
                    current.map((x) =>
                      x.product.id === l.product.id ? { ...x, amount } : x
                    )
                  )
                }
                quantityLabel="¿Cuántos?"
                productName={l.product.name}
              />
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving || lines.length === 0}
        className="mt-4 rounded-full bg-brand-yellow px-6 py-2.5 font-display font-bold text-brand-ink disabled:opacity-50"
      >
        {saving ? "Guardando..." : "Guardar encargo"}
      </button>
    </form>
  );
}
