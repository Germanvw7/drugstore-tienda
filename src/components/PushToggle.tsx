"use client";

import { useEffect, useState } from "react";
import { send } from "@/lib/send";

type Status = "loading" | "off" | "on" | "blocked" | "install" | "unsupported";

const cardClass =
  "mt-4 rounded-2xl border border-brand-yellow/20 bg-brand-black-soft p-4 text-sm";

const AREAS = {
  equipo: {
    scope: "/equipo",
    api: "/api/equipo/avisos",
    test: "/api/equipo/avisos/prueba",
    when: "cuando entra un pedido",
  },
  admin: {
    scope: "/admin",
    api: "/api/admin/push",
    test: "/api/admin/push/test",
    when: "cuando entra un pedido o hay que reponer",
  },
};
type Area = keyof typeof AREAS;

async function subscriptionOf(area: Area) {
  const registration = await navigator.serviceWorker?.getRegistration(
    AREAS[area].scope
  );
  return registration?.pushManager?.getSubscription();
}

/** Corta los avisos de este celular. */
export async function stopPush(area: Area) {
  const subscription = await subscriptionOf(area);
  if (!subscription) return;
  await subscription.unsubscribe();
  await send(AREAS[area].api, "DELETE", { endpoint: subscription.endpoint });
}

async function readStatus(area: Area, publicKey: string): Promise<Status> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    // En iPhone los avisos existen solo con la página instalada.
    return /iPhone|iPad/.test(navigator.userAgent) ? "install" : "unsupported";
  }
  const registration = await navigator.serviceWorker.register("/avisos-sw.js", {
    scope: AREAS[area].scope,
    updateViaCache: "none",
  });
  if (Notification.permission === "denied") return "blocked";
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return "off";
  // Pudo entrar otra persona en este celular, o cambiar la clave del sitio.
  const key = subscription.options.applicationServerKey;
  if (key && toBase64Url(key) !== publicKey) {
    await subscription.unsubscribe();
    return "off";
  }
  await send(AREAS[area].api, "POST", subscription);
  return "on";
}

function toBase64Url(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** Activa los avisos en este celular, para un empleado o para un dueño. */
export default function PushToggle({
  area,
  publicKey,
}: {
  area: Area;
  publicKey: string;
}) {
  const { scope, api, test, when } = AREAS[area];
  const [status, setStatus] = useState<Status>("loading");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    readStatus(area, publicKey).then(setStatus, () => setStatus("off"));
  }, [area, publicKey]);

  async function run(action: () => Promise<void>) {
    setSaving(true);
    setMessage(null);
    try {
      await action();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Ocurrió un error.");
    } finally {
      setSaving(false);
    }
  }

  async function activate() {
    // El permiso se pide al tocar el botón: si no, el celular lo bloquea.
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setStatus(permission === "denied" ? "blocked" : "off");
      return;
    }
    const registration = await navigator.serviceWorker.getRegistration(scope);
    if (!registration) throw new Error("Recargá la página y probá de nuevo.");
    const subscription = await registration.pushManager
      .subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
      .catch(() => {
        throw new Error(
          "El celular no pudo activar los avisos. Revisá la conexión y probá de nuevo."
        );
      });
    await send(api, "POST", subscription);
    setStatus("on");
  }

  async function deactivate() {
    await stopPush(area);
    setStatus("off");
  }

  if (status === "loading") return null;
  if (status === "install") {
    return (
      <p className={`${cardClass} text-brand-cream/80`}>
        Para que te avise {when}: tocá Compartir, “Agregar a inicio”, y abrilo
        desde ese ícono.
      </p>
    );
  }
  if (status === "unsupported") {
    return (
      <p className={`${cardClass} text-brand-cream/80`}>
        Este navegador no puede avisarte {when}. Abrí esta página con Chrome.
      </p>
    );
  }
  if (status === "blocked") {
    return (
      <p className={`${cardClass} text-brand-cream/80`}>
        Los avisos están bloqueados en este celular. Tocá el ícono al lado de la
        dirección, entrá en Permisos y permití las notificaciones.
      </p>
    );
  }

  return (
    <div className={cardClass}>
      {status === "off" ? (
        <button
          type="button"
          disabled={saving}
          onClick={() => run(activate)}
          className="w-full rounded-full bg-brand-yellow py-3 font-display text-base font-bold text-brand-ink disabled:opacity-60"
        >
          Avisarme {when}
        </button>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="font-semibold text-green-400 light:text-green-700">
            Avisos activados
          </p>
          <div className="flex gap-4 font-semibold">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                run(async () => {
                  const subscription = await subscriptionOf(area);
                  await send(test, "POST", {
                    endpoint: subscription?.endpoint,
                  });
                  setMessage("Aviso de prueba enviado.");
                })
              }
              className="py-1 text-brand-yellow"
            >
              Probar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => run(deactivate)}
              className="py-1 text-brand-cream/70"
            >
              Desactivar
            </button>
          </div>
        </div>
      )}
      {message && (
        <p role="status" className="mt-2 text-brand-cream/80">
          {message}
        </p>
      )}
    </div>
  );
}
