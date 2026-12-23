"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Product } from "@/types";
import QuickPhotoButton from "@/components/admin/QuickPhotoButton";
import QuickPriceForm from "@/components/admin/QuickPriceForm";
import { formatCurrency } from "@/lib/price";
import { categories } from "@/data/categories";

export default function AdminProductsTable({
  products,
}: {
  products: Product[];
}) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(product: Product) {
    if (
      !confirm(`¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`)
    ) {
      return;
    }
    setDeletingId(product.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("No se pudo eliminar el producto.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setDeletingId(null);
    }
  }

  async function toggleActive(product: Product) {
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: product.name,
          category: product.category,
          description: product.description,
          unit: product.unit,
          retailPrice: product.retailPrice,
          wholesalePrice: product.wholesalePrice,
          wholesaleMinQty: product.wholesaleMinQty,
          featured: product.featured,
          onSale: product.onSale,
          originalPrice: product.originalPrice,
          active: !product.active,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "No se pudo actualizar el producto.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    }
  }

  if (products.length === 0) {
    return (
      <p className="mt-8 text-brand-cream/60">Todavía no cargaste productos.</p>
    );
  }

  return (
    <div className="mt-6">
      <p className="mb-3 text-sm text-brand-cream/60">
        Tocá el dibujo de un producto para sacarle o elegir la foto.
      </p>
      {error && (
        <p
          role="alert"
          className="sticky top-2 z-10 mb-3 rounded-lg bg-brand-red px-3 py-2 text-sm font-semibold text-white"
        >
          {error}
        </p>
      )}
      <div className="scrollbar-thin overflow-x-auto rounded-2xl border border-brand-yellow/15">
        <table className="w-full max-md:block md:min-w-[720px] text-left text-sm">
          <thead className="max-md:hidden bg-brand-black-soft text-brand-cream/60">
            <tr>
              <th className="px-4 py-3 font-semibold">Producto</th>
              <th className="px-4 py-3 font-semibold">Categoría</th>
              <th className="px-4 py-3 font-semibold">Precio</th>
              <th className="px-4 py-3 font-semibold">Mayorista</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="max-md:block">
            {products.map((p) => {
              const category = categories.find((c) => c.slug === p.category);
              return (
                <tr
                  key={p.id}
                  className={`border-t border-brand-yellow/10 max-md:flex max-md:flex-wrap max-md:items-center max-md:py-2 ${
                    !p.active && p.retailPrice > 0 ? "opacity-50" : ""
                  }`}
                >
                  <td className="px-4 py-3 max-md:w-full max-md:py-1">
                    <div className="flex items-center gap-3">
                      <QuickPhotoButton product={p} onError={setError} />
                      <div>
                        <p className="font-semibold text-brand-cream">
                          {p.name}
                        </p>
                        <span className="flex gap-2">
                          {p.featured && (
                            <span className="text-xs text-brand-yellow">
                              Destacado
                            </span>
                          )}
                          {p.onSale && (
                            <span className="text-xs text-brand-red">
                              🔥 Oferta
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 max-md:py-1 text-brand-cream/70">
                    {category
                      ? `${category.emoji} ${category.name}`
                      : p.category}
                  </td>
                  <td className="px-4 py-3 max-md:py-1 text-brand-cream/70">
                    {p.retailPrice > 0 ? (
                      `${formatCurrency(p.retailPrice)} / ${p.unit}`
                    ) : (
                      <QuickPriceForm product={p} />
                    )}
                  </td>
                  <td className="px-4 py-3 text-brand-cream/70 max-md:hidden">
                    {p.wholesalePrice
                      ? `${formatCurrency(p.wholesalePrice)} (min. ${p.wholesaleMinQty})`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 max-md:py-1">
                    <button
                      onClick={() => toggleActive(p)}
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        p.active
                          ? "bg-green-500/15 text-green-400 light:text-green-700"
                          : "bg-brand-cream/10 text-brand-cream/50"
                      }`}
                    >
                      {p.active ? "Visible" : "Oculto"}
                    </button>
                  </td>
                  <td className="px-4 py-3 max-md:py-1">
                    <div className="flex gap-3">
                      <Link
                        href={`/admin/productos/${p.id}`}
                        className="text-brand-yellow hover:underline"
                      >
                        Editar
                      </Link>
                      <button
                        onClick={() => handleDelete(p)}
                        disabled={deletingId === p.id}
                        className="text-brand-red hover:underline disabled:opacity-50"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
