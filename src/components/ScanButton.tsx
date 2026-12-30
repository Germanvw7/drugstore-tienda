"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { normalizeBarcode } from "@/lib/barcode";

const SCAN_EVERY_MS = 150;
// Hay que sacarlo de la vista este rato para que el mismo código cuente otra vez.
const SAME_CODE_MS = 1200;

/** Se baja recién al abrir la cámara: pesa casi 1 MB. */
async function loadDetector() {
  const { BarcodeDetector, prepareZXingModule } =
    await import("barcode-detector/ponyfill");
  // Si no se puede bajar, tiene que fallar acá y no quedar sin leer nada.
  await prepareZXingModule({
    fireImmediately: true,
    overrides: {
      // Desde la propia página, no desde un sitio ajeno.
      locateFile: (path: string, prefix: string) =>
        path.endsWith(".wasm")
          ? new URL("zxing-wasm/reader/zxing_reader.wasm", import.meta.url).href
          : prefix + path,
    },
  });
  return new BarcodeDetector({
    formats: ["ean_13", "ean_8", "upc_a", "upc_e"],
  });
}

function cameraError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError") {
    return "Falta el permiso para usar la cámara. Activalo en los ajustes del navegador para esta página.";
  }
  if (name === "NotFoundError") return "Este equipo no tiene cámara.";
  if (name === "NotReadableError") {
    return "Otra aplicación está usando la cámara. Cerrala y probá de nuevo.";
  }
  return "No se pudo abrir el lector. Revisá la conexión y probá de nuevo.";
}

/**
 * Lee códigos de barras con la cámara. Si `onCode` devuelve un texto, lo
 * muestra y sigue leyendo; si no, se cierra.
 */
export default function ScanButton({
  onCode,
  label = "Escanear",
}: {
  onCode: (code: string) => string | void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shrink-0 rounded-full border border-brand-yellow/40 px-4 py-2 text-sm font-semibold text-brand-yellow"
      >
        {label}
      </button>
      {open && <Scanner onCode={onCode} onClose={() => setOpen(false)} />}
    </>
  );
}

function Scanner({
  onCode,
  onClose,
}: {
  onCode: (code: string) => string | void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const found = useEffectEvent((code: string) => {
    navigator.vibrate?.(60);
    const reply = onCode(code);
    if (reply) setMessage(reply);
    else onClose();
  });

  useEffect(() => {
    dialog.current?.showModal();
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const last = { code: "", at: 0 };

    async function start() {
      if (!navigator.mediaDevices) {
        throw new DOMException("Sin cámara", "NotFoundError");
      }
      const [detector, camera] = await Promise.all([
        loadDetector(),
        navigator.mediaDevices
          .getUserMedia({
            video: { facingMode: "environment", width: { ideal: 1280 } },
          })
          .then((s) => (stream = s)),
      ]);
      // Se cerró mientras pedía el permiso.
      if (stopped || !video.current) {
        camera.getTracks().forEach((t) => t.stop());
        return;
      }
      video.current.srcObject = camera;
      await video.current.play();

      async function scan() {
        if (stopped || !video.current) return;
        const results = await detector.detect(video.current).catch(() => []);
        if (stopped) return;
        const code = results
          .map((r) => normalizeBarcode(r.rawValue))
          .find((c) => c !== null);
        if (code) {
          const repeated =
            code === last.code && Date.now() - last.at < SAME_CODE_MS;
          last.code = code;
          last.at = Date.now();
          if (!repeated) found(code);
        }
        timer = setTimeout(scan, SCAN_EVERY_MS);
      }
      await scan();
    }

    start().catch((err) => {
      if (!stopped) setError(cameraError(err));
    });
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label="Escanear código de barras"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-brand-yellow/30 bg-brand-black p-4 text-brand-cream backdrop:bg-black/70"
    >
      {error ? (
        <p role="alert" className="py-6 text-center text-brand-red">
          {error}
        </p>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-xl bg-black">
            <video
              ref={video}
              muted
              playsInline
              className="aspect-[4/3] w-full object-cover"
            />
            <span className="absolute inset-x-8 top-1/2 h-0.5 bg-brand-red" />
          </div>
          <p role="status" className="mt-3 min-h-12 text-center font-semibold">
            {message ?? "Apuntá al código de barras."}
          </p>
        </>
      )}
      <button
        type="button"
        onClick={() => dialog.current?.close()}
        className="mt-3 w-full rounded-full bg-brand-yellow py-3 font-display font-bold text-brand-ink"
      >
        Listo
      </button>
    </dialog>
  );
}
