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
  section,
}: {
  section: StockSection;
}) {
  const storeId = await currentAdminStore();
  const [allProducts, allPurchases, suppliers] = await Promise.all([
    listStoreProducts(storeId),
    listPurchases(storeId),
    listSuppliers(),
  ]);
  const products = allProducts.filter((p) => p.section === section);
  const ids = new Set(products.map((p) => p.id));
  const descartables = new Set(
    allProducts.filter((p) => p.section === "descartables").map((p) => p.id)
  );
  // Un encargo con de todo se ve y se recibe entero en Control de stock; en
  // Descartables se ven solo los suyos.
  const purchases = allPurchases.flatMap((purchase) => {
    const own = purchase.items.filter((i) => descartables.has(i.productId));
    const others = purchase.items.length - own.length;
    if (section === "mercaderia") return others > 0 ? purchase : [];
    return own.length > 0 ? { ...purchase, items: own, others } : [];
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        {section === "descartables"
          ? "Encargos de descartables"
          : "Encargos a proveedores"}
      </h1>
      <StockTabs section={section} />
      <p className="mt-4 text-brand-cream/60">
        Lo que les pedís a los proveedores. Se suma al stock recién cuando lo
        recibís.
      </p>
      <StorePicker current={storeId} />
      <PurchaseForm
        key={storeId}
        storeId={storeId}
        products={products}
        suppliers={suppliersOf(suppliers, ids)}
        section={section}
      />
      <PurchaseList
        purchases={purchases}
        suppliers={suppliers}
        section={section}
      />
    </div>
  );
}
