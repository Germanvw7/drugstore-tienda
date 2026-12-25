"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useCartStore } from "@/lib/cart-store";
import { trackStep } from "@/lib/track";

export default function VisitTracker() {
  const pathname = usePathname();
  const hasItems = useCartStore((s) => s.items.length > 0);

  useEffect(() => {
    trackStep("entro");
    if (pathname.startsWith("/productos/")) trackStep("producto");
    if (hasItems) trackStep("carrito");
    if (hasItems && pathname === "/checkout") trackStep("pedir");
  }, [pathname, hasItems]);

  return null;
}
