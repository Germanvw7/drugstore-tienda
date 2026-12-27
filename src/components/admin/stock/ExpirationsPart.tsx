import StockTabs from "@/components/admin/StockTabs";
import ExpirationManager from "@/components/admin/ExpirationManager";
import { currentAdminStore } from "@/lib/admin-store";
import { listExpirations } from "@/lib/expirations";
import { listAdminProducts } from "@/lib/products";
import { StockSection } from "@/types";

export default async function ExpirationsPart({
  section,
}: {
  section: StockSection;
}) {
  const [expirations, products, storeId] = await Promise.all([
    listExpirations(),
    listAdminProducts(),
    currentAdminStore(),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        {section === "descartables"
          ? "Vencimientos de descartables"
          : "Vencimientos"}
      </h1>
      <StockTabs section={section} />
      <p className="mt-4 text-sm text-brand-cream/60">
        La fecha se puede poner al cargar mercadería o acá. Si un producto se
        queda sin stock, deja de aparecer.
      </p>
      <ExpirationManager
        expirations={expirations.filter((e) => e.section === section)}
        products={products
          .filter((p) => p.section === section)
          .map(({ id, name }) => ({ id, name }))}
        defaultStore={storeId}
      />
    </div>
  );
}
