"use client";

import { useRouter } from "next/navigation";

export default function SearchForm() {
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const term = String(new FormData(e.currentTarget).get("buscar")).trim();
    router.push(
      term ? `/productos?buscar=${encodeURIComponent(term)}` : "/productos"
    );
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="mx-auto flex max-w-6xl gap-2 px-4 pb-3"
    >
      <input
        type="search"
        name="buscar"
        placeholder="¿Qué estás buscando?"
        aria-label="Buscar productos"
        className="min-w-0 flex-1 rounded-full border border-brand-yellow/30 bg-brand-black-soft px-4 py-2 text-brand-cream placeholder:text-brand-cream/50 focus:border-brand-yellow focus:outline-none"
      />
      <button
        type="submit"
        className="rounded-full bg-brand-yellow px-5 py-2 font-display font-bold text-brand-ink"
      >
        Buscar
      </button>
    </form>
  );
}
