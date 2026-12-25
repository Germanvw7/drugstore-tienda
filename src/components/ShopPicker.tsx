"use client";

import { useState } from "react";
import { PinIcon } from "@/components/icons";
import StoreStatusLabel from "@/components/StoreStatusLabel";
import { storeAddress, stores } from "@/data/stores";
import { useShop } from "@/lib/shop-store";

/** Franja para elegir, por dirección, a qué local se le compra. */
export default function ShopPicker() {
  const { storeId, setStoreId, hydrated } = useShop();
  const [changing, setChanging] = useState(false);
  // En el celular, una vez elegido queda en un solo renglón.
  const collapsed = storeId !== null && !changing;

  return (
    <div
      className={`border-t border-brand-yellow/15 ${
        hydrated && !storeId ? "bg-brand-yellow/15" : "bg-brand-black-soft"
      }`}
    >
      <div
        role="group"
        aria-label="Local al que le comprás"
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1.5 sm:gap-x-3 px-4 py-2 text-sm"
      >
        {collapsed && (
          <p className="flex w-full items-center justify-between gap-2 text-brand-cream sm:hidden">
            <span className="flex items-center gap-1.5">
              <PinIcon />
              <span>
                <strong>{storeAddress(storeId)}</strong>
                <StoreStatusLabel storeId={storeId} />
              </span>
            </span>
            <button
              type="button"
              onClick={() => setChanging(true)}
              className="font-semibold text-brand-yellow"
            >
              Cambiar
            </button>
          </p>
        )}
        <span
          className={`w-full font-semibold text-brand-cream sm:w-auto ${
            collapsed ? "max-sm:hidden" : ""
          }`}
        >
          {hydrated && !storeId ? "¿A qué local le comprás?" : "Comprás en:"}
        </span>
        {stores.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === storeId}
            onClick={() => {
              setStoreId(s.id);
              setChanging(false);
            }}
            className={`flex min-w-0 flex-1 basis-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left text-[13px] font-semibold leading-tight sm:flex-none sm:basis-auto sm:rounded-full sm:text-sm ${collapsed ? "max-sm:hidden" : ""} ${
              s.id === storeId
                ? "border-brand-yellow bg-brand-yellow text-brand-ink"
                : "border-brand-cream/30 text-brand-cream hover:border-brand-yellow"
            }`}
          >
            <PinIcon />
            <span>
              {s.address}
              <StoreStatusLabel storeId={s.id} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
