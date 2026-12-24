"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { categories } from "@/data/categories";
import { formatCurrency } from "@/lib/price";
import { countLabel } from "@/lib/quantity";
import { matchesSearch } from "@/lib/search";
import { send } from "@/lib/send";
import { AdminProduct } from "@/types";

type Field = "retailPrice" | "wholesalePrice" | "cost";
type Drafts = Record<string, Partial<Record<Field, string>>>;

const fieldLabel: Record<Field, string> = {
  retailPrice: "Precio",
  wholesalePrice: "Mayorista",
  cost: "Costo",
};

const fieldClass =
  "rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none";

/** El precio con el porcentaje, redondeado para que quede un número de góndola. */
function adjusted(price: number, percent: number, step: number): number {
  return Math.max(
    step,
    Math.round((price * (1 + percent / 100)) / step) * step
  );
}

export default function PriceEditor({
  products,
}: {
  products: AdminProduct[];
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Drafts>({});
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [percent, setPercent] = useState("");
  const [step, setStep] = useState(50);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const visible = products.filter(
    (p) =>
      (!category || p.category === category) && matchesSearch(p.name, search)
  );
  const value = (p: AdminProduct, field: Field) =>
    drafts[p.id]?.[field] ?? (p[field] ? String(p[field]) : "");
  const isChanged = (p: AdminProduct, field: Field) => {
    const draft = drafts[p.id]?.[field];
    return draft !== undefined && Number(draft) !== (p[field] ?? 0);
  };
  const changed = products.filter(
    (p) =>
      isChanged(p, "retailPrice") ||
      isChanged(p, "wholesalePrice") ||
      isChanged(p, "cost")
  );

  /** Cuánto se le suma al costo, con lo escrito hasta ahora. */
  function markup(p: AdminProduct): number | null {
    const [price, cost] = [value(p, "retailPrice"), value(p, "cost")];
    return Number(price) > 0 && Number(cost) > 0
      ? Math.round((Number(price) / Number(cost) - 1) * 100)
      : null;
  }

  function edit(id: string, field: Field, text: string) {
    setMessage(null);
    setDrafts((d) => ({ ...d, [id]: { ...d[id], [field]: text } }));
  }

  // Siempre sobre el precio guardado: aplicarlo dos veces no suma dos veces.
  function applyPercent(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const amount = Number(percent);
    setDrafts((d) => {
      const next = { ...d };
      for (const p of visible) {
        if (p.retailPrice <= 0) continue;
        next[p.id] = {
          ...next[p.id],
          retailPrice: String(adjusted(p.retailPrice, amount, step)),
          ...(p.wholesalePrice && {
            wholesalePrice: String(adjusted(p.wholesalePrice, amount, step)),
          }),
        };
      }
      return next;
    });
  }

  async function save() {
    const wrong = changed.find(
      (p) =>
        (isChanged(p, "retailPrice") &&
          !(Number(value(p, "retailPrice")) > 0)) ||
        (p.wholesalePrice && !(Number(value(p, "wholesalePrice")) > 0))
    );
    if (wrong) {
      setMessage({ ok: false, text: `Falta el precio de ${wrong.name}.` });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await send("/api/admin/products/prices", "POST", {
        changes: changed.map((p) => ({
          id: p.id,
          ...(isChanged(p, "retailPrice") && {
            retailPrice: Number(value(p, "retailPrice")),
          }),
          ...(isChanged(p, "wholesalePrice") && {
            wholesalePrice: Number(value(p, "wholesalePrice")),
          }),
          ...(isChanged(p, "cost") && {
            cost: Number(value(p, "cost")) || null,
          }),
        })),
      });
      setMessage({
        ok: true,
        text: `Listo: cambiaste ${countLabel(changed.length, "producto")}.`,
      });
      setDrafts({});
      router.refresh();
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Ocurrió un error.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar producto..."
          aria-label="Buscar producto"
          className={fieldClass}
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Categoría"
          className={fieldClass}
        >
          <option value="">Todas las categorías</option>
          {categories
            .filter((c) => products.some((p) => p.category === c.slug))
            .map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
        </select>
      </div>

      <form
        onSubmit={applyPercent}
        className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl border border-brand-yellow/15 p-4"
      >
        <label className="text-sm font-semibold text-brand-cream/80">
          <span className="mb-1 block">Sumar (%)</span>
          <input
            required
            type="number"
            min={-90}
            max={500}
            step="any"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            placeholder="10"
            className={`${fieldClass} w-24`}
          />
        </label>
        <label className="text-sm font-semibold text-brand-cream/80">
          <span className="mb-1 block">Redondear a</span>
          <select
            value={step}
            onChange={(e) => setStep(Number(e.target.value))}
            className={fieldClass}
          >
            {[1, 10, 50, 100].map((s) => (
              <option key={s} value={s}>
                $ {s}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-full border border-brand-yellow/40 px-5 py-2 font-semibold text-brand-yellow hover:bg-brand-yellow/10"
        >
          Calcular en {countLabel(visible.length, "producto")}
        </button>
        <p className="w-full text-xs text-brand-cream/60">
          Para bajar precios, poné el número con un menos adelante.
        </p>
      </form>

      <ul className="mt-4 divide-y divide-brand-yellow/10 rounded-2xl border border-brand-yellow/15">
        {visible.map((p) => (
          <li
            key={p.id}
            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-brand-cream">{p.name}</p>
              <p className="text-xs text-brand-cream/60">
                {p.retailPrice > 0
                  ? `Hoy ${formatCurrency(p.retailPrice)} / ${p.unit}`
                  : "Sin precio: al ponerle uno se muestra en la tienda"}
                {p.onSale &&
                  p.originalPrice &&
                  ` · en oferta, antes ${formatCurrency(p.originalPrice)}`}
                {markup(p) !== null && ` · le ganás ${markup(p)}%`}
              </p>
            </div>
            <div className="flex gap-2">
              {(["retailPrice", "wholesalePrice", "cost"] as const)
                .filter(
                  (field) => field !== "wholesalePrice" || p.wholesalePrice
                )
                .map((field) => {
                  const label = fieldLabel[field];
                  return (
                    <label
                      key={field}
                      className="min-w-0 flex-1 text-xs text-brand-cream/60 sm:flex-none"
                    >
                      <span className="mb-1 block">{label}</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        value={value(p, field)}
                        onChange={(e) => edit(p.id, field, e.target.value)}
                        aria-label={`${label} de ${p.name}`}
                        className={`${fieldClass} w-full text-base sm:w-28 ${
                          isChanged(p, field) ? "border-brand-yellow" : ""
                        }`}
                      />
                    </label>
                  );
                })}
            </div>
          </li>
        ))}
      </ul>
      {visible.length === 0 && (
        <p className="mt-6 text-brand-cream/60">
          No hay productos con ese filtro.
        </p>
      )}

      <div className="sticky bottom-0 mt-4 flex flex-col gap-2 bg-brand-black py-3">
        {message && (
          <p
            role={message.ok ? "status" : "alert"}
            className={`text-sm ${
              message.ok
                ? "text-green-400 light:text-green-700"
                : "text-brand-red"
            }`}
          >
            {message.text}
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={save}
            disabled={saving || changed.length === 0}
            className="flex-1 rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-40"
          >
            {saving
              ? "Guardando..."
              : `Guardar ${countLabel(changed.length, "producto")}`}
          </button>
          {changed.length > 0 && !saving && (
            <button
              type="button"
              onClick={() => setDrafts({})}
              className="px-3 text-sm font-semibold text-brand-cream/70"
            >
              Deshacer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
