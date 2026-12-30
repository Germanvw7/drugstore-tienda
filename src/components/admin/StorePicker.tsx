"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { StoreId, stores } from "@/data/stores";
import { ADMIN_STORE_COOKIE } from "@/lib/admin-store-cookie";

const ONE_YEAR = 60 * 60 * 24 * 365;

function rememberStore(id: StoreId) {
  document.cookie = `${ADMIN_STORE_COOKIE}=${id}; path=/admin; max-age=${ONE_YEAR}; samesite=lax`;
}

/** Elige el local con el que se trabaja; queda recordado en el dispositivo. */
export default function StorePicker({ current }: { current: StoreId }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label="Local"
      className="mt-4 flex w-fit max-w-full flex-wrap gap-1 rounded-2xl border border-brand-yellow/30 p-1"
    >
      {stores.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-pressed={s.id === current}
          disabled={pending}
          onClick={() => {
            rememberStore(s.id);
            startTransition(() => router.refresh());
          }}
          className={`rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-60 ${
            s.id === current
              ? "bg-brand-yellow text-brand-ink"
              : "text-brand-cream/80 hover:text-brand-cream"
          }`}
        >
          📍 {s.address}
        </button>
      ))}
    </div>
  );
}
