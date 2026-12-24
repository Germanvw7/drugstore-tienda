"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import BannerForm from "@/components/admin/BannerForm";
import { businessDay, formatShortDay } from "@/lib/business-day";
import { send } from "@/lib/send";
import { Banner } from "@/types";

function datesNote({ startsOn, endsOn }: Banner): string | null {
  const today = businessDay();
  if (endsOn && endsOn < today) return `Terminó el ${formatShortDay(endsOn)}`;
  if (startsOn && startsOn > today) {
    return `Empieza el ${formatShortDay(startsOn)}`;
  }
  return endsOn ? `Se ve hasta el ${formatShortDay(endsOn)}` : null;
}

export default function BannerManager({
  banners,
  links,
}: {
  banners: Banner[];
  links: { href: string; label: string }[];
}) {
  const router = useRouter();
  // "nuevo" o el id del que se está cambiando.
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
      <BannerForm
        banner={banners.find((b) => b.id === editing)}
        links={links}
        onDone={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => setEditing("nuevo")}
        className="w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink"
      >
        + Nuevo cartel
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {error}
        </p>
      )}
      {banners.length === 0 && (
        <p className="mt-8 text-center text-brand-cream/60">
          Todavía no hay carteles.
        </p>
      )}
      <ul className="mt-5 flex flex-col gap-3">
        {banners.map((banner) => {
          const { id, title, text, image, link, active } = banner;
          const url = `/api/admin/banners/${id}`;
          return (
            <li
              key={id}
              className={`rounded-2xl border p-4 ${
                active ? "border-brand-yellow/40" : "border-brand-cream/15"
              }`}
            >
              <div className="flex items-start gap-3">
                {image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt=""
                    className="h-16 w-24 shrink-0 rounded-lg object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="break-words font-display text-lg font-bold text-brand-cream">
                    {title}
                  </h2>
                  {text && (
                    <p className="text-sm text-brand-cream/70">{text}</p>
                  )}
                </div>
              </div>
              <p className="mt-2 text-sm text-brand-cream/60">
                {[
                  link
                    ? `Abre ${links.find((l) => l.href === link)?.label}`
                    : "No abre nada",
                  datesNote(banner),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              <div className="mt-3 flex items-center gap-5 text-sm font-semibold">
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  aria-label={`Cartel ${title}`}
                  disabled={saving}
                  onClick={() =>
                    run(() => send(url, "PATCH", { active: !active }))
                  }
                  className={`rounded-full px-4 py-2 font-bold ${
                    active
                      ? "bg-green-600 text-white"
                      : "bg-brand-cream/10 text-brand-cream/70"
                  }`}
                >
                  {active ? "Prendido" : "Apagado"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(id)}
                  className="text-brand-yellow hover:underline"
                >
                  Cambiar
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (confirm(`¿Eliminar el cartel “${title}”?`)) {
                      run(() => send(url, "DELETE"));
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
    </div>
  );
}
