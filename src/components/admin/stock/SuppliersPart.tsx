import StockTabs from "@/components/admin/StockTabs";
import SupplierManager from "@/components/admin/SupplierManager";
import { listAdminProducts } from "@/lib/products";
import { suppliersOf } from "@/lib/sections";
import { listSuppliers } from "@/lib/suppliers";
import { StockSection } from "@/types";

export default async function SuppliersPart({
  section,
}: {
  section: StockSection;
}) {
  const [suppliers, allProducts] = await Promise.all([
    listSuppliers(),
    listAdminProducts(),
  ]);

  const products = allProducts.filter((p) => p.section === section);
  const ids = new Set(products.map((p) => p.id));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        {section === "descartables"
          ? "Proveedores de descartables"
          : "Proveedores"}
      </h1>
      <StockTabs section={section} />
      <p className="mt-4 text-sm text-brand-cream/60">
        Lo que le encargás a cada uno se va anotando solo.
      </p>
      <SupplierManager
        suppliers={suppliersOf(suppliers, ids)}
        products={products.map(({ id, name }) => ({ id, name }))}
      />
    </div>
  );
}
