import Link from "next/link";
import StorePicker from "@/components/admin/StorePicker";
import StockTable from "@/components/admin/StockTable";
import { stores } from "@/data/stores";
import { currentAdminStore } from "@/lib/admin-store";
import { listStoreProducts } from "@/lib/products";
import { listWaitedProducts } from "@/lib/stock-requests";
import { sectionLabel, sections } from "@/lib/sections";
import { StockSection } from "@/types";

export const dynamic = "force-dynamic";

export default async function AdminStockPage({
  searchParams,
}: {
  searchParams: Promise<{ seccion?: string }>;
}) {
  const { seccion } = await searchParams;
  const section: StockSection =
    seccion === "descartables" ? "descartables" : "mercaderia";
  const storeId = await currentAdminStore();
  const products = await listStoreProducts(storeId);
  const waited = await listWaitedProducts();
  const otherStore = stores.find((s) => s.id !== storeId)!;
  const otherStock = Object.fromEntries(
    (await listStoreProducts(otherStore.id)).map((p) => [p.id, p.stock])
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-brand-cream">
          Stock
        </h1>
        <Link
          href="/admin/productos/nuevo"
          className="rounded-full bg-brand-yellow px-5 py-2.5 font-display font-bold text-brand-ink"
        >
          + Nuevo producto
        </Link>
      </div>
      <p className="mt-1 text-brand-cream/60">
        Estas cantidades se ven solo en el panel. En la tienda aparece
        únicamente “Sin stock” cuando un producto se agota.
      </p>

      <Link
        href="/admin/stock/avisos"
        className="mt-2 inline-block text-sm font-semibold text-brand-yellow hover:underline"
      >
        Lo que piden y no hay ({waited.length}) →
      </Link>
      <br />
      <Link
        href="/admin/stock/vencimientos"
        className="mt-2 inline-block text-sm font-semibold text-brand-yellow hover:underline"
      >
        Vencimientos →
      </Link>

      <StorePicker current={storeId} />

      <nav
        className="mt-5 flex flex-wrap gap-2"
        aria-label="Secciones de stock"
      >
        {sections.map((s) => {
          const inSection = products.filter((p) => p.section === s);
          return (
            <Link
              key={s}
              href={`/admin/stock?seccion=${s}`}
              aria-current={s === section ? "page" : undefined}
              className={`rounded-full px-5 py-2.5 font-display font-bold ${
                s === section
                  ? "bg-brand-yellow text-brand-ink"
                  : "bg-brand-black-soft text-brand-cream/80 hover:text-brand-cream"
              }`}
            >
              {sectionLabel[s]} ({inSection.length})
            </Link>
          );
        })}
      </nav>

      <StockTable
        key={`${storeId}-${section}`}
        storeId={storeId}
        otherStore={otherStore}
        otherStock={otherStock}
        products={products.filter((p) => p.section === section)}
      />
    </div>
  );
}
