"use client";

import { useState } from "react";
import { useMyOrders } from "@/lib/my-orders";
import { send } from "@/lib/send";
import { useShop } from "@/lib/shop-store";

/** Para un producto agotado: deja un teléfono y el local le escribe. */
export default function NotifyMe({ productId }: { productId: string }) {
  const { storeId } = useShop();
  const { customer } = useMyOrders();
  const [typed, setTyped] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const phone = typed ?? customer.phone;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError(null);
    try {
      await send("/api/avisame", "POST", { productId, storeId, phone });
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <p
        role="status"
        className="rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white"
      >
        Listo. Cuando vuelva te escribimos por WhatsApp.
      </p>
    );
  }
  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-brand-yellow/30 p-4"
    >
      <label className="block text-sm font-semibold text-brand-cream">
        ¿Te avisamos cuando haya?
        <input
          required
          type="tel"
          autoComplete="tel"
          maxLength={30}
          value={phone}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Tu WhatsApp"
          className="mt-2 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-base font-normal text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
        />
      </label>
      {error && (
        <p role="alert" className="mt-2 text-sm text-brand-red">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={state === "sending"}
        className="mt-3 w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-50"
      >
        Avisame
      </button>
      <p className="mt-2 text-xs text-brand-cream/60">
        Usamos tu teléfono solo para este aviso.
      </p>
    </form>
  );
}
