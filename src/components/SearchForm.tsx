"use client";

import { useRouter } from "next/navigation";
import { SearchIcon } from "@/components/icons";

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
      className="mx-auto max-w-6xl px-4 pb-2.5"
    >
      <div className="relative">
        <input
          type="search"
          name="buscar"
          placeholder="¿Qué estás buscando?"
          aria-label="Buscar productos"
          className="w-full rounded-full border border-brand-yellow/30 bg-brand-black-soft py-2.5 pl-4 pr-14 text-brand-cream placeholder:text-brand-cream/50 focus:border-brand-yellow focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Buscar"
          className="absolute inset-y-1 right-1 flex w-11 items-center justify-center rounded-full bg-brand-yellow text-brand-ink"
        >
          <SearchIcon />
        </button>
      </div>
    </form>
  );
}
