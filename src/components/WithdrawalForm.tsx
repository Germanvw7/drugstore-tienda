"use client";

import { useState } from "react";

const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none";
const labelClass = "text-sm font-semibold text-brand-cream/80";

export default function WithdrawalForm({ orderId }: { orderId: string }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setSaving(true);
    setError(null);
    const res = await fetch("/api/arrepentimiento", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (res?.ok) setCode(data.code);
    else setError(data?.error ?? "No hay conexión. Probá de nuevo.");
    setSaving(false);
  }

  if (code) {
    return (
      <div
        role="status"
        className="mt-6 rounded-2xl border border-brand-yellow/40 bg-brand-yellow/10 p-5 text-brand-cream"
      >
        <p className="font-semibold">Recibimos tu solicitud. Tu código es:</p>
        <p className="mt-2 font-display text-3xl font-extrabold tracking-widest text-brand-yellow">
          {code}
        </p>
        <p className="mt-2 text-sm">
          Guardalo, por ejemplo con una captura. Te vamos a escribir o llamar
          para resolverlo.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
      <label className={labelClass}>
        Número de pedido
        <input
          name="orderId"
          required
          maxLength={40}
          defaultValue={orderId}
          autoComplete="off"
          className={inputClass}
        />
        <span className="mt-1 block text-xs font-normal text-brand-cream/60">
          Está en Mis pedidos, al abrir el pedido.
        </span>
      </label>
      <label className={labelClass}>
        Nombre y apellido
        <input
          name="name"
          required
          maxLength={80}
          autoComplete="name"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Teléfono
        <input
          name="phone"
          type="tel"
          required
          maxLength={30}
          autoComplete="tel"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Comentario (opcional)
        <textarea name="note" rows={3} maxLength={500} className={inputClass} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-brand-red">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-60"
      >
        {saving ? "Enviando..." : "Quiero cancelar la compra"}
      </button>
    </form>
  );
}
