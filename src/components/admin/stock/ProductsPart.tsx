import Link from "next/link";
import StockTable from "@/components/admin/StockTable";
import StockTabs from "@/components/admin/StockTabs";
import StorePicker from "@/components/admin/StorePicker";
import { categories } from "@/data/categories";
import { stores } from "@/data/stores";
import { currentAdminStore } from "@/lib/admin-store";
import { listExpirations, soonLimit } from "@/lib/expirations";
import { listStoreProducts } from "@/lib/products";
import { countLabel } from "@/lib/quantity";
import { isLow } from "@/lib/sections";
import { Category, StockSection } from "@/types";

export default async function ProductsPart({
  only,
  category,
}: {
  only?: StockSection; // sin sección, se ve todo
  category?: Category;
}) {
  const storeId = await currentAdminStore();
  const otherStore = stores.find((s) => s.id !== storeId)!;
  const [products, otherProducts, expirations] = await Promise.all([
    listStoreProducts(storeId),
    listStoreProducts(otherStore.id),
    listExpirations(),
  ]);
  const otherStock = Object.fromEntries(
    otherProducts.map((p) => [p.id, p.stock])
  );
  // Vienen de la más próxima a la más lejana: queda la primera de cada uno.
  const expiresOn: Record<string, string> = {};
  for (const e of expirations) {
    if (e.storeId === storeId) expiresOn[e.productId] ??= e.day;
  }

  const limit = soonLimit();
  const summary = categories.flatMap((c) => {
    const inCategory = products.filter((p) => p.category === c.slug);
    if (inCategory.length === 0) return [];
    return {
      ...c,
      count: inCategory.length,
      low: inCategory.filter(isLow).length,
      expiring: inCategory.filter((p) => expiresOn[p.id] <= limit).length,
    };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold text-brand-cream">
          {only ? "Stock de descartables" : "Control de stock"}
        </h1>
        <Link
          href={`/admin/productos/nuevo${category ? `?rubro=${category.slug}` : ""}`}
          className="rounded-full bg-brand-yellow px-5 py-2.5 font-display font-bold text-brand-ink"
        >
          + Nuevo producto
        </Link>
      </div>
      <StockTabs only={only} />
      <StorePicker current={storeId} />

      {only ? (
        <p className="mt-5 text-brand-cream/80">
          {summary
            .filter((c) => c.slug === category?.slug)
            .map((c) =>
              [
                countLabel(c.count, "producto"),
                `${c.low} para reponer`,
                `${c.expiring} por vencer`,
              ].join(" · ")
            )}
        </p>
      ) : category ? (
        <>
          <Link
            href="/admin/stock"
            className="mt-6 inline-block text-sm font-semibold text-brand-yellow hover:underline"
          >
            ← Todos los rubros
          </Link>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-brand-cream">
            {category.emoji} {category.name}
          </h2>
        </>
      ) : (
        <>
          <nav
            aria-label="Rubros"
            className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
          >
            {summary.map((c) => (
              <Link
                key={c.slug}
                href={
                  c.slug === "descartables"
                    ? "/admin/descartables"
                    : `/admin/stock?rubro=${c.slug}`
                }
                className="rounded-2xl border border-brand-yellow/20 bg-brand-black-soft p-3 text-sm hover:border-brand-yellow"
              >
                <span className="block font-display text-base font-bold text-brand-cream">
                  {c.emoji} {c.name}
                </span>
                <span className="text-brand-cream/60">
                  {countLabel(c.count, "producto")}
                </span>
                {c.low > 0 && (
                  <span className="block font-semibold text-brand-red">
                    {c.low} para reponer
                  </span>
                )}
                {c.expiring > 0 && (
                  <span className="block font-semibold text-brand-yellow">
                    {c.expiring} por vencer
                  </span>
                )}
              </Link>
            ))}
          </nav>
          <h2 className="mt-8 font-display text-2xl font-extrabold text-brand-cream">
            Todos los productos
          </h2>
        </>
      )}

      <StockTable
        key={`${storeId}-${category?.slug}`}
        storeId={storeId}
        otherStore={otherStore}
        otherStock={otherStock}
        products={products}
        category={category?.slug}
        expiresOn={expiresOn}
      />
      <p className="mt-4 text-sm text-brand-cream/60">
        Estas cantidades se ven solo en el panel. En la tienda aparece
        únicamente “Sin stock” cuando un producto se agota.
      </p>
    </div>
  );
}
