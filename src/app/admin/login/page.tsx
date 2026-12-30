"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Solo a pantallas del panel: un enlace ajeno no puede mandar a otro sitio.
  const requested = searchParams.get("next");
  const next = requested?.startsWith("/admin") ? requested : "/admin";

  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setError(data?.error ?? "No se pudo iniciar sesión.");
        setSubmitting(false);
        return;
      }

      router.push(next);
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-black px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-8"
      >
        <h1 className="font-display text-2xl font-extrabold text-brand-yellow">
          Panel de administración
        </h1>
        <p className="mt-1 text-sm text-brand-cream/60">
          Ingresá la contraseña para ver el stock, las ventas y los pedidos.
        </p>

        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Contraseña"
          className="mt-6 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
        />

        {error && <p className="mt-3 text-sm text-brand-red">{error}</p>}

        <button
          type="submit"
          disabled={submitting || !password}
          className="mt-5 w-full rounded-full bg-brand-yellow py-2.5 font-display font-bold text-brand-ink disabled:opacity-60"
        >
          {submitting ? "Ingresando..." : "Ingresar"}
        </button>
        <Link
          href="/equipo/entrar"
          className="mt-4 block text-center text-sm text-brand-cream/70 underline"
        >
          Soy empleado
        </Link>
      </form>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
