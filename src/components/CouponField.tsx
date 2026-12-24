"use client";

import { useState } from "react";
import { couponLabel, formatCurrency } from "@/lib/price";
import { CouponTerms } from "@/types";

/** Para escribir un cupón y ver cuánto descuenta del carrito. */
export default function CouponField({
  coupon,
  discount,
  missing,
  onChange,
}: {
  coupon: CouponTerms | null;
  discount: number;
  missing: number; // lo que falta para la compra mínima
  onChange: (coupon: CouponTerms | null) => void;
}) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function apply() {
    if (!code.trim()) return;
    setChecking(true);
    setError(null);
    try {
      const res = await fetch("/api/cupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      }).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (!res?.ok) {
        setError(data?.error ?? "No hay conexión. Probá de nuevo.");
        return;
      }
      setCode("");
      onChange(data.coupon);
    } finally {
      setChecking(false);
    }
  }

  if (coupon) {
    return (
      <div className="rounded-lg border border-brand-yellow/40 bg-brand-yellow/10 px-4 py-3 text-sm text-brand-cream">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold">
            Cupón {coupon.code}: {couponLabel(coupon)}
          </p>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="shrink-0 font-semibold text-brand-red"
          >
            Quitar
          </button>
        </div>
        <p role="status" className="mt-1 text-brand-cream/80">
          {discount > 0
            ? `Ahorrás ${formatCurrency(discount)}. No se suma con ofertas ni con el precio mayorista.`
            : missing > 0
              ? `Te faltan ${formatCurrency(missing)} para usarlo, sin contar ofertas ni precio mayorista.`
              : "Todo tu carrito ya tiene oferta o precio mayorista, y el cupón no se suma."}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            // Enter prueba el cupón, no manda el pedido.
            e.preventDefault();
            apply();
          }}
          maxLength={40}
          autoCapitalize="characters"
          autoComplete="off"
          aria-label="Cupón de descuento"
          placeholder="¿Tenés un cupón?"
          className="min-w-0 flex-1 rounded-lg border border-brand-yellow/20 bg-brand-black-soft px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none"
        />
        <button
          type="button"
          disabled={checking}
          onClick={apply}
          className="rounded-lg border border-brand-yellow/40 px-4 font-semibold text-brand-yellow disabled:opacity-60"
        >
          Usar
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-sm text-brand-red">
          {error}
        </p>
      )}
    </div>
  );
}
