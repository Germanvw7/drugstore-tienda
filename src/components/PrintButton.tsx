"use client";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full bg-brand-yellow px-5 py-2.5 font-display font-bold text-brand-ink"
    >
      Imprimir
    </button>
  );
}
