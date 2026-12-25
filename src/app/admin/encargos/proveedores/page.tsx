import StockTabs from "@/components/admin/StockTabs";
import SupplierManager from "@/components/admin/SupplierManager";
import { listAdminProducts } from "@/lib/products";
import { listSuppliers } from "@/lib/suppliers";

export const dynamic = "force-dynamic";

export default async function AdminProveedoresPage() {
  const [suppliers, products] = await Promise.all([
    listSuppliers(),
    listAdminProducts(),
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Proveedores
      </h1>
      <StockTabs />
      <p className="mt-4 text-sm text-brand-cream/60">
        Lo que le encargás a cada uno se va anotando solo.
      </p>
      <SupplierManager
        suppliers={suppliers}
        products={products.map(({ id, name }) => ({ id, name }))}
      />
    </div>
  );
}
