"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/send";

const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2.5 text-brand-cream focus:border-brand-yellow focus:outline-none";

export default function StaffLoginForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await send("/api/equipo/login", "POST", { name, password });
      router.push("/equipo/pedidos");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-16 max-w-sm rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-6"
    >
      <h1 className="font-display text-2xl font-extrabold text-brand-yellow">
        Equipo Drugstore
      </h1>
      <p className="mt-1 text-sm text-brand-cream/60">
        Entrá para armar pedidos y cargar la mercadería que llega.
      </p>
      <label className="mt-5 block text-sm font-semibold text-brand-cream/80">
        Tu nombre
        <input
          required
          autoComplete="username"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className="mt-4 block text-sm font-semibold text-brand-cream/80">
        Tu clave
        <input
          required
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm text-brand-red">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="mt-5 w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-60"
      >
        {submitting ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
