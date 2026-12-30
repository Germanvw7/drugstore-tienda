"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { storeAddress } from "@/data/stores";
import { formatDateTime } from "@/lib/business-day";
import { countLabel } from "@/lib/quantity";
import { send } from "@/lib/send";
import { backInStockMessage, whatsappLink } from "@/lib/whatsapp";
import { WaitedProduct } from "@/types";

export default function WaitedProducts({
  products,
  origin,
}: {
  products: WaitedProduct[];
  origin: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function remove(id: string) {
    setError(null);
    try {
      await send(`/api/admin/stock-requests/${id}`, "DELETE");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    }
  }

  if (products.length === 0) {
    return (
      <p className="mt-8 text-brand-cream/60">
        Por ahora nadie está esperando un producto.
      </p>
    );
  }
  return (
    <>
      {error && (
        <p role="alert" className="mt-4 text-sm text-brand-red">
          {error}
        </p>
      )}
      <ul className="mt-6 flex flex-col gap-4">
        {products.map((p) => (
          <li
            key={p.productId}
            className="rounded-2xl border border-brand-yellow/15 p-4"
          >
            <h2 className="font-display text-lg font-bold text-brand-cream">
              {p.name}
            </h2>
            <p className="text-sm text-brand-cream/70">
              {p.requests.length === 1
                ? "Lo espera 1 cliente"
                : `Lo esperan ${countLabel(p.requests.length, "cliente")}`}
            </p>
            <ul className="mt-2 divide-y divide-brand-yellow/10 text-sm">
              {p.requests.map((r) => (
                <li key={r.id} className="flex items-center gap-4 py-3">
                  <span className="min-w-0 flex-1 text-brand-cream">
                    {r.phone}
                    <span className="block text-xs text-brand-cream/60">
                      {formatDateTime(r.createdAt)} ·{" "}
                      {r.storeId ? storeAddress(r.storeId) : "Cualquier local"}
                    </span>
                  </span>
                  {r.available ? (
                    <a
                      href={
                        whatsappLink(
                          r.phone,
                          backInStockMessage(
                            p.name,
                            `${origin}/productos/${p.slug}`
                          )
                        ) ?? undefined
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-green-500 px-3 py-1.5 font-semibold text-green-400 light:border-green-700 light:text-green-700"
                    >
                      Ya hay: avisarle
                    </a>
                  ) : (
                    <span className="text-brand-cream/60">Sin stock</span>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(r.id)}
                    aria-label={`Quitar a ${r.phone}`}
                    className="font-semibold text-brand-red hover:underline"
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
