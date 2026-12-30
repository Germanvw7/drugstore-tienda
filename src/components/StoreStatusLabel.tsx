"use client";

import { useStoreStatus } from "@/components/HoursProvider";
import { StoreId } from "@/data/stores";

/** "Abierto hasta las 00:00" o cuándo vuelve a abrir. */
export default function StoreStatusLabel({ storeId }: { storeId: StoreId }) {
  const status = useStoreStatus(storeId);
  if (!status) return null;
  return (
    <span className="flex items-center gap-1.5 text-xs font-normal">
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rounded-full ${
          status.open ? "bg-green-500" : "bg-brand-red"
        }`}
      />
      {status.text}
    </span>
  );
}
