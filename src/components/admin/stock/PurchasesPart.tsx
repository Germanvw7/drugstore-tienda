import StockTabs from "@/components/admin/StockTabs";
import PurchaseForm from "@/components/admin/PurchaseForm";
import PurchaseList from "@/components/admin/PurchaseList";
import StorePicker from "@/components/admin/StorePicker";
import { currentAdminStore } from "@/lib/admin-store";
import { listStoreProducts } from "@/lib/products";
import { suppliersOf } from "@/lib/sections";
import { listPurchases } from "@/lib/purchases";
import { listSuppliers } from "@/lib/suppliers";
import { StockSection } from "@/types";

export default async function PurchasesPart({
  only,
}: {
  only?: StockSection; // sin sección, se ve todo
}) {
  const storeId = await currentAdminStore();
  const [allProducts, allPurchases, suppliers] = await Promise.all([
    listStoreProducts(storeId),
    listPurchases(storeId),
    listSuppliers(),
  ]);
  const products = allProducts.filter((p) => !only || p.section === only);
  const ids = new Set(products.map((p) => p.id));
  // De un encargo con de todo, acá se ven solo los productos de esta parte.
  const purchases = allPurchases.flatMap((purchase) => {
    if (!only) return purchase;
    const items = purchase.items.filter((i) => ids.has(i.productId));
    if (items.length === 0) return [];
    return { ...purchase, items, others: purchase.items.length - items.length };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        {only ? "Encargos de descartables" : "Encargos a proveedores"}
      </h1>
      <StockTabs only={only} />
      <p className="mt-4 text-brand-cream/60">
        Lo que les pedís a los proveedores. Se suma al stock recién cuando lo
        recibís.
      </p>
      <StorePicker current={storeId} />
      <PurchaseForm
        key={storeId}
        storeId={storeId}
        products={products}
        suppliers={only ? suppliersOf(suppliers, ids) : suppliers}
        only={only}
      />
      <PurchaseList purchases={purchases} suppliers={suppliers} only={only} />
    </div>
  );
}
