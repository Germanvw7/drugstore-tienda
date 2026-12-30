"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { categories } from "@/data/categories";
import { StoreId, stores } from "@/data/stores";
import { shrinkPhoto, uploadPhoto } from "@/lib/upload-photo";
import ScanButton from "@/components/ScanButton";
import { AdminProduct } from "@/types";

export default function ProductForm({
  product,
  defaultCategory = categories[0].slug,
}: {
  product?: AdminProduct;
  defaultCategory?: string;
}) {
  const router = useRouter();
  const isEdit = Boolean(product);

  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState(
    product?.category ?? defaultCategory
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [unit, setUnit] = useState(product?.unit ?? "unidad");
  const [retailPrice, setRetailPrice] = useState(
    product && product.retailPrice > 0 ? String(product.retailPrice) : ""
  );
  const [wholesalePrice, setWholesalePrice] = useState(
    product?.wholesalePrice !== undefined ? String(product.wholesalePrice) : ""
  );
  const [wholesaleMinQty, setWholesaleMinQty] = useState(
    product?.wholesaleMinQty !== undefined
      ? String(product.wholesaleMinQty)
      : ""
  );
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [onSale, setOnSale] = useState(product?.onSale ?? false);
  const [originalPrice, setOriginalPrice] = useState(
    product?.originalPrice !== undefined ? String(product.originalPrice) : ""
  );
  const [active, setActive] = useState(product?.active ?? true);
  const [alcohol, setAlcohol] = useState(product?.alcohol ?? false);
  const [countByBox, setCountByBox] = useState(product?.countByBox ?? false);
  const [unitsPerBox, setUnitsPerBox] = useState(
    String(product?.unitsPerBox ?? "")
  );
  const [barcodes, setBarcodes] = useState(product?.barcodes.join(", ") ?? "");
  const [initialStock, setInitialStock] = useState<
    Partial<Record<StoreId, string>>
  >({});

  // undefined = sin cambios, null = quitarla
  const [photo, setPhoto] = useState<Blob | null | undefined>(undefined);
  const [preview, setPreview] = useState(product?.image);
  // Si el producto se creó pero falló la foto, reintentar no crea otro.
  const [savedId, setSavedId] = useState(product?.id);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const small = await shrinkPhoto(file);
      setPhoto(small);
      setPreview(URL.createObjectURL(small));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      input.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const payload = {
      name,
      category,
      description,
      unit,
      retailPrice: Number(retailPrice),
      wholesalePrice:
        wholesalePrice === "" ? undefined : Number(wholesalePrice),
      wholesaleMinQty:
        wholesaleMinQty === "" ? undefined : Number(wholesaleMinQty),
      featured,
      onSale,
      originalPrice: originalPrice === "" ? undefined : Number(originalPrice),
      active,
      alcohol,
      barcodes: barcodes.split(/[\s,;]+/).filter(Boolean),
      unitsPerBox: countByBox ? Number(unitsPerBox) : null,
      initialStock: isEdit
        ? undefined
        : stores.flatMap((s) =>
            initialStock[s.id]
              ? [
                  {
                    storeId: s.id,
                    quantity:
                      Number(initialStock[s.id]) *
                      (countByBox ? Number(unitsPerBox) : 1),
                  },
                ]
              : []
          ),
    };

    try {
      const res = await fetch(
        savedId ? `/api/admin/products/${savedId}` : "/api/admin/products",
        {
          method: savedId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? "No se pudo guardar el producto.");
      }
      const id: string = data.product.id;
      setSavedId(id);
      if (photo) {
        await uploadPhoto(id, photo);
      } else if (photo === null) {
        const removed = await fetch(`/api/admin/products/${id}/photo`, {
          method: "DELETE",
        });
        if (!removed.ok) throw new Error("No se pudo quitar la foto.");
      }

      router.push("/admin/productos");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-w-xl flex-col gap-4 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-6"
    >
      <div>
        <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
          Nombre
        </label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-black text-center text-xs text-brand-cream/50">
          {preview ? (
            <Image
              src={preview}
              alt="Foto del producto"
              fill
              unoptimized
              className="object-cover"
            />
          ) : (
            "Sin foto"
          )}
        </div>
        <div className="flex flex-col items-start gap-2">
          <label className="cursor-pointer rounded-full border border-brand-yellow/40 px-4 py-2 text-sm font-semibold text-brand-yellow focus-within:border-brand-yellow">
            {preview ? "Cambiar foto" : "Agregar foto"}
            <input
              type="file"
              accept="image/*"
              onChange={handlePhoto}
              className="sr-only"
            />
          </label>
          {preview && (
            <button
              type="button"
              onClick={() => {
                setPhoto(null);
                setPreview(undefined);
              }}
              className="text-sm text-brand-red"
            >
              Quitar foto
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
            Categoría
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
            Unidad
          </label>
          <input
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="unidad, kg, pack x6..."
            className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
          Descripción
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="barcodes"
          className="mb-1 block text-sm font-semibold text-brand-cream/80"
        >
          Código de barras
        </label>
        <div className="flex gap-2">
          <input
            id="barcodes"
            value={barcodes}
            onChange={(e) => setBarcodes(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Opcional"
            className="w-full min-w-0 rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
          />
          <ScanButton
            onCode={(code) =>
              setBarcodes((v) =>
                v.includes(code)
                  ? v
                  : [v.trim(), code].filter(Boolean).join(", ")
              )
            }
          />
        </div>
        <p className="mt-1 text-xs text-brand-cream/50">
          Si cada gusto tiene el suyo, escanealos todos.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
            Precio minorista
          </label>
          <input
            required
            type="number"
            min={0}
            step="0.01"
            value={retailPrice}
            onChange={(e) => setRetailPrice(e.target.value)}
            className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
            Precio mayorista
          </label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={wholesalePrice}
            onChange={(e) => setWholesalePrice(e.target.value)}
            placeholder="Opcional"
            className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
            Cant. mínima mayorista
          </label>
          <input
            type="number"
            min={1}
            step="1"
            value={wholesaleMinQty}
            onChange={(e) => setWholesaleMinQty(e.target.value)}
            placeholder="Opcional"
            className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
          />
        </div>
      </div>

      <fieldset className="rounded-lg border border-brand-yellow/20 p-4">
        <legend className="px-1 text-sm font-semibold text-brand-cream/80">
          ¿Cómo cuentan el stock?
        </legend>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-brand-cream">
          {[false, true].map((byBox) => (
            <label key={String(byBox)} className="flex items-center gap-2">
              <input
                type="radio"
                name="countByBox"
                checked={countByBox === byBox}
                onChange={() => setCountByBox(byBox)}
                className="h-4 w-4 accent-brand-yellow"
              />
              {byBox ? "Por cajas" : "Por unidades"}
            </label>
          ))}
        </div>
        {countByBox && (
          <label className="mt-3 block text-sm text-brand-cream/80">
            ¿Cuántas unidades trae cada caja?
            <input
              required
              type="number"
              inputMode="decimal"
              min={0.001}
              step="any"
              value={unitsPerBox}
              onChange={(e) => setUnitsPerBox(e.target.value)}
              className="mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none"
            />
            <span className="mt-1 block text-xs text-brand-cream/50">
              Si se vende la caja entera, poné 1.
            </span>
          </label>
        )}
      </fieldset>

      {!isEdit && (
        <fieldset className="rounded-lg border border-brand-yellow/20 p-4">
          <legend className="px-1 text-sm font-semibold text-brand-cream/80">
            {countByBox ? "¿Cuántas cajas hay ahora?" : "¿Cuántos hay ahora?"}
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {stores.map((s) => (
              <label key={s.id} className="text-sm text-brand-cream/80">
                {s.address}
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={initialStock[s.id] ?? ""}
                  onChange={(e) =>
                    setInitialStock((v) => ({ ...v, [s.id]: e.target.value }))
                  }
                  placeholder="Sin contar"
                  className="mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
                />
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-brand-cream/50">
            Si lo dejás vacío queda “sin contar” y lo cargás después en Stock.
          </p>
        </fieldset>
      )}

      <div className="rounded-lg border border-brand-red/30 bg-brand-red/5 p-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-brand-cream">
          <input
            type="checkbox"
            checked={onSale}
            onChange={(e) => setOnSale(e.target.checked)}
            className="h-4 w-4 accent-brand-red"
          />
          🔥 Marcar como oferta
        </label>
        <p className="mt-1 text-xs text-brand-cream/50">
          Aparece en la página de Ofertas y en el bloque de ofertas del Inicio.
          Si cargás un precio anterior, se muestra tachado junto al descuento.
        </p>
        <div className="mt-3 max-w-[220px]">
          <label className="mb-1 block text-sm font-semibold text-brand-cream/80">
            Precio anterior
          </label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
            placeholder="Opcional"
            className="w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
          />
          {originalPrice !== "" &&
            Number(originalPrice) > Number(retailPrice || 0) &&
            Number(retailPrice) > 0 && (
              <p className="mt-1 text-xs text-brand-red">
                {Math.round(
                  (1 - Number(retailPrice) / Number(originalPrice)) * 100
                )}
                % OFF
              </p>
            )}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <label className="flex items-center gap-2 text-sm text-brand-cream/80">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 accent-brand-yellow"
          />
          Destacado en Inicio
        </label>
        <label className="flex items-center gap-2 text-sm text-brand-cream/80">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="h-4 w-4 accent-brand-yellow"
          />
          Visible en la tienda
        </label>
        <label className="flex items-center gap-2 text-sm text-brand-cream/80">
          <input
            type="checkbox"
            checked={alcohol}
            onChange={(e) => setAlcohol(e.target.checked)}
            className="h-4 w-4 accent-brand-yellow"
          />
          Tiene alcohol (+18)
        </label>
      </div>

      {error && <p className="text-sm text-brand-red">{error}</p>}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-brand-yellow px-6 py-2.5 font-display font-bold text-brand-ink disabled:opacity-60"
        >
          {submitting
            ? "Guardando..."
            : isEdit
              ? "Guardar cambios"
              : "Crear producto"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/productos")}
          className="rounded-full border border-brand-cream/20 px-6 py-2.5 font-semibold text-brand-cream/80 hover:border-brand-cream/40"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
