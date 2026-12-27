"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import StockActionForm, {
  StockAction,
} from "@/components/admin/StockActionForm";
import ScanButton from "@/components/ScanButton";
import { categories } from "@/data/categories";
import { StoreId } from "@/data/stores";
import { stockLabel } from "@/lib/quantity";
import { daysUntil, formatShortDay, SOON_DAYS } from "@/lib/business-day";
import { isLow } from "@/lib/sections";
import { matchesSearch } from "@/lib/search";
import { send } from "@/lib/send";
import { StockSection, StoreProduct } from "@/types";

type Filter = "todos" | "sin_contar" | "bajos";

function StockBadge({ product }: { product: StoreProduct }) {
  if (product.stock === null) {
    return (
      <span className="rounded-full bg-brand-cream/10 px-2.5 py-1 text-xs font-semibold text-brand-cream/70">
        Sin contar
      </span>
    );
  }
  return (
    <span
      className={`font-display text-lg font-extrabold tabular-nums ${
        product.stock <= 0 || isLow(product)
          ? "text-brand-red"
          : "text-brand-cream"
      }`}
    >
      <span>{stockLabel(product.stock, product)}</span>
      {!product.countByBox && product.unit === "unidad" && (
        <span className="ml-1 text-xs font-semibold">
          {product.stock === 1 ? "unidad" : "unidades"}
        </span>
      )}
      {product.stock < 0 && (
        <span className="ml-2 text-xs font-semibold">Hay que recontar</span>
      )}
    </span>
  );
}

export default function StockTable({
  products,
  storeId,
  otherStore,
  otherStock,
  section,
  category,
  expiresOn,
}: {
  products: StoreProduct[];
  storeId: StoreId;
  otherStore: { id: StoreId; address: string };
  otherStock: Record<string, number | null>;
  section: StockSection;
  category?: string; // sin rubro, se ven todos los de la sección
  expiresOn: Record<string, string>; // el vencimiento más próximo de cada uno
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  // Un código que todavía no es de ningún producto.
  const [newCode, setNewCode] = useState<string | null>(null);
  const [scanned, setScanned] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("todos");
  const [open, setOpen] = useState<{ id: string; action: StockAction } | null>(
    null
  );

  const inCategory = products.filter(
    (p) => p.section === section && (!category || p.category === category)
  );
  const uncounted = inCategory.filter((p) => p.stock === null).length;
  const low = inCategory.filter(isLow).length;
  // Lo que se escanea puede ser de otro rubro.
  const visible = (scanned || newCode ? products : inCategory).filter(
    (p) =>
      (scanned ? p.id === scanned : matchesSearch(p.name, search)) &&
      (filter === "todos" ||
        (filter === "sin_contar" ? p.stock === null : isLow(p)) ||
        // La fila abierta no desaparece mientras se está usando.
        p.id === open?.id)
  );

  const filters: { value: Filter; label: string }[] = [
    { value: "todos", label: "Todos" },
    { value: "sin_contar", label: `Sin contar (${uncounted})` },
    { value: "bajos", label: `Bajo el mínimo (${low})` },
  ];

  function scan(code: string) {
    const known = products.find((p) => p.barcodes.includes(code));
    setError(null);
    setFilter("todos");
    setSearch("");
    setNewCode(known ? null : code);
    setScanned(known?.id ?? null);
    if (known) setOpen({ id: known.id, action: "conteo" });
  }

  async function link(product: StoreProduct) {
    setError(null);
    try {
      await send("/api/admin/barcodes", "POST", {
        code: newCode,
        productId: product.id,
      });
      setNewCode(null);
      setSearch("");
      setScanned(product.id);
      setOpen({ id: product.id, action: "conteo" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    }
  }

  function toggle(id: string, action: StockAction) {
    setOpen((current) =>
      current?.id === id && current.action === action ? null : { id, action }
    );
  }

  return (
    <div className="mt-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                filter === f.value
                  ? "border-brand-yellow text-brand-yellow"
                  : "border-brand-cream/20 text-brand-cream/70 hover:text-brand-cream"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setScanned(null);
            }}
            placeholder="Buscar producto..."
            aria-label="Buscar producto"
            className="w-full rounded-full border border-brand-yellow/20 bg-brand-black-soft px-4 py-2 text-sm text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none sm:w-64"
          />
          <ScanButton onCode={scan} />
        </div>
      </div>

      {newCode && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-brand-yellow/40 px-4 py-3 text-sm text-brand-cream"
        >
          El código {newCode} es nuevo. Buscá el producto por su nombre y tocá
          “Es este”.{" "}
          <button
            type="button"
            onClick={() => setNewCode(null)}
            className="font-semibold text-brand-yellow"
          >
            Cancelar
          </button>
        </div>
      )}
      {scanned && (
        <button
          type="button"
          onClick={() => {
            setScanned(null);
            setOpen(null);
          }}
          className="mt-4 text-sm font-semibold text-brand-yellow"
        >
          ← Ver todos
        </button>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-brand-red">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="mt-8 text-brand-cream/60">
          No hay productos con ese filtro.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-brand-yellow/10 rounded-2xl border border-brand-yellow/15">
          {visible.map((p) => {
            const rubro = categories.find((c) => c.slug === p.category);
            const actions: { value: StockAction; label: string }[] = [
              { value: "conteo", label: "Contar" },
              { value: "ingreso", label: "Ingreso" },
              { value: "baja", label: "Baja" },
              { value: "pase", label: "Pasar" },
              { value: "minimo", label: "Mínimo" },
            ];
            return (
              <li key={p.id} className="px-4 py-3" data-product={p.slug}>
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-brand-cream">{p.name}</p>
                    <p className="text-xs text-brand-cream/60">
                      {rubro?.name ?? p.category} · {p.unit}
                      {p.retailPrice <= 0
                        ? " · falta el precio"
                        : !p.active && " · oculto en la tienda"}
                    </p>
                    {expiresOn[p.id] && (
                      <p
                        className={`text-xs font-semibold ${
                          daysUntil(expiresOn[p.id]) <= SOON_DAYS
                            ? "text-brand-red"
                            : "text-brand-cream/70"
                        }`}
                      >
                        {daysUntil(expiresOn[p.id]) < 0 ? "Venció" : "Vence"}{" "}
                        {formatShortDay(expiresOn[p.id])}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-6 md:w-72">
                    <div className="w-36">
                      <StockBadge product={p} />
                    </div>
                    <p className="text-sm text-brand-cream/60">
                      {p.minStock === null
                        ? "Sin mínimo"
                        : `Mínimo ${stockLabel(p.minStock, p)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {newCode && (
                      <button
                        type="button"
                        onClick={() => link(p)}
                        className="rounded-full bg-brand-yellow px-3 py-1.5 text-sm font-bold text-brand-ink"
                      >
                        Es este
                      </button>
                    )}
                    {actions.map((a) => {
                      const active =
                        open?.id === p.id && open.action === a.value;
                      const needsCount =
                        p.stock === null &&
                        a.value !== "conteo" &&
                        a.value !== "minimo";
                      return (
                        <button
                          key={a.value}
                          type="button"
                          aria-expanded={active}
                          disabled={needsCount}
                          title={
                            needsCount ? "Primero contá cuántos hay" : undefined
                          }
                          onClick={() => toggle(p.id, a.value)}
                          className={`rounded-full border px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${
                            active
                              ? "border-brand-yellow bg-brand-yellow text-brand-ink"
                              : "border-brand-yellow/30 text-brand-cream hover:border-brand-yellow"
                          }`}
                        >
                          {a.label}
                        </button>
                      );
                    })}
                    <Link
                      href={`/admin/stock/${p.id}?local=${storeId}`}
                      className="px-2 py-1.5 text-sm text-brand-yellow hover:underline"
                    >
                      Historial
                    </Link>
                  </div>
                </div>
                {open?.id === p.id && (
                  <StockActionForm
                    key={open.action}
                    storeId={storeId}
                    otherStore={otherStore}
                    otherStock={otherStock[p.id] ?? null}
                    product={p}
                    action={open.action}
                    onDone={() => setOpen(null)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
