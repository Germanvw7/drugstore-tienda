import { businessDay } from "@/lib/business-day";

/** Lo que se cuenta una vez por día y por teléfono. */
export type VisitStep = "entro" | "producto" | "carrito" | "pedir";

const KEY = "drugstore-visita";
const sent = new Set<string>();

function post(body: object) {
  // No importa si falla: no puede molestar a quien compra.
  fetch("/api/visita", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

export function trackStep(step: VisitStep) {
  if (sent.has(step)) return;
  sent.add(step);
  try {
    const today = businessDay();
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    const steps: string[] = saved?.day === today ? saved.steps : [];
    if (steps.includes(step)) return;
    localStorage.setItem(
      KEY,
      JSON.stringify({ day: today, steps: [...steps, step] })
    );
  } catch {
    // Sin memoria en el teléfono, cuenta una vez cada vez que abre la página.
  }
  post({ step });
}

export function trackSearch(search: string, found: boolean) {
  const key = `buscar:${search}`;
  if (sent.has(key)) return;
  sent.add(key);
  post({ search, found });
}
