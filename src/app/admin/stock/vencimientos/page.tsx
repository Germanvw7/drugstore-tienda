import Link from "next/link";
import ExpirationManager from "@/components/admin/ExpirationManager";
import { currentAdminStore } from "@/lib/admin-store";
import { listExpirations } from "@/lib/expirations";
import { listAdminProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function AdminVencimientosPage() {
  const [expirations, products, storeId] = await Promise.all([
    listExpirations(),
    listAdminProducts(),
    currentAdminStore(),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/admin/stock"
        className="text-sm text-brand-cream/60 hover:text-brand-cream"
      >
        ← Volver a stock
      </Link>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-brand-cream">
        Vencimientos
      </h1>
      <p className="mt-1 text-sm text-brand-cream/60">
        La fecha se puede poner al cargar mercadería o acá. Si un producto se
        queda sin stock, deja de aparecer.
      </p>
      <ExpirationManager
        expirations={expirations}
        products={products.map(({ id, name }) => ({ id, name }))}
        defaultStore={storeId}
      />
    </div>
  );
}
