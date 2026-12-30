"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import OfferForm from "@/components/admin/OfferForm";
import { businessDay, formatShortDay } from "@/lib/business-day";
import { promoLabel } from "@/lib/price";
import { countLabel } from "@/lib/quantity";
import { send } from "@/lib/send";
import { Offer, Product } from "@/types";

const MAX_NAMES = 4;

/** Cuándo vale una oferta con fechas; null si no tiene. */
function datesNote({ startsOn, endsOn }: Offer): string | null {
  const today = businessDay();
  if (endsOn && endsOn < today) return `Terminó el ${formatShortDay(endsOn)}`;
  const until = endsOn ? `hasta el ${formatShortDay(endsOn)}` : "";
  if (startsOn && startsOn > today) {
    return `Empieza el ${formatShortDay(startsOn)}${until && `, ${until}`}`;
  }
  return until ? `Vale ${until}` : null;
}

export default function OfferManager({
  offers,
  products,
}: {
  offers: Offer[];
  products: Product[];
}) {
  const router = useRouter();
  // "nueva" o el id de la que se está cambiando.
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await action();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <OfferForm
        key={editing}
        offer={offers.find((o) => o.id === editing)}
        products={products}
        onDone={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => setEditing("nueva")}
        className="w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink"
      >
        + Nueva oferta
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {error}
        </p>
      )}
      {offers.length === 0 ? (
        <p className="mt-8 text-center text-brand-cream/60">
          Todavía no armaste ninguna oferta.
        </p>
      ) : (
        <ul className="mt-5 flex flex-col gap-3">
          {offers.map((offer) => {
            const names = products
              .filter((p) => offer.productIds.includes(p.id))
              .map((p) => p.name);
            const label = promoLabel(offer.promo);
            return (
              <li
                key={offer.id}
                className={`rounded-2xl border p-4 ${
                  offer.active
                    ? "border-brand-yellow/40"
                    : "border-brand-cream/15"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2
                    className={`font-display text-2xl font-extrabold ${
                      offer.active ? "text-brand-red" : "text-brand-cream/50"
                    }`}
                  >
                    {label}
                  </h2>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={offer.active}
                    aria-label={`Oferta ${label}`}
                    disabled={saving}
                    onClick={() =>
                      run(() =>
                        send(`/api/admin/offers/${offer.id}`, "PATCH", {
                          active: !offer.active,
                        })
                      )
                    }
                    className={`rounded-full px-4 py-2 text-sm font-bold ${
                      offer.active
                        ? "bg-green-600 text-white"
                        : "bg-brand-cream/10 text-brand-cream/70"
                    }`}
                  >
                    {offer.active ? "Prendida" : "Apagada"}
                  </button>
                </div>
                {datesNote(offer) && (
                  <p className="mt-1 text-sm font-semibold text-brand-yellow">
                    {datesNote(offer)}
                  </p>
                )}
                <p className="mt-2 text-sm text-brand-cream/80">
                  {countLabel(names.length, "producto")}
                  {names.length > 0 &&
                    `: ${names.slice(0, MAX_NAMES).join(", ")}${
                      names.length > MAX_NAMES
                        ? ` y ${names.length - MAX_NAMES} más`
                        : ""
                    }`}
                </p>
                <div className="mt-3 flex gap-5 text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => setEditing(offer.id)}
                    className="text-brand-yellow hover:underline"
                  >
                    Cambiar
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      if (confirm(`¿Eliminar la oferta ${label}?`)) {
                        run(() =>
                          send(`/api/admin/offers/${offer.id}`, "DELETE")
                        );
                      }
                    }}
                    className="text-brand-red hover:underline"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
