import StockTabs from "@/components/admin/StockTabs";
import SupplierManager from "@/components/admin/SupplierManager";
import { listAdminProducts } from "@/lib/products";
import { suppliersOf } from "@/lib/sections";
import { listSuppliers } from "@/lib/suppliers";
import { StockSection } from "@/types";

export default async function SuppliersPart({
  only,
}: {
  only?: StockSection; // sin sección, se ve todo
}) {
  const [suppliers, allProducts] = await Promise.all([
    listSuppliers(),
    listAdminProducts(),
  ]);

  const products = allProducts.filter((p) => !only || p.section === only);
  const ids = new Set(products.map((p) => p.id));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        {only ? "Proveedores de descartables" : "Proveedores"}
      </h1>
      <StockTabs only={only} />
      <p className="mt-4 text-sm text-brand-cream/60">
        Lo que le encargás a cada uno se va anotando solo.
      </p>
      <SupplierManager
        suppliers={only ? suppliersOf(suppliers, ids) : suppliers}
        products={products.map(({ id, name }) => ({ id, name }))}
      />
    </div>
  );
}
