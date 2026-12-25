import StockTabs from "@/components/admin/StockTabs";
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
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Vencimientos
      </h1>
      <StockTabs />
      <p className="mt-4 text-sm text-brand-cream/60">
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
