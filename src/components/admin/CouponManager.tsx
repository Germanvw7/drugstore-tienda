"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { businessDay, formatShortDay } from "@/lib/business-day";
import { couponLabel, formatCurrency } from "@/lib/price";
import { countLabel } from "@/lib/quantity";
import { send } from "@/lib/send";
import { Coupon } from "@/types";

const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none";
const labelClass = "text-sm font-semibold text-brand-cream/80";
const empty = {
  code: "",
  kind: "percent",
  value: "",
  minTotal: "",
  maxUses: "",
  endsOn: "",
  firstOnly: false,
};

/** "Vale hasta el lun 28/12 · Desde $ 5.000 · Primera compra". */
function conditions(coupon: Coupon): string {
  const { endsOn, minTotal, firstOnly, maxUses } = coupon;
  return [
    endsOn &&
      (endsOn < businessDay()
        ? `Venció el ${formatShortDay(endsOn)}`
        : `Vale hasta el ${formatShortDay(endsOn)}`),
    minTotal > 0 && `Desde ${formatCurrency(minTotal)}`,
    firstOnly && "Solo primera compra",
    maxUses && `Hasta ${countLabel(maxUses, "uso")}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function CouponManager({ coupons }: { coupons: Coupon[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const edit =
    (field: keyof typeof empty) => (e: { target: { value: string } }) =>
      setDraft((d) => ({ ...d, [field]: e.target.value }));

  async function run(action: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await action();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setSaving(false);
    }
  }

  const number = (text: string) => (text === "" ? undefined : Number(text));

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await send("/api/admin/coupons", "POST", {
              code: draft.code,
              [draft.kind]: Number(draft.value),
              minTotal: number(draft.minTotal),
              maxUses: number(draft.maxUses),
              endsOn: draft.endsOn || undefined,
              firstOnly: draft.firstOnly,
            });
            setDraft(empty);
          });
        }}
        className="mt-5 grid grid-cols-2 gap-4 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5"
      >
        <label className={`${labelClass} col-span-2`}>
          Código
          <input
            required
            maxLength={20}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="HOLA10"
            value={draft.code}
            onChange={edit("code")}
            className={`${inputClass} uppercase placeholder:text-brand-cream/40`}
          />
        </label>
        <label className={labelClass}>
          Descuenta
          <select
            value={draft.kind}
            onChange={edit("kind")}
            className={inputClass}
          >
            <option value="percent">Un porcentaje</option>
            <option value="amount">Pesos</option>
          </select>
        </label>
        <label className={labelClass}>
          {draft.kind === "percent" ? "Cuánto (%)" : "Cuánto ($)"}
          <input
            required
            type="number"
            inputMode="numeric"
            min={1}
            max={draft.kind === "percent" ? 90 : undefined}
            value={draft.value}
            onChange={edit("value")}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Compra mínima ($)
          <input
            required={draft.kind === "amount"}
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Sin mínimo"
            value={draft.minTotal}
            onChange={edit("minTotal")}
            className={`${inputClass} placeholder:text-brand-cream/40`}
          />
        </label>
        <label className={labelClass}>
          Cuántas veces en total
          <input
            type="number"
            inputMode="numeric"
            min={1}
            placeholder="Sin límite"
            value={draft.maxUses}
            onChange={edit("maxUses")}
            className={`${inputClass} placeholder:text-brand-cream/40`}
          />
        </label>
        <label className={`${labelClass} col-span-2`}>
          Hasta (opcional, ese día incluido)
          <input
            type="date"
            min={businessDay()}
            value={draft.endsOn}
            onChange={edit("endsOn")}
            className={`${inputClass} scheme-dark light:scheme-light`}
          />
        </label>
        <label
          className={`${labelClass} col-span-2 flex items-center gap-3 py-1`}
        >
          <input
            type="checkbox"
            checked={draft.firstOnly}
            onChange={(e) =>
              setDraft((d) => ({ ...d, firstOnly: e.target.checked }))
            }
            className="h-5 w-5 accent-brand-yellow"
          />
          Solo para la primera compra
        </label>
        {error && (
          <p role="alert" className="col-span-2 text-sm text-brand-red">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={saving}
          className="col-span-2 rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-40"
        >
          Crear cupón
        </button>
      </form>

      {coupons.length === 0 ? (
        <p className="mt-8 text-center text-brand-cream/60">
          Todavía no creaste ningún cupón.
        </p>
      ) : (
        <ul className="mt-5 flex flex-col gap-3">
          {coupons.map((coupon) => {
            const { code, active, uses, discounted } = coupon;
            const url = `/api/admin/coupons/${encodeURIComponent(code)}`;
            return (
              <li
                key={code}
                className={`rounded-2xl border p-4 ${
                  active ? "border-brand-yellow/40" : "border-brand-cream/15"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2
                    className={`min-w-0 break-words font-display text-xl font-extrabold ${
                      active ? "text-brand-yellow" : "text-brand-cream/50"
                    }`}
                  >
                    {code}
                  </h2>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={active}
                    aria-label={`Cupón ${code}`}
                    disabled={saving}
                    onClick={() =>
                      run(() => send(url, "PATCH", { active: !active }))
                    }
                    className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${
                      active
                        ? "bg-green-600 text-white"
                        : "bg-brand-cream/10 text-brand-cream/70"
                    }`}
                  >
                    {active ? "Prendido" : "Apagado"}
                  </button>
                </div>
                <p className="font-semibold text-brand-cream">
                  {couponLabel(coupon)}
                </p>
                <p className="text-sm text-brand-cream/70">
                  {conditions(coupon)}
                </p>
                <p className="mt-2 text-sm text-brand-cream/80">
                  {uses === 0
                    ? "Todavía no lo usó nadie."
                    : `${countLabel(uses, "uso")}: ${formatCurrency(discounted)} descontados.`}
                </p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (confirm(`¿Eliminar el cupón ${code}?`)) {
                      run(() => send(url, "DELETE"));
                    }
                  }}
                  className="mt-2 text-sm font-semibold text-brand-red hover:underline"
                >
                  Eliminar
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
