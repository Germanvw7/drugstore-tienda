"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/send";
import { DeliverySettings } from "@/types";

const inputClass =
  "w-full min-w-0 rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream placeholder:text-brand-cream/40 focus:border-brand-yellow focus:outline-none";
const labelClass = "text-sm font-semibold text-brand-cream/80";

export default function DeliveryForm({
  settings,
}: {
  settings: DeliverySettings;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(settings.enabled);
  const [fee, setFee] = useState(String(settings.fee));
  const [freeFrom, setFreeFrom] = useState(String(settings.freeFrom ?? ""));
  const [minTotal, setMinTotal] = useState(String(settings.minTotal || ""));
  const [zones, setZones] = useState(
    settings.zones.map((z, key) => ({ key, name: z.name, fee: String(z.fee) }))
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  function editZone(key: number, change: { name?: string; fee?: string }) {
    setZones((all) =>
      all.map((z) => (z.key === key ? { ...z, ...change } : z))
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await send("/api/admin/delivery", "PATCH", {
        enabled,
        fee: Number(fee),
        freeFrom: freeFrom === "" ? null : Number(freeFrom),
        minTotal: Number(minTotal),
        zones: zones.map((z) => ({ name: z.name, fee: Number(z.fee) })),
      });
      setMessage({ ok: true, text: "Guardado. Ya se ve en la tienda." });
      router.refresh();
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Ocurrió un error.",
      });
    } finally {
      setSaving(false);
    }
  }

  const price = (props: React.ComponentProps<"input">) => (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      {...props}
      className={inputClass}
    />
  );

  return (
    <form
      onSubmit={save}
      className="mt-6 flex flex-col gap-5 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5"
    >
      <label className="flex items-center gap-3 font-semibold text-brand-cream">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          className="h-5 w-5 accent-brand-yellow"
        />
        Hacemos envíos
      </label>
      {enabled && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <label className={labelClass}>
              Gratis desde ($)
              {price({
                min: 1,
                placeholder: "Nunca",
                value: freeFrom,
                onChange: (e) => setFreeFrom(e.target.value),
              })}
            </label>
            <label className={labelClass}>
              Compra mínima ($)
              {price({
                placeholder: "Sin mínimo",
                value: minTotal,
                onChange: (e) => setMinTotal(e.target.value),
              })}
            </label>
          </div>
          {zones.length === 0 && (
            <label className={labelClass}>
              Costo del envío ($)
              {price({
                required: true,
                value: fee,
                onChange: (e) => setFee(e.target.value),
              })}
            </label>
          )}
          <div>
            <h2 className="font-display font-bold text-brand-cream">Barrios</h2>
            <p className="text-sm text-brand-cream/60">
              {zones.length === 0
                ? "Sin barrios, se envía a cualquier dirección por el mismo precio. Agregalos para cobrar distinto en cada uno y enviar solo ahí."
                : "Solo se envía a estos barrios."}
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {zones.map((z) => (
                <li key={z.key} className="flex items-center gap-2">
                  <input
                    required
                    maxLength={60}
                    placeholder="Barrio"
                    aria-label="Nombre del barrio"
                    value={z.name}
                    onChange={(e) => editZone(z.key, { name: e.target.value })}
                    className={inputClass}
                  />
                  <span className="w-28 shrink-0">
                    {price({
                      required: true,
                      placeholder: "$",
                      "aria-label": `Costo a ${z.name || "ese barrio"}`,
                      value: z.fee,
                      onChange: (e) => editZone(z.key, { fee: e.target.value }),
                    })}
                  </span>
                  <button
                    type="button"
                    aria-label={`Quitar ${z.name || "ese barrio"}`}
                    onClick={() =>
                      setZones((all) => all.filter((o) => o.key !== z.key))
                    }
                    className="shrink-0 p-2 font-bold text-brand-red"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() =>
                setZones((all) => [
                  ...all,
                  {
                    key: Math.max(-1, ...all.map((z) => z.key)) + 1,
                    name: "",
                    fee: "",
                  },
                ])
              }
              className="mt-3 text-sm font-semibold text-brand-yellow"
            >
              + Agregar barrio
            </button>
          </div>
        </>
      )}
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`text-sm ${message.ok ? "text-green-400 light:text-green-700" : "text-brand-red"}`}
        >
          {message.text}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink disabled:opacity-40"
      >
        Guardar
      </button>
    </form>
  );
}
