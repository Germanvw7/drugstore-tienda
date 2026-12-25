import Link from "next/link";
import PriceEditor from "@/components/admin/PriceEditor";
import { listAdminProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function AdminPreciosPage() {
  const products = await listAdminProducts();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/admin/productos"
        className="text-sm text-brand-cream/60 hover:text-brand-cream"
      >
        ← Volver a productos
      </Link>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-brand-cream">
        Cambiar precios
      </h1>
      <p className="mt-1 text-sm text-brand-cream/60">
        Escribí los precios nuevos o sumá un porcentaje. Nada cambia en la
        tienda hasta que guardes. El costo es opcional: lo ven solo ustedes y
        sirve para calcular la ganancia en Reportes.
      </p>
      <PriceEditor products={products} />
    </div>
  );
}
