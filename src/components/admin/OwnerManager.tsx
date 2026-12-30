"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/send";
import { Owner } from "@/types";

const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none";
const labelClass = "text-sm font-semibold text-brand-cream/80";
const buttonClass =
  "self-end rounded-full bg-brand-yellow px-6 py-2.5 font-display font-bold text-brand-ink disabled:opacity-60";

export default function OwnerManager({ owners }: { owners: Owner[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [changing, setChanging] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  async function run(action: () => Promise<unknown>, done: string) {
    setSaving(true);
    setMessage(null);
    try {
      await action();
      setMessage({ ok: true, text: done });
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

  return (
    <section aria-label="Dueños">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await send("/api/admin/owners", "POST", { name, password });
            setName("");
            setPassword("");
          }, `${name.trim()} ya puede entrar al panel con esa clave.`);
        }}
        className="mt-6 grid gap-4 rounded-2xl border border-brand-yellow/15 bg-brand-black-soft p-5 sm:grid-cols-2"
      >
        <label className={labelClass}>
          Nombre
          <input
            required
            maxLength={60}
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Clave (8 o más letras o números)
          <input
            required
            minLength={8}
            autoComplete="off"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>
        <button type="submit" disabled={saving} className={buttonClass}>
          Agregar dueño
        </button>
      </form>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`mt-4 text-sm ${message.ok ? "rounded-xl bg-green-600 px-4 py-3 font-semibold text-white" : "text-brand-red"}`}
        >
          {message.text}
        </p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {owners.map((o) => (
          <li
            key={o.id}
            className="rounded-2xl border border-brand-yellow/15 p-4 text-sm"
          >
            <p className="font-semibold text-brand-cream">{o.name}</p>
            <div className="mt-2 flex gap-5">
              <button
                type="button"
                onClick={() => {
                  setChanging(changing === o.id ? null : o.id);
                  setNewPassword("");
                }}
                className="py-1 font-semibold text-brand-yellow"
              >
                Cambiar clave
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  if (!confirm(`¿Quitarle el acceso a ${o.name}?`)) return;
                  run(
                    () => send(`/api/admin/owners/${o.id}`, "DELETE"),
                    `${o.name} ya no puede entrar con su clave.`
                  );
                }}
                className="py-1 font-semibold text-brand-red"
              >
                Quitar acceso
              </button>
            </div>
            {changing === o.id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () => {
                    await send(`/api/admin/owners/${o.id}`, "PATCH", {
                      password: newPassword,
                    });
                    setChanging(null);
                  }, `Clave nueva guardada para ${o.name}.`);
                }}
                className="mt-2 flex items-end gap-3"
              >
                <label className={`min-w-0 flex-1 ${labelClass}`}>
                  Clave nueva
                  <input
                    required
                    minLength={8}
                    autoComplete="off"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <button type="submit" disabled={saving} className={buttonClass}>
                  Guardar
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
