import Link from "next/link";
import AdminProductsTable from "@/components/admin/AdminProductsTable";
import { listProducts } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function AdminProductosPage() {
  const products = await listProducts();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-brand-cream">
          Productos
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/productos/precios"
            className="rounded-full border border-brand-yellow/40 px-4 py-2 font-semibold text-brand-yellow hover:bg-brand-yellow/10"
          >
            Cambiar precios
          </Link>
          <Link
            href="/admin/productos/nuevo"
            className="rounded-full bg-brand-yellow px-5 py-2.5 font-display font-bold text-brand-ink"
          >
            + Nuevo producto
          </Link>
        </div>
      </div>

      <AdminProductsTable products={products} />
    </div>
  );
}
