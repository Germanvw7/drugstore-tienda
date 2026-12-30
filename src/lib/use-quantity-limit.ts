"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StoreId } from "@/data/stores";

const WAIT_MS = 150;

async function isAvailable(
  productId: string,
  storeId: StoreId | null,
  quantity: number
): Promise<boolean> {
  const params = new URLSearchParams({
    producto: productId,
    cantidad: String(quantity),
    ...(storeId && { local: storeId }),
  });
  try {
    const res = await fetch(`/api/disponible?${params}`);
    return res.ok ? (await res.json()).ok : true;
  } catch {
    return true; // sin conexión no se frena acá: el pedido se controla igual
  }
}

/** La cantidad pedida o, si no alcanza, la mayor que se puede llevar. */
async function largestAvailable(
  productId: string,
  storeId: StoreId | null,
  wanted: number
): Promise<number> {
  if (await isAvailable(productId, storeId, wanted)) return wanted;
  let low = 0;
  let high = wanted;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (await isAvailable(productId, storeId, middle)) low = middle;
    else high = middle;
  }
  return low;
}

/**
 * Frena la cantidad en lo que hay en el local. `inCart` es lo que ya está en
 * el carrito y se suma a lo que se está eligiendo.
 */
export function useQuantityLimit({
  productId,
  storeId,
  quantity,
  onChange,
  inCart = 0,
}: {
  productId: string;
  storeId: StoreId | null;
  quantity: number;
  onChange: (next: number) => void;
  inCart?: number;
}) {
  // El tope vale para el local en el que se consultó.
  const [limit, setLimit] = useState<{
    storeId: StoreId | null;
    total: number;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastCheck = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  /** Lo máximo que se puede llevar, hasta `wanted`. */
  const check = useCallback(
    async (wanted: number): Promise<number> => {
      const id = ++lastCheck.current;
      const total = await largestAvailable(productId, storeId, wanted);
      if (id === lastCheck.current) {
        setLimit(total < wanted ? { storeId, total } : null);
      }
      return total;
    },
    [productId, storeId]
  );

  const max =
    limit && limit.storeId === storeId
      ? Math.max(0, limit.total - inCart)
      : null;

  function change(next: number) {
    clearTimeout(timer.current);
    if (next <= quantity) {
      lastCheck.current++; // lo que se estaba consultando ya no importa
      onChange(next);
      return;
    }
    if (max !== null && next > max) return;
    onChange(next);
    timer.current = setTimeout(async () => {
      const id = lastCheck.current + 1;
      const total = await check(inCart + next);
      if (id === lastCheck.current && total < inCart + next) {
        onChange(Math.max(1, total - inCart));
      }
    }, WAIT_MS);
  }

  return { max, change, check };
}
