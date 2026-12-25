"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { matchesSearch } from "@/lib/search";
import { countLabel } from "@/lib/quantity";
import { send } from "@/lib/send";
import { Supplier } from "@/types";

type ProductName = { id: string; name: string };

const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none";
const labelClass = "block text-sm font-semibold text-brand-cream/80";

function SupplierForm({
  supplier,
  products,
  onDone,
}: {
  supplier?: Supplier;
  products: ProductName[];
  onDone: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(supplier?.name ?? "");
  const [phone, setPhone] = useState(supplier?.phone ?? "");
  const [note, setNote] = useState(supplier?.note ?? "");
  const [chosen, setChosen] = useState(() => new Set(supplier?.productIds));
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sin buscar, se ven los que ya trae.
  const visible = products.filter((p) =>
    search.trim() ? matchesSearch(p.name, search) : chosen.has(p.id)
  );

  // Puede traer también productos de otra parte del stock: esos no se tocan.
  const shown = products.filter((p) => chosen.has(p.id)).length;

  function toggle(id: string, add: boolean) {
    setChosen((current) => {
      const next = new Set(current);
      if (add) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await send(
        supplier
          ? `/api/admin/suppliers/${supplier.id}`
          : "/api/admin/suppliers",
        supplier ? "PATCH" : "POST",
        { name, phone, note, productIds: [...chosen] }
      );
      router.refresh();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 flex flex-col gap-4 rounded-2xl border border-brand-yellow/40 p-5"
    >
      <label className={labelClass}>
        Nombre
        <input
          required
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        WhatsApp
        <input
          type="tel"
          maxLength={30}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="297 412 3456"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Nota
        <input
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Opcional: pasa los martes, pago en efectivo..."
          className={inputClass}
        />
      </label>
      <div>
        <label className={labelClass}>
          Qué trae ({countLabel(shown, "producto")})
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar para agregar..."
            className={inputClass}
          />
        </label>
        <ul className="scrollbar-thin mt-2 max-h-72 divide-y divide-brand-yellow/10 overflow-y-auto">
          {visible.map((p) => (
            <li key={p.id}>
              <label className="flex items-center gap-3 py-2 text-sm text-brand-cream">
                <input
                  type="checkbox"
                  checked={chosen.has(p.id)}
                  onChange={(e) => toggle(p.id, e.target.checked)}
                  className="h-5 w-5 shrink-0 accent-brand-yellow"
                />
                {p.name}
              </label>
            </li>
          ))}
        </ul>
        {search.trim() && visible.length === 0 && (
          <p className="mt-2 text-sm text-brand-cream/60">
            No hay productos con ese nombre.
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-brand-red">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="px-3 text-sm font-semibold text-brand-cream/70"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default function SupplierManager({
  suppliers,
  products,
}: {
  suppliers: Supplier[];
  products: ProductName[];
}) {
  const router = useRouter();
  // "nuevo" o el id del que se está cambiando.
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (editing) {
    return (
      <SupplierForm
        key={editing}
        supplier={suppliers.find((s) => s.id === editing)}
        products={products}
        onDone={() => setEditing(null)}
      />
    );
  }

  async function remove(supplier: Supplier) {
    if (!confirm(`¿Eliminar a ${supplier.name}? Sus encargos quedan.`)) return;
    setError(null);
    try {
      await send(`/api/admin/suppliers/${supplier.id}`, "DELETE");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    }
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={() => setEditing("nuevo")}
        className="w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink"
      >
        + Nuevo proveedor
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {error}
        </p>
      )}
      <ul className="mt-5 flex flex-col gap-3">
        {suppliers.map((s) => (
          <li
            key={s.id}
            className="rounded-2xl border border-brand-yellow/15 p-4"
          >
            <h2 className="font-display text-lg font-bold text-brand-cream">
              {s.name}
            </h2>
            <p className="text-sm text-brand-cream/70">
              {s.phone ?? "Falta el teléfono"} ·{" "}
              {countLabel(
                products.filter((p) => s.productIds.includes(p.id)).length,
                "producto"
              )}
            </p>
            {s.note && (
              <p className="mt-1 text-sm text-brand-cream/70">{s.note}</p>
            )}
            <div className="mt-3 flex gap-5 text-sm font-semibold">
              <button
                type="button"
                onClick={() => setEditing(s.id)}
                className="text-brand-yellow hover:underline"
              >
                Cambiar
              </button>
              <button
                type="button"
                onClick={() => remove(s)}
                className="text-brand-red hover:underline"
              >
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
