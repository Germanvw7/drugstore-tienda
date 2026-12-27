"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { storeAddress } from "@/data/stores";
import { sectionLinks } from "@/lib/sections";
import { onStockChanged } from "@/lib/stock-events";
import { ExpirationAlert, StockAlert, StockSection } from "@/types";

const REFRESH_MS = 30_000;
const VISIBLE = 3;

function remaining({ stock, left }: StockAlert): string {
  if (stock <= 0) return "No queda ninguno";
  return `${/^1(?! caja y|[\d.,])/.test(left) ? "Queda" : "Quedan"} ${left}`;
}

/** Aviso de stock bajo, en todas las pantallas del panel. */
export default function StockAlerts() {
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";
  const [allAlerts, setAlerts] = useState<StockAlert[]>([]);
  const [allExpirations, setExpirations] = useState<ExpirationAlert[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (isLogin) return;
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/admin/alerts", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        setAlerts(data.alerts);
        setExpirations(data.expirations);
      } catch {
        // Sin conexión: quedan los últimos avisos y se reintenta solo.
      }
    }

    load();
    // Los pedidos online bajan el stock sin que nadie toque el panel.
    const timer = setInterval(load, REFRESH_MS);
    const unsubscribe = onStockChanged(load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      unsubscribe();
    };
  }, [isLogin, pathname]);

  // En las pantallas de una sección no aparece nada de la otra.
  const current: StockSection | undefined = pathname.startsWith(
    "/admin/descartables"
  )
    ? "descartables"
    : /^\/admin\/(stock|encargos)(\/(vencimientos|avisos|proveedores))?$/.test(
          pathname
        )
      ? "mercaderia"
      : undefined;
  const isShown = (a: { section: StockSection }) =>
    !current || a.section === current;
  const alerts = allAlerts.filter(isShown);
  const expirations = allExpirations.filter(isShown);

  const total = alerts.length + expirations.length;
  if (isLogin || total === 0) return null;

  // Lo que vence va primero: no se arregla con un encargo.
  const expiring = expanded ? expirations : expirations.slice(0, VISIBLE);
  const shown = expanded
    ? alerts
    : alerts.slice(0, Math.max(0, VISIBLE - expiring.length));
  const hidden = total - expiring.length - shown.length;

  return (
    <div
      role="status"
      aria-label="Alertas de stock"
      className="print:hidden border-b border-brand-red/40 bg-brand-red/10"
    >
      <div className="mx-auto max-w-6xl px-4 py-3">
        <ul className="flex flex-col gap-1.5">
          {expiring.map((e) => (
            <li
              key={e.id}
              className="flex flex-wrap items-baseline gap-x-3 text-sm"
            >
              <Link
                href={sectionLinks[e.section].expirations}
                className="font-bold text-brand-cream hover:underline"
              >
                📅 {e.message}
              </Link>
              <span className="text-brand-cream/70">
                {storeAddress(e.storeId)}
              </span>
            </li>
          ))}
          {shown.map((a) => (
            <li
              key={`${a.storeId}-${a.productId}`}
              className="flex flex-wrap items-baseline gap-x-3 text-sm"
            >
              <Link
                href={`/admin/stock/${a.productId}?local=${a.storeId}`}
                className="font-bold text-brand-cream hover:underline"
              >
                ⚠️ {a.message}
              </Link>
              <span className="text-brand-cream/70">
                {remaining(a)} en {storeAddress(a.storeId)}
              </span>
            </li>
          ))}
        </ul>
        {(hidden > 0 || expanded) && total > VISIBLE && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="mt-2 text-sm font-semibold text-brand-yellow hover:underline"
          >
            {expanded ? "Ver menos" : `Ver ${hidden} más`}
          </button>
        )}
      </div>
    </div>
  );
}
