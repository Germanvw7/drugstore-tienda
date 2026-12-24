import Link from "next/link";
import PurchaseForm from "@/components/admin/PurchaseForm";
import PurchaseList from "@/components/admin/PurchaseList";
import StorePicker from "@/components/admin/StorePicker";
import { currentAdminStore } from "@/lib/admin-store";
import { listStoreProducts } from "@/lib/products";
import { listPurchases } from "@/lib/purchases";
import { listSuppliers } from "@/lib/suppliers";

export const dynamic = "force-dynamic";

export default async function AdminEncargosPage() {
  const storeId = await currentAdminStore();
  const suppliers = await listSuppliers();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl font-extrabold text-brand-cream">
        Encargos a proveedores
      </h1>
      <p className="mt-1 text-brand-cream/60">
        Lo que les pedís a los proveedores. Se suma al stock recién cuando lo
        recibís.
      </p>
      <Link
        href="/admin/encargos/proveedores"
        className="mt-2 inline-block text-sm font-semibold text-brand-yellow hover:underline"
      >
        Proveedores: teléfonos y qué trae cada uno →
      </Link>
      <StorePicker current={storeId} />
      <PurchaseForm
        key={storeId}
        storeId={storeId}
        products={await listStoreProducts(storeId)}
        suppliers={suppliers}
      />
      <PurchaseList
        purchases={await listPurchases(storeId)}
        suppliers={suppliers}
      />
    </div>
  );
}
