import { headers } from "next/headers";
import Link from "next/link";
import WaitedProducts from "@/components/admin/WaitedProducts";
import { listWaitedProducts } from "@/lib/stock-requests";

export const dynamic = "force-dynamic";

export default async function AdminAvisosPage() {
  const products = await listWaitedProducts();
  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/admin/stock"
        className="text-sm text-brand-cream/60 hover:text-brand-cream"
      >
        ← Volver a stock
      </Link>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-brand-cream">
        Lo que piden y no hay
      </h1>
      <p className="mt-1 text-sm text-brand-cream/60">
        Clientes que dejaron su teléfono en un producto agotado. Los mensajes
        los mandás vos. Cada pedido se borra solo a los 90 días.
      </p>
      <WaitedProducts products={products} origin={`${protocol}://${host}`} />
    </div>
  );
}
