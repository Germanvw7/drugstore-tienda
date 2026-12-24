"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { categories } from "@/data/categories";
import { storeInfo } from "@/data/store-info";
import { businessDay } from "@/lib/business-day";
import { formatCurrency, priceLine } from "@/lib/price";
import { countLabel } from "@/lib/quantity";
import { matchesSearch } from "@/lib/search";
import { send } from "@/lib/send";
import { Offer, Product, Promo } from "@/types";

type Kind = "3x2" | "2x1" | "porcentaje";

const kinds: { value: Kind; label: string }[] = [
  { value: "3x2", label: "3x2" },
  { value: "2x1", label: "2x1" },
  { value: "porcentaje", label: "% de descuento" },
];

const fieldClass =
  "rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none";

export default function OfferForm({
  offer,
  products,
  onDone,
}: {
  offer?: Offer;
  products: Product[];
  onDone: () => void;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>(
    offer && typeof offer.promo === "number"
      ? "porcentaje"
      : ((offer?.promo as Kind) ?? "3x2")
  );
  const [percent, setPercent] = useState(
    typeof offer?.promo === "number" ? String(offer.promo) : ""
  );
  const [chosen, setChosen] = useState(() => new Set(offer?.productIds));
  const [startsOn, setStartsOn] = useState(offer?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(offer?.endsOn ?? "");
  const today = businessDay();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = products.filter(
    (p) =>
      (!category || p.category === category) && matchesSearch(p.name, search)
  );
  const allChosen = visible.every((p) => chosen.has(p.id));

  function toggle(ids: string[], add: boolean) {
    setError(null);
    setChosen((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (add) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  function newPrice(p: Product): string {
    if (kind !== "porcentaje") return formatCurrency(p.retailPrice);
    const promo = Number(percent);
    if (!(promo > 0)) return formatCurrency(p.retailPrice);
    const { unitPrice } = priceLine({
      quantity: 1,
      unitPriceRetail: p.retailPrice,
      promo,
    });
    return `${formatCurrency(p.retailPrice)} → ${formatCurrency(unitPrice)}`;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (chosen.size === 0) {
      setError("Marcá al menos un producto.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const promo: Promo = kind === "porcentaje" ? Number(percent) : kind;
      await send(
        offer ? `/api/admin/offers/${offer.id}` : "/api/admin/offers",
        offer ? "PATCH" : "POST",
        {
          promo,
          productIds: [...chosen],
          startsOn: startsOn || undefined,
          endsOn: endsOn || undefined,
        }
      );
      router.refresh();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-5">
      <h2 className="font-display text-lg font-bold text-brand-cream">
        ¿Qué oferta?
      </h2>
      <div
        role="radiogroup"
        aria-label="Tipo de oferta"
        className="mt-2 flex flex-wrap gap-2"
      >
        {kinds.map((k) => (
          <button
            key={k.value}
            type="button"
            role="radio"
            aria-checked={kind === k.value}
            onClick={() => setKind(k.value)}
            className={`rounded-full border px-5 py-2.5 font-display font-bold ${
              kind === k.value
                ? "border-brand-yellow bg-brand-yellow text-brand-ink"
                : "border-brand-yellow/30 text-brand-cream"
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>
      {kind === "porcentaje" ? (
        <label className="mt-3 flex items-center gap-3 text-brand-cream">
          Descuento
          <input
            required
            type="number"
            inputMode="numeric"
            min={1}
            max={90}
            step={1}
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            placeholder="20"
            className={`${fieldClass} w-24`}
          />
          %
        </label>
      ) : (
        <p className="mt-3 text-sm text-brand-cream/70">
          {kind === "3x2"
            ? "Cada 3 unidades iguales, se cobran 2."
            : "Cada 2 unidades iguales, se cobra 1."}
        </p>
      )}

      <h2 className="mt-6 font-display text-lg font-bold text-brand-cream">
        ¿Qué días?
      </h2>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-brand-cream/80">
          Desde
          <input
            type="date"
            value={startsOn}
            onChange={(e) => setStartsOn(e.target.value)}
            className={`${fieldClass} mt-1 block w-full scheme-dark light:scheme-light`}
          />
        </label>
        <label className="text-sm text-brand-cream/80">
          Hasta (ese día incluido)
          <input
            type="date"
            min={startsOn > today ? startsOn : today}
            value={endsOn}
            onChange={(e) => setEndsOn(e.target.value)}
            className={`${fieldClass} mt-1 block w-full scheme-dark light:scheme-light`}
          />
        </label>
      </div>
      <p className="mt-2 text-xs text-brand-cream/60">
        Podés dejarlas vacías: empieza ahora y sigue hasta que la apagues.
        Cambia de día a las {storeInfo.dayStartsAtHour} de la mañana.
      </p>

      <h2 className="mt-6 font-display text-lg font-bold text-brand-cream">
        ¿En qué productos?
      </h2>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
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
      {visible.length > 0 ? (
        <button
          type="button"
          onClick={() =>
            toggle(
              visible.map((p) => p.id),
              !allChosen
            )
          }
          className="mt-3 text-sm font-semibold text-brand-yellow hover:underline"
        >
          {allChosen ? "Desmarcar" : "Marcar"}{" "}
          {countLabel(visible.length, "producto")}
        </button>
      ) : (
        <p className="mt-4 text-brand-cream/60">
          No hay productos con ese filtro.
        </p>
      )}
      <ul className="mt-2 divide-y divide-brand-yellow/10 rounded-2xl border border-brand-yellow/15">
        {visible.map((p) => (
          <li key={p.id}>
            <label className="flex items-center gap-3 px-4 py-3">
              <input
                type="checkbox"
                checked={chosen.has(p.id)}
                onChange={(e) => toggle([p.id], e.target.checked)}
                className="h-5 w-5 shrink-0 accent-brand-yellow"
              />
              <span className="min-w-0 flex-1 text-sm font-semibold text-brand-cream">
                {p.name}
                {!p.active && (
                  <span className="block text-xs font-normal text-brand-cream/60">
                    Oculto en la tienda
                  </span>
                )}
              </span>
              <span className="shrink-0 text-sm text-brand-cream/70">
                {newPrice(p)}
              </span>
            </label>
          </li>
        ))}
      </ul>

      <div className="sticky bottom-0 mt-4 bg-brand-black py-3">
        {error && (
          <p role="alert" className="mb-2 text-sm text-brand-red">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-40"
          >
            {saving
              ? "Guardando..."
              : `${offer ? "Guardar" : "Crear"} oferta (${countLabel(chosen.size, "producto")})`}
          </button>
          <button
            type="button"
            onClick={onDone}
            className="px-3 text-sm font-semibold text-brand-cream/70"
          >
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}
