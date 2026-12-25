import StockTabs from "@/components/admin/StockTabs";
import ExpirationManager from "@/components/admin/ExpirationManager";
import { currentAdminStore } from "@/lib/admin-store";
import { listExpirations } from "@/lib/expirations";
import { listAdminProducts } from "@/lib/products";
import { StockSection } from "@/types";

export default async function ExpirationsPart({
  only,
}: {
  only?: StockSection; // sin sección, se ve todo
}) {
  const [expirations, products, storeId] = await Promise.all([
    listExpirations(),
    listAdminProducts(),
    currentAdminStore(),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        {only ? "Vencimientos de descartables" : "Vencimientos"}
      </h1>
      <StockTabs only={only} />
      <p className="mt-4 text-sm text-brand-cream/60">
        La fecha se puede poner al cargar mercadería o acá. Si un producto se
        queda sin stock, deja de aparecer.
      </p>
      <ExpirationManager
        expirations={expirations.filter((e) => !only || e.section === only)}
        products={products
          .filter((p) => !only || p.section === only)
          .map(({ id, name }) => ({ id, name }))}
        defaultStore={storeId}
      />
    </div>
  );
}
