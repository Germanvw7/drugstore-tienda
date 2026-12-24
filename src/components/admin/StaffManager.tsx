"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { StoreId, storeAddress, stores } from "@/data/stores";
import { send } from "@/lib/send";
import { Staff } from "@/types";

const inputClass =
  "mt-1 w-full rounded-lg border border-brand-yellow/20 bg-brand-black px-3 py-2 text-brand-cream focus:border-brand-yellow focus:outline-none";
const labelClass = "text-sm font-semibold text-brand-cream/80";

export default function StaffManager({ staff }: { staff: Staff[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [storeId, setStoreId] = useState<StoreId>(stores[0].id);
  const [password, setPassword] = useState("");
  const [changing, setChanging] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: () => Promise<void>, done: string) {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage(done);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await send("/api/admin/staff", "POST", { name, storeId, password });
            setName("");
            setPassword("");
          }, `${name.trim()} ya puede entrar en ${location.host}/equipo con su nombre y esa clave.`);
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
          Local donde trabaja
          <select
            value={storeId}
            onChange={(e) => setStoreId(e.target.value as StoreId)}
            className={inputClass}
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.address}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Clave (6 o más letras o números)
          <input
            required
            minLength={6}
            autoComplete="off"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="self-end rounded-full bg-brand-yellow px-6 py-2.5 font-display font-bold text-brand-ink disabled:opacity-60"
        >
          Agregar empleado
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 text-sm text-brand-red">
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white"
        >
          {message}
        </p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {staff.map((s) => (
          <li
            key={s.id}
            className="rounded-2xl border border-brand-yellow/15 p-4 text-sm"
          >
            <p className="font-semibold text-brand-cream">{s.name}</p>
            <p className="text-brand-cream/60">{storeAddress(s.storeId)}</p>
            <div className="mt-2 flex gap-5">
              <button
                type="button"
                onClick={() => {
                  setChanging(changing === s.id ? null : s.id);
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
                  if (!confirm(`¿Quitarle el acceso a ${s.name}?`)) return;
                  run(
                    () => send(`/api/admin/staff/${s.id}`, "DELETE"),
                    `${s.name} ya no puede entrar.`
                  );
                }}
                className="py-1 font-semibold text-brand-red"
              >
                Quitar acceso
              </button>
            </div>
            {changing === s.id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () => {
                    await send(`/api/admin/staff/${s.id}`, "PATCH", {
                      password: newPassword,
                    });
                    setChanging(null);
                  }, `Clave nueva guardada para ${s.name}.`);
                }}
                className="mt-2 flex items-end gap-3"
              >
                <label className={`min-w-0 flex-1 ${labelClass}`}>
                  Clave nueva
                  <input
                    required
                    minLength={6}
                    autoComplete="off"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-brand-yellow px-5 py-2 font-bold text-brand-ink disabled:opacity-60"
                >
                  Guardar
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
