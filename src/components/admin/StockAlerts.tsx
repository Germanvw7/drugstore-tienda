"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { storeAddress } from "@/data/stores";
import { formatQty } from "@/lib/quantity";
import { onStockChanged } from "@/lib/stock-events";
import { StockAlert } from "@/types";

const REFRESH_MS = 30_000;
const VISIBLE = 3;

function remaining(stock: number): string {
  if (stock <= 0) return "No queda ninguno";
  return `${stock === 1 ? "Queda" : "Quedan"} ${formatQty(stock)}`;
}

/** Aviso de stock bajo, en todas las pantallas del panel. */
export default function StockAlerts() {
  const pathname = usePathname();
  const isLogin = pathname === "/admin/login";
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (isLogin) return;
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/admin/alerts", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setAlerts(data.alerts);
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

  if (isLogin || alerts.length === 0) return null;

  const shown = expanded ? alerts : alerts.slice(0, VISIBLE);
  const hidden = alerts.length - shown.length;

  return (
    <div
      role="status"
      aria-label="Alertas de stock"
      className="print:hidden border-b border-brand-red/40 bg-brand-red/10"
    >
      <div className="mx-auto max-w-6xl px-4 py-3">
        <ul className="flex flex-col gap-1.5">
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
                {remaining(a.stock)} en {storeAddress(a.storeId)}
              </span>
            </li>
          ))}
        </ul>
        {(hidden > 0 || expanded) && alerts.length > VISIBLE && (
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
