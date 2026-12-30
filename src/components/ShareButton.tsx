"use client";

import { useState } from "react";

/** Abre el menú de compartir del teléfono o, si no hay, copia el enlace. */
export default function ShareButton({ title }: { title: string }) {
  const [message, setMessage] = useState<string | null>(null);

  async function handleShare() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Enlace copiado");
      }
    } catch (err) {
      // Cerrar el menú sin elegir nada no es una falla.
      if ((err as Error).name !== "AbortError") {
        setMessage("No se pudo compartir");
      }
    }
  }

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handleShare}
        className="rounded-full border border-brand-yellow/30 px-5 py-2 text-sm font-bold text-brand-cream hover:border-brand-yellow"
      >
        Compartir
      </button>
      <span role="status" className="text-sm text-brand-cream/70">
        {message}
      </span>
    </div>
  );
}
